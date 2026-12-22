import { describe, test, expect } from "bun:test"
import { join } from "path"
import { fileURLToPath } from "url"

/**
 * Injection-site gate registry.
 *
 * Anything a plugin injects into a session is an instruction the agent did not
 * ask for. A plugin that injects without a gate therefore gives every project
 * that merely loads it a standing task — the knowledge-graph header did exactly
 * that twice: once in `session.created`, once in the v1 per-file handlers.
 *
 * This test makes the gate a registry contract:
 *
 *   1. The set of plugins with injection sites must match the registry, so a
 *      plugin that starts injecting must state its gate to get the test green.
 *   2. The site count per plugin must match, so a *new* injection site in an
 *      existing plugin fails until its gate is stated here.
 *   3. Every declared gate token must appear in the plugin source, so a gate
 *      that is deleted — or a plugin that gates on nothing — fails.
 *
 * A tripwire, not a proof: it detects drift in the site set, not that a guard
 * sits on the path to every call. For per-event behavior, see
 * knowledge-graph/opencode/injection-gate.test.ts.
 *
 * File access goes through `Bun.file`/`Bun.spawn`, not `fs`: `bun test` runs in
 * a seccomp sandbox here, and `fs.mkdirSync`/`readdirSync` fail under it.
 */
const root = dirnameOf(fileURLToPath(import.meta.url))

function dirnameOf(url: string): string {
  // url is a path here (import.meta.url resolved by the loader), two levels up
  // from shared/ is the repo root.
  return url.replace(/\/shared\/[^/]+$/, "")
}

const INJECTION_API = /session\.prompt\(|session\.synthetic\(|session\["prompt"\]/

interface GateEntry {
  /** Lines mentioning an injection API. A drift tripwire, not a proof. */
  sites: number
  /** Strings that must appear in the plugin source. */
  gates: string[]
  /** Why these tokens are the gate. */
  note: string
}

const REGISTERED: Record<string, GateEntry> = {
  agentmem: {
    sites: 6,
    gates: ["MEMORY.md"],
    note: "no `.agentmem/MEMORY.md` in the project -> no memory is injected",
  },
  "context-includes": {
    sites: 3,
    gates: ["if (!merged) return"],
    note: "injects only the merged content of includes that exist",
  },
  graphrag: {
    sites: 2,
    gates: ["if (!binPath)", "statusNotice"],
    note: "injects only when the index binary resolves, and the status notice is on",
  },
  "knowledge-graph": {
    sites: 3,
    gates: ["graphActive", "graphPresent"],
    note: "`.kgrc.json` opt-in plus a `graph.json`; graphActive at session start, graphPresent on the per-file hot path",
  },
  "semantic-cache": {
    sites: 2,
    gates: ["MAX_INJECTIONS_PER_SESSION", "injectedKeys"],
    note: "per-session cap plus per-key dedup, so the same cache note cannot recur",
  },
}

const sources = new Map<string, string>()

async function loadSources(): Promise<void> {
  if (sources.size > 0) return
  const proc = Bun.spawn(["ls", root], { stdout: "pipe" })
  const entries = (await new Response(proc.stdout).text()).split("\n").filter(Boolean)
  await proc.exited
  for (const entry of entries) {
    const file = Bun.file(join(root, entry, "opencode", "index.ts"))
    if (!(await file.exists())) continue
    sources.set(entry, await file.text())
  }
}

function sitesOf(src: string): number {
  return src.split("\n").filter((line) => INJECTION_API.test(line)).length
}

describe("plugin injection-site gate registry", () => {
  test("the repo has plugins to check", async () => {
    await loadSources()
    expect(sources.size).toBeGreaterThan(0)
  })

  test("every plugin that injects is registered, and no registry entry is stale", async () => {
    await loadSources()
    const injecting = [...sources.entries()].filter(([, src]) => sitesOf(src) > 0).map(([d]) => d).sort()
    expect(injecting).toEqual(Object.keys(REGISTERED).sort())
  })

  for (const [dir, entry] of Object.entries(REGISTERED)) {
    test(`${dir}: injection site count matches the registry`, async () => {
      await loadSources()
      const src = sources.get(dir)
      expect(src, `${dir} has no opencode/index.ts — remove its registry entry`).toBeDefined()
      expect(sitesOf(src!), `${dir} injection sites changed; state the new gate`).toBe(entry.sites)
    })

    test(`${dir}: declared gate is present in the source`, async () => {
      await loadSources()
      const src = sources.get(dir)
      expect(src, `${dir} has no opencode/index.ts`).toBeDefined()
      for (const token of entry.gates) {
        expect(src!.includes(token), `${dir} is missing its gate token "${token}" (${entry.note})`).toBe(true)
      }
    })
  }

  test("registry notes explain a gate for every plugin", () => {
    for (const [dir, entry] of Object.entries(REGISTERED)) {
      expect(entry.gates.length, `${dir} declares no gate`).toBeGreaterThan(0)
      expect(entry.note.length, `${dir} has no note`).toBeGreaterThan(10)
    }
  })
})
