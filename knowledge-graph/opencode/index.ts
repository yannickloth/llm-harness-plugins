import { type Plugin, type Config, tool } from "@opencode-ai/plugin"
import { $ } from "bun"
import path from "path"
import { existsSync, readFileSync, statSync } from "fs"
import { SectionRegistry } from "../../shared/section-registry"
import { buildPromptWithBoundary, uncachedSection } from "../../shared/cache-boundary"
import { createLogger, type PluginLogger } from "../../shared/plugin-logger"
import { moduleDir } from "../../shared/module-dir"
import { readSkillRecords, registerSkillRecords } from "../../shared/v2-skills"
import { writeLoadCanary } from "../../shared/load-canary"

const pluginDir = path.join(moduleDir(import.meta.url, import.meta.dir), "..")
const classesDir = path.join(pluginDir, "build", "classes")
const mainClass = "eu.infolead.llmhp.graph.GraphCli"
const skillsDir = path.join(pluginDir, "skills")

const MAX_INJECT = 6000
const FILE_TOOLS = new Set(["read", "grep", "glob", "edit", "write", "find", "ls"])

// Graph building is opt-in per project via two markers, because the parser walks
// the whole project root and a repo full of vendored .typ files costs minutes:
//   1. a .typ file within TYPST_PROBE_DEPTH of the root (cheap gate), and
//   2. <root>/.kgrc.json  {"config": "project-config-ivp.yaml"}  (explicit opt-in).
// Without .kgrc.json the plugin stays inert; with it, a missing or stale graph is
// rebuilt automatically on first session so `kg-query` never says "run parse first".
const TYPST_PROBE_DEPTH = 3
const KGRC = ".kgrc.json"
const GRAPH_STALE_MS = 6 * 60 * 60 * 1000

function graphFile(dir: string): string {
  return path.join(dir, "graph.json")
}

function kgrc(dir: string): { config: string } | null {
  const f = path.join(dir, KGRC)
  if (!existsSync(f)) return null
  try {
    const parsed = JSON.parse(readFileSync(f, "utf8")) as { config?: unknown }
    if (typeof parsed.config !== "string" || !parsed.config) return null
    return { config: parsed.config }
  } catch {
    return null
  }
}

/** Cheap check: does the project look like a Typst project at all? */
async function hasTypst(dir: string): Promise<boolean> {
  const out = await $`find ${dir} -maxdepth ${TYPST_PROBE_DEPTH} -name ${'*.typ'}
    -not -path ${'*/node_modules/*'} -not -path ${'*/.git/*'}
    -not -path ${'*/.direnv/*'} -not -path ${'*/target/*'}
    -not -path ${'*/build/*'} -print -quit`.nothrow().text()
  return out.trim().length > 0
}

/** Rebuild graph.json if it is missing or older than GRAPH_STALE_MS. Best effort. */
async function ensureGraph(
  logger: PluginLogger,
  root: string
): Promise<void> {
  const rc = kgrc(root)
  if (!rc) return
  const gf = graphFile(root)
  if (existsSync(gf)) {
    try {
      const st = statSync(gf)
      if (Date.now() - st.mtimeMs < GRAPH_STALE_MS) return
      logger.info(`graph.json is stale — rebuilding`)
    } catch {
      /* fall through to rebuild */
    }
  } else {
    if (!(await hasTypst(root))) {
      logger.info(`no .typ under ${root} — knowledge-graph inactive here`)
      return
    }
    logger.info(`no graph.json — building it now`)
  }
  const cfgPath = path.join(pluginDir, "config", rc.config)
  if (!existsSync(cfgPath)) {
    logger.error(`config not found: ${cfgPath} (check ${KGRC})`)
    return
  }
  const out = await $`java --class-path ${classesDir} ${mainClass} parse ${root} ${cfgPath} ${gf}`.nothrow()
    .text()
  const line = out.trim().split("\n").filter(Boolean).pop() ?? ""
  if (line.toLowerCase().includes("parsed:")) logger.info(`graph built: ${line}`)
  else logger.error(`graph build failed: ${line || "(no output)"}`)
}

/**
 * Injection gate: a session gets graph context only when the project has opted
 * in (`.kgrc.json`) and a graph exists to describe.
 *
 * An injected prompt is an instruction. With the header injected
 * unconditionally, every project that loads the plugin — including one with no
 * `.kgrc.json` and no graph — received text telling it how to build and refresh
 * a graph. A one-word user message in an unrelated repo became graph work.
 * `ensureGraph` already explains a missing graph in the plugin log; the agent
 * prompt is for a project that has a graph. Same gate agentmem applies to
 * `.agentmem/MEMORY.md`.
 *
 * Runs `ensureGraph` first, so a project with a working config builds its graph
 * and then receives the header in the same session.
 */
async function graphActive(logger: PluginLogger, root: string): Promise<boolean> {
  if (!kgrc(root)) {
    logger.info(`no ${KGRC} — knowledge-graph inert here, nothing injected`)
    return false
  }
  await ensureGraph(logger, root)
  if (existsSync(graphFile(root))) return true
  logger.info(`${KGRC} present but no graph.json — nothing injected`)
  return false
}

/**
 * Hot-path gate for the per-file handlers: opt-in marker plus an existing
 * graph, checked per event. Deliberately narrower than `graphActive` — a file
 * read must not trigger a Java parse of the project, so this never runs
 * `ensureGraph`. Session start owns the build.
 *
 * Both halves matter. The v1 handlers once checked only `graph.json`, so a
 * project with a leftover graph and no marker — the state a repo lands in
 * after the marker is deleted — received a subgraph injection on every file
 * read, with no session header to explain where it came from.
 *
 * Exported for the gate contract test (`injection-gate.test.ts`).
 */
export function graphPresent(root: string): boolean {
  return kgrc(root) !== null && existsSync(graphFile(root))
}

function extractFilePathFromToolInput(input: Record<string, unknown>): string | null {
  if (typeof input.filePath === "string") return input.filePath
  if (typeof input.file_path === "string") return input.file_path
  if (typeof input.path === "string") return input.path
  if (typeof input.directory === "string") return input.directory
  if (typeof input.query === "object" && input.query) {
    const q = input.query as Record<string, unknown>
    if (typeof q.path === "string") return q.path
    if (typeof q.directory === "string") return q.directory
  }
  return null
}

let injectedSessionId: string | null = null
const injectedFiles = new Set<string>()

async function injectContext(
  logger: PluginLogger,
  client: ReturnType<Parameters<Plugin>[0]["client"]>,
  sessionId: string,
  text: string
) {
  if (!text.trim()) return
  const truncated = text.length > MAX_INJECT
    ? text.slice(0, MAX_INJECT) + "\n... [truncated]"
    : text
  try {
    await client.session.prompt({
      path: { id: sessionId },
      body: {
        noReply: true,
        parts: [{ type: "text", text: truncated }],
      },
    })
  } catch (e) {
    logger.error(`inject failed: ${(e as Error).message}`)
  }
}

// ---------------------------------------------------------------------------
// v1 entrypoint (legacy function form).
// ---------------------------------------------------------------------------
const v1Factory: Plugin = async ({ client, directory, worktree }) => {
  writeLoadCanary("knowledge-graph")
  const logger = createLogger(client, "knowledge-graph")
  logger.info("plugin active — kg-query tool + auto-injection hooks")
  const root = worktree ?? directory

  const buildHeader = async () => {
    const raw = await $`cat ${path.join(pluginDir, "prompts", "agent-prompt.md")}`.nothrow().text()
    return raw.replaceAll("<plugin-dir>", pluginDir)
  }

  return {
    config: async (input: Config) => {
      if (!existsSync(skillsDir)) return
      const skills = (input as Record<string, unknown>).skills as
        | { paths?: string[] }
        | undefined
      const paths = Array.isArray(skills?.paths) ? [...skills!.paths] : []
      if (!paths.includes(skillsDir)) paths.push(skillsDir)
      ;(input as Record<string, unknown>).skills = { ...skills, paths }
      logger.info(`registered skills dir: ${skillsDir}`)
    },

    "session.created": async (input: { properties?: { session?: { id?: string } } }) => {
      const sessionId = input?.properties?.session?.id
      if (!sessionId) return
      injectedSessionId = sessionId

      const registry = new SectionRegistry(logger)
      // Inject nothing unless this project opted in and has a graph. The header
      // is a usage guide for a graph that exists; shown anywhere else it reads
      // as an instruction to build one.
      let active = false
      try {
        active = await graphActive(logger, root)
      } catch (e) {
        logger.error(`graph gate check failed: ${(e as Error).message}`)
      }
      if (!active) return

      const gf = graphFile(root)
      registry.section("kg-header", buildHeader)
      try {
        const ctxText = await $`java --class-path ${classesDir} ${mainClass} overview ${gf}`.nothrow().text()
        if (ctxText.trim()) registry.section("kg-overview", () => ctxText)
      } catch (e) {
        logger.error(`graph overview failed: ${(e as Error).message}`)
      }

      try {
        const prompt = await registry.buildPrompt()
        logger.info(registry.report())
        await injectContext(logger, client, sessionId, prompt)
        logger.info(`injected graph context into session ${sessionId}`)
      } catch (e) {
        logger.error(`session.created injection failed: ${(e as Error).message}`)
      }
    },

    "session.deleted": () => {
      injectedSessionId = null
      injectedFiles.clear()
    },

    "file.edited": async (input: { file: string }) => {
      const sessionId = injectedSessionId
      if (!sessionId) return

      const gf = graphFile(root)
      if (!graphPresent(root)) return

      const absPath = path.isAbsolute(input.file) ? input.file : path.resolve(root, input.file)
      if (!absPath.startsWith(root)) return

      const dedupKey = absPath + "|edit"
      if (injectedFiles.has(dedupKey)) return
      injectedFiles.add(dedupKey)

      try {
        const result = await $`java --class-path ${classesDir} ${mainClass} subgraph ${gf} ${absPath} 1`.nothrow().text()
        if (!result.trim()) return

        const section = uncachedSection(
          "## Graph Impact (edited file)\n" + result,
          "per-file subgraph injection on edit"
        )
        await injectContext(logger, client, sessionId, buildPromptWithBoundary([section]))
      } catch (e) {
        // silently ignore
      }
    },

    "tool.execute.after": async (event: {
      tool: string
      input: Record<string, unknown>
      context?: { sessionID?: string }
    }) => {
      if (!FILE_TOOLS.has(event.tool)) return

      const sessionId = event.context?.sessionID ?? injectedSessionId
      if (!sessionId) return

      const gf = graphFile(root)
      if (!graphPresent(root)) return

      const filePath = extractFilePathFromToolInput(event.input)
      if (!filePath) return

      const absPath = path.isAbsolute(filePath) ? filePath : path.resolve(root, filePath)
      if (!absPath.startsWith(root)) return

      const dedupKey = absPath + "|tool"
      if (injectedFiles.has(dedupKey)) return
      injectedFiles.add(dedupKey)

      try {
        const result = await $`java --class-path ${classesDir} ${mainClass} subgraph ${gf} ${absPath} 1`.nothrow().text()
        if (!result.trim()) return

        const section = uncachedSection(
          "## Graph Context (file read)\n" + result,
          "per-file subgraph injection on read"
        )
        await injectContext(logger, client, sessionId, buildPromptWithBoundary([section]))
      } catch (e) {
        // silently ignore
      }
    },

    tool: {
      "kg-query": tool({
        description: "Query the knowledge graph: transitive-closure, topo-sort, cycles, community-summary, contradictions, impact, diagram (mermaid export)",
        args: {
          query: tool.schema.string().describe("e.g. 'topo-sort ch:06', 'transitive-closure thm:knowledge-theorem', 'community-summary ch55:methylation', 'cycles', 'diagram thm:knowledge-theorem 2'"),
        },
        async execute(args, context) {
          const gf = graphFile(worktree ?? context.directory ?? root)
          if (!existsSync(gf)) return "No graph.json found. Run parse first."

          const parts = args.query.trim().split(/\s+/).filter(Boolean)
          if (parts.length === 0) return "Provide a query, e.g. 'cycles' or 'impact ch:06'."

          const result = await $`java --class-path ${classesDir} ${mainClass} query ${gf} ${parts}`.nothrow().text()
          return result.trim()
        },
      }),
    },
  }
}

// ---------------------------------------------------------------------------
// v2 entrypoint (docs/build/plugins/migrate-v1): `id` + `setup(ctx)`, with v1
// served by `server`. v2 differences: no `client` (root from `ctx.location`,
// logging to stderr), injection via `ctx.session.synthetic({ sessionID, text })`
// (the v2 equivalent of v1's noReply prompt), `session.created` / `session.deleted` via `ctx.event.subscribe`,
// `tool.execute.after` → `ctx.tool.hook("execute.after")`, the tool map →
// `ctx.tool.transform`, skills via `ctx.skill.transform` (no config hook).
// `file.edited` maps to the same-named V2 event.
// ---------------------------------------------------------------------------
function consoleLogger(service: string) {
  return {
    debug: (_m: string) => {},
    info: (m: string) => console.error(`[${service}] ${m}`),
    warn: (m: string) => console.error(`[${service}] WARN ${m}`),
    error: (m: string) => console.error(`[${service}] ERROR ${m}`),
  }
}

export default {
  id: "knowledge-graph",

  async setup(ctx: any) {
    writeLoadCanary("knowledge-graph")
    const logger = consoleLogger("knowledge-graph")
    const root: string = ctx.location?.project?.canonical ?? ctx.location?.directory

    const buildHeader = async () => {
      const raw = await $`cat ${path.join(pluginDir, "prompts", "agent-prompt.md")}`.nothrow().text()
      return raw.replaceAll("<plugin-dir>", pluginDir)
    }

    async function injectContextV2(sessionId: string, text: string) {
      if (!text.trim()) return
      const truncated = text.length > MAX_INJECT
        ? text.slice(0, MAX_INJECT) + "\n... [truncated]"
        : text
      try {
        await ctx.session.synthetic({ sessionID: sessionId, text: truncated })
      } catch (e) {
        logger.error(`inject failed: ${(e as Error).message}`)
      }
    }

    await ctx.skill.transform((editor: any) => {
      // Skills ship CLI examples with a literal <plugin-dir> placeholder; the
      // shared helper passes file contents through verbatim, so substitute the
      // concrete path into each record before registration (plugin-local —
      // no shared-code change).
      const records = readSkillRecords(skillsDir).map(rec => ({
        ...rec,
        content: rec.content.replaceAll("<plugin-dir>", pluginDir),
      }))
      registerSkillRecords(editor, records)
    })

    // Build/refresh the graph once at load, so the first session already has one.
    await ensureGraph(logger, root).catch((e: unknown) =>
      logger.error(`ensureGraph failed: ${(e as Error).message}`)
    )

    const controller = new AbortController()
    void (async () => {
      try {
        for await (const input of ctx.event.subscribe({ signal: controller.signal })) {
          if (controller.signal.aborted) break
          const type = input?.type
          const data = input?.properties ?? input?.data

          if (type === "session.created") {
            const sessionId: string | undefined = data?.sessionID ?? data?.session?.id ?? data?.info?.id
            if (!sessionId) continue
            injectedSessionId = sessionId

            const registry = new SectionRegistry(logger)
            // Inject nothing unless this project opted in and has a graph. The
            // header is a usage guide for a graph that exists; shown anywhere
            // else it reads as an instruction to build one.
            let active = false
            try {
              active = await graphActive(logger, root)
            } catch (e) {
              logger.error(`graph gate check failed: ${(e as Error).message}`)
            }
            if (!active) continue

            const gf = graphFile(root)
            registry.section("kg-header", buildHeader)
            try {
              const ctxText = await $`java --class-path ${classesDir} ${mainClass} overview ${gf}`.nothrow().text()
              if (ctxText.trim()) registry.section("kg-overview", () => ctxText)
            } catch (e) {
              logger.error(`graph overview failed: ${(e as Error).message}`)
            }

            try {
              const prompt = await registry.buildPrompt()
              logger.info(registry.report())
              await injectContextV2(sessionId, prompt)
              logger.info(`injected graph context into session ${sessionId}`)
            } catch (e) {
              logger.error(`session.created injection failed: ${(e as Error).message}`)
            }
          } else if (type === "session.deleted") {
            injectedSessionId = null
            injectedFiles.clear()
          } else if (type === "file.edited") {
            // v1's `file.edited` hook: inject the impact subgraph for the edited
            // file. V2 exposes the same event (`properties.file`), so this is the
            // faithful mapping rather than dropping it for the tool hook.
            const sessionId = injectedSessionId
            if (!sessionId) continue
            const file: string = data?.file ?? data?.properties?.file ?? ""
            if (!file) continue
            const gf = graphFile(root)
            if (!graphPresent(root)) continue
            const absPath = path.isAbsolute(file) ? file : path.resolve(root, file)
            if (!absPath.startsWith(root)) continue
            const dedupKey = absPath + "|edit"
            if (injectedFiles.has(dedupKey)) continue
            injectedFiles.add(dedupKey)
            try {
              const result = await $`java --class-path ${classesDir} ${mainClass} subgraph ${gf} ${absPath} 1`.nothrow().text()
              if (!result.trim()) continue
              const section = uncachedSection(
                "## Graph Impact (edited file)\n" + result,
                "per-file subgraph injection on edit"
              )
              await injectContextV2(sessionId, buildPromptWithBoundary([section]))
            } catch (e) {
              // silently ignore
            }
          }
        }
      } catch {
        // the event stream is best-effort
      }
    })()

    await ctx.tool.hook("execute.after", async (event: any) => {
      const toolName: string = event?.tool ?? event?.name
      if (!FILE_TOOLS.has(toolName)) return

      const sessionId: string | undefined = event?.sessionID ?? event?.context?.sessionID ?? injectedSessionId ?? undefined
      if (!sessionId) return

      const gf = graphFile(root)
      if (!graphPresent(root)) return

      const filePath = extractFilePathFromToolInput(event?.input ?? event?.args ?? {})
      if (!filePath) return

      const absPath = path.isAbsolute(filePath) ? filePath : path.resolve(root, filePath)
      if (!absPath.startsWith(root)) return

      const dedupKey = absPath + "|tool"
      if (injectedFiles.has(dedupKey)) return
      injectedFiles.add(dedupKey)

      try {
        const result = await $`java --class-path ${classesDir} ${mainClass} subgraph ${gf} ${absPath} 1`.nothrow().text()
        if (!result.trim()) return

        const section = uncachedSection(
          "## Graph Context (file read)\n" + result,
          "per-file subgraph injection on read"
        )
        await injectContextV2(sessionId, buildPromptWithBoundary([section]))
      } catch (e) {
        // silently ignore
      }
    })

    await ctx.tool.transform((editor: any) => {
      editor.add({
        name: "kg-query",
        description: "Query the knowledge graph: transitive-closure, topo-sort, cycles, community-summary, contradictions, impact, diagram (mermaid export)",
        input: {
          type: "object",
          properties: {
            query: {
              type: "string",
              description: "e.g. 'topo-sort ch:06', 'transitive-closure thm:knowledge-theorem', 'community-summary ch55:methylation', 'cycles', 'diagram thm:knowledge-theorem 2'",
            },
          },
          required: ["query"],
          additionalProperties: false,
        },
        async execute(args: any) {
          const gf = graphFile(root)
          if (!existsSync(gf)) return { content: "No graph.json found. Run parse first." }

          const parts = args.query.trim().split(/\s+/).filter(Boolean)
          if (parts.length === 0) return { content: "Provide a query, e.g. 'cycles' or 'impact ch:06'." }

          const result = await $`java --class-path ${classesDir} ${mainClass} query ${gf} ${parts}`.nothrow().text()
          return { content: result.trim() }
        },
      })
    })

    return () => controller.abort()
  },

  async server(input: any, options?: any) {
    return v1Factory(input, options)
  },
}
