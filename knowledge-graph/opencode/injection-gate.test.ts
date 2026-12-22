import { describe, test, expect } from "bun:test"
import { join } from "path"
import plugin, { graphPresent } from "./index"
import { makeFakeV1Client, makeFakeV2Ctx, waitFor } from "../../shared/session-injection-harness"

/**
 * Session-injection gate contract.
 *
 * A graph prompt is an instruction. Injected into a project that has no graph,
 * it tells that project to build one, so an unrelated repo turns a one-word
 * user message into graph work. Two paths shipped ungated:
 *
 *   1. `session.created` registered `kg-header` in both entrypoints, with only
 *      the *overview* behind the `.kgrc.json` check.
 *   2. the v1 per-file handlers (`file.edited`, `tool.execute.after`) checked
 *      `graph.json` only, so a project with a leftover graph and no opt-in
 *      marker received a subgraph on every file read.
 *
 * The gate is `graphActive()` at session start (marker, then `ensureGraph`,
 * then the graph must exist) and `graphPresent()` on the per-file hot path
 * (marker + graph, no rebuild).
 *
 * Session start is proven by behavior: the header path needs no compiled Java.
 * The positive per-file branch does need Java, which a fresh checkout lacks, so
 * its guard is pinned structurally in the source — the technique of
 * shared/plugin-entrypoint.test.ts. File access uses Bun APIs: `bun test` runs
 * in a seccomp sandbox here and `fs.mkdirSync` fails under it.
 */
const SRC = join(import.meta.dir, "index.ts")
const OPT_IN = { config: "project-config-does-not-exist.yaml" }

const madeDirs: string[] = []

async function mkProject(setup: (dir: string) => Promise<unknown> = async () => {}): Promise<string> {
  const proc = Bun.spawnSync(["mktemp", "-d", "/tmp/kg-gate-XXXXXX"])
  const dir = proc.stdout.toString().trim()
  if (!dir) throw new Error("mktemp -d failed")
  await setup(dir)
  madeDirs.push(dir)
  return dir
}

const withMarker = (dir: string) => Bun.write(join(dir, ".kgrc.json"), JSON.stringify(OPT_IN))
const withGraph = (dir: string) => Bun.write(join(dir, "graph.json"), JSON.stringify({ nodes: [], edges: [] }))

const STATES = {
  bare: () => mkProject(),
  markerOnly: () => mkProject(withMarker),
  graphOnly: () => mkProject(withGraph),
  optedIn: () =>
    mkProject(async (d) => {
      await withMarker(d)
      await withGraph(d)
    }),
}

function cleanup(): void {
  if (madeDirs.length === 0) return
  Bun.spawnSync(["rm", "-rf", ...madeDirs.splice(0)])
}

/** Session start is the injection that needs no compiled Java: the header. */
async function v2SessionCreated(dir: string, willInject: boolean): Promise<number> {
  const fake = makeFakeV2Ctx(dir)
  await (plugin as any).setup(fake.ctx)
  fake.events.push({ type: "session.created", properties: { sessionID: "ses_gate" } })
  // Poll long only when an injection is due: a working gate stays silent, so a
  // short window keeps the silent cases fast without weakening the count.
  await waitFor(() => fake.injections.length > 0, willInject ? 3000 : 300)
  await new Promise((r) => setTimeout(r, 150))
  return fake.injections.length
}

async function v1SessionCreated(dir: string): Promise<number> {
  const fake = makeFakeV1Client()
  const hooks: any = await (plugin as any).server({ client: fake.client, directory: dir, worktree: dir })
  await hooks["session.created"]({ properties: { session: { id: "ses_gate" } } })
  return fake.injections.length
}

describe("knowledge-graph session-injection gate", () => {
  test("v2 injects at session start only when opted in with a graph", async () => {
    expect(await v2SessionCreated(await STATES.bare(), false)).toBe(0)
    expect(await v2SessionCreated(await STATES.markerOnly(), false)).toBe(0)
    expect(await v2SessionCreated(await STATES.graphOnly(), false)).toBe(0)
    expect(await v2SessionCreated(await STATES.optedIn(), true)).toBe(1)
    cleanup()
  })

  test("v1 injects at session start only when opted in with a graph", async () => {
    expect(await v1SessionCreated(await STATES.bare())).toBe(0)
    expect(await v1SessionCreated(await STATES.markerOnly())).toBe(0)
    expect(await v1SessionCreated(await STATES.graphOnly())).toBe(0)
    expect(await v1SessionCreated(await STATES.optedIn())).toBe(1)
    cleanup()
  })

  test("the header describes a graph that exists, resolves its paths, orders nothing", async () => {
    const dir = await STATES.optedIn()
    const fake = makeFakeV2Ctx(dir)
    await (plugin as any).setup(fake.ctx)
    fake.events.push({ type: "session.created", properties: { sessionID: "ses_gate" } })
    expect(await waitFor(() => fake.injections.length > 0, 3000)).toBe(true)

    const header = fake.injections[0]
    expect(header.startsWith("# Knowledge Graph")).toBe(true)
    // A usage guide must not carry a placeholder the agent cannot resolve.
    expect(header.includes("<plugin-dir>")).toBe(false)
    // It must not tell the agent to build or refresh a graph: that is the bug.
    expect(header.includes("create one first")).toBe(false)
    expect(header.includes("update it")).toBe(false)
    // Skills carry the same substitution.
    expect(fake.skills.length).toBeGreaterThan(0)
    expect(fake.skills.every((s) => !s.content.includes("<plugin-dir>"))).toBe(true)
    cleanup()
  })
})

describe("knowledge-graph per-file gate predicate", () => {
  test("graphPresent is true only for marker + graph", async () => {
    expect(graphPresent(await STATES.bare())).toBe(false)
    expect(graphPresent(await STATES.markerOnly())).toBe(false)
    // The leftover-graph case is the v1 defect: a graph alone must not inject.
    expect(graphPresent(await STATES.graphOnly())).toBe(false)
    expect(graphPresent(await STATES.optedIn())).toBe(true)
    cleanup()
  })

  test("a malformed .kgrc.json does not count as opt-in", async () => {
    const broken = await mkProject(async (d) => {
      await Bun.write(join(d, ".kgrc.json"), "{ not json")
      await withGraph(d)
    })
    expect(graphPresent(broken)).toBe(false)

    const emptyConfig = await mkProject(async (d) => {
      await Bun.write(join(d, ".kgrc.json"), JSON.stringify({ config: "" }))
      await withGraph(d)
    })
    expect(graphPresent(emptyConfig)).toBe(false)
    cleanup()
  })
})

describe("knowledge-graph injection-site guards (structural)", () => {
  /**
   * Every injection handler must gate, and none may gate on `graph.json`
   * alone — a graph left behind in a project that never opted in is exactly
   * the state that produced the v1 per-file injections.
   */
  const HANDLERS = [
    { name: "v1 session.created", sig: `"session.created": async (input: { properties?: { session?: { id?: string } } }) => {`, guard: "graphActive(logger, root)" },
    { name: "v1 file.edited", sig: `"file.edited": async (input: { file: string }) => {`, guard: "graphPresent(root)" },
    { name: "v1 tool.execute.after", sig: `"tool.execute.after": async (event: {`, guard: "graphPresent(root)" },
    { name: "v2 session.created", sig: `if (type === "session.created") {`, guard: "graphActive(logger, root)" },
    { name: "v2 file.edited", sig: `} else if (type === "file.edited") {`, guard: "graphPresent(root)" },
    { name: "v2 tool.execute.after", sig: `await ctx.tool.hook("execute.after", async (event: any) => {`, guard: "graphPresent(root)" },
  ]

  test("every injection handler carries the gate", async () => {
    const text = await Bun.file(SRC).text()
    expect(text.length).toBeGreaterThan(1000)

    const starts = HANDLERS.map((h) => ({ ...h, at: text.indexOf(h.sig) }))
    for (const h of starts) expect(h.at, `${h.name} signature not found`).toBeGreaterThan(-1)

    const ordered = [...starts].sort((a, b) => a.at - b.at)
    for (let i = 0; i < ordered.length; i++) {
      const next = i + 1 < ordered.length ? ordered[i + 1].at : text.indexOf("ctx.tool.transform")
      const end = next > ordered[i].at ? next : ordered[i].at + 4000
      const body = text.slice(ordered[i].at, end)
      expect(body.includes(ordered[i].guard), `${ordered[i].name} missing ${ordered[i].guard}`).toBe(true)
      // A bare early return on graph.json alone is the v1 defect. The kg-query
      // tool's `if (!existsSync(gf)) return "No graph.json found..."` is not
      // this: it answers a call the agent made, and carries its own message.
      const bareGraphOnlyGuard = /if \(!existsSync\(gf\)\) (continue|return\s*$)/m
      expect(
        bareGraphOnlyGuard.test(body),
        `${ordered[i].name} gates on graph.json alone; the .kgrc.json opt-in must be in the gate`,
      ).toBe(false)
    }
  })
})
