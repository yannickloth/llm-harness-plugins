import { describe, test, expect } from "bun:test"
import { readFileSync } from "fs"
import { dirname, join } from "path"
import { fileURLToPath } from "url"
import { createHash } from "crypto"
import { parsePermissionsList } from "./permissions"
import { parseAgent } from "../../shared/agents"

const here = dirname(fileURLToPath(import.meta.url))
const AUDITOR = join(here, "..", "agents", "software-config-auditor.md")
const raw = readFileSync(AUDITOR, "utf8")

/**
 * sha256 of JSON.stringify(rules) for the shipped auditor ruleset.
 *
 * The block is the authoritative deny-by-default enforcement list for
 * software-config-auditor (converged R1–R9 in nixos-config, closed
 * 2026-12-04). Any change to a rule — value, order, or count — changes the
 * hash, so this pin is the byte-exact port guard: it fails if a rule is
 * edited, reordered, or dropped. To change the ruleset on purpose, edit the
 * agent file and re-pin with:
 *   bun -e 'import{parsePermissionsList}from"./configure-software/opencode/permissions.ts";import{readFileSync}from"fs";import{createHash}from"crypto";console.log(createHash("sha256").update(JSON.stringify(parsePermissionsList(readFileSync("configure-software/agents/software-config-auditor.md","utf8")))).digest("hex"))'
 */
const RULES_SHA256 = "82e0f8ac2e1b826ca8ebb7b64b2333efd4c9f854ddcda2d11f327ed1706de2bc"

describe("shipped auditor ruleset", () => {
  const rules = parsePermissionsList(raw)

  test("parses exactly 95 rules", () => {
    expect(rules.length).toBe(95)
  })

  test("byte-exact port: sha256 pin", () => {
    const h = createHash("sha256").update(JSON.stringify(rules)).digest("hex")
    expect(h).toBe(RULES_SHA256)
  })

  test("census: 58 allow, 37 deny, 0 ask", () => {
    expect(rules.filter(r => r.effect === "allow").length).toBe(58)
    expect(rules.filter(r => r.effect === "deny").length).toBe(37)
    expect(rules.filter(r => r.effect === "ask").length).toBe(0)
  })

  test("deny-by-default opens: edit deny, then blanket shell deny, then first allow", () => {
    expect(rules[0]).toEqual({ action: "edit", resource: "*", effect: "deny" })
    expect(rules[1]).toEqual({ action: "shell", resource: "*", effect: "deny" })
    expect(rules[2]).toEqual({ action: "shell", resource: "cat *", effect: "allow" })
  })

  test("closes with the two read denies", () => {
    expect(rules[93]).toEqual({ action: "read", resource: "secrets/*", effect: "deny" })
    expect(rules[94]).toEqual({ action: "read", resource: "*.secrets", effect: "deny" })
  })

  const idx = (action: string, resource: string, effect: string) =>
    rules.findIndex(r => r.action === action && r.resource === resource && r.effect === effect)

  test("order invariants (last match wins)", () => {
    // bare hostname allowed, arg form denied after
    expect(idx("shell", "hostname", "allow")).toBeLessThan(idx("shell", "hostname ?*", "deny"))
    // bare git branch allowed, any-arg form denied after, list forms re-allowed last
    const bare = idx("shell", "git branch", "allow")
    const anyArg = idx("shell", "git branch ?*", "deny")
    const reallows = [
      idx("shell", "git branch -a*", "allow"),
      idx("shell", "git branch -v*", "allow"),
      idx("shell", "git branch --list*", "allow"),
      idx("shell", "git branch --show-current*", "allow"),
    ]
    expect(bare).toBeLessThan(anyArg)
    for (const r of reallows) expect(anyArg).toBeLessThan(r)
    // nix copy pull allowed, traversal denied after
    expect(idx("shell", "nix copy --from * --to file:///tmp/*", "allow")).toBeLessThan(
      idx("shell", "nix copy *file:///tmp/*..*", "deny"),
    )
    // cifs secrets shell-deny sits after the allowlist it beats
    expect(idx("shell", "* /etc/nixos/cifs/*", "deny")).toBeGreaterThan(idx("shell", "cat *", "allow"))
  })
})

describe("parsePermissionsList", () => {
  test("no frontmatter -> []", () => {
    expect(parsePermissionsList("just a body\n")).toEqual([])
  })

  test("frontmatter without permissions -> []", () => {
    expect(parsePermissionsList("---\nname: x\nmode: subagent\n---\nbody\n")).toEqual([])
  })

  test("parses a minimal block", () => {
    const r = parsePermissionsList(
      '---\npermissions:\n  - action: edit\n    resource: "*"\n    effect: deny\n  # a comment\n  - action: shell\n    resource: "cat *"\n    effect: allow\n---\nbody\n',
    )
    expect(r).toEqual([
      { action: "edit", resource: "*", effect: "deny" },
      { action: "shell", resource: "cat *", effect: "allow" },
    ])
  })

  test("block ends at the next top-level key", () => {
    const r = parsePermissionsList(
      '---\npermissions:\n  - action: edit\n    resource: "*"\n    effect: deny\nmodel: proxy/11-l-lieutenant\n---\nbody\n',
    )
    expect(r).toEqual([{ action: "edit", resource: "*", effect: "deny" }])
  })

  test("incomplete rule throws", () => {
    expect(() =>
      parsePermissionsList('---\npermissions:\n  - action: shell\n    resource: "cat *"\n---\n'),
    ).toThrow(/incomplete rule/)
  })

  test("bad effect throws", () => {
    expect(() =>
      parsePermissionsList(
        '---\npermissions:\n  - action: shell\n    resource: "cat *"\n    effect: maybe\n---\n',
      ),
    ).toThrow(/bad effect/)
  })

  test("resource line with no open rule throws", () => {
    expect(() =>
      parsePermissionsList('---\npermissions:\n    resource: "cat *"\n---\n'),
    ).toThrow(/malformed/)
  })

  test("key order within a rule is free (action/resource/effect any order)", () => {
    const r = parsePermissionsList(
      '---\npermissions:\n  - action: shell\n    effect: allow\n    resource: "cat *"\n---\n',
    )
    expect(r).toEqual([{ action: "shell", resource: "cat *", effect: "allow" }])
  })

  test("unparseable line throws", () => {
    expect(() =>
      parsePermissionsList('---\npermissions:\n  - action: shell\n    resource: "cat *"\n    effect: allow\n    bogus: 1\n---\n'),
    ).toThrow(/unparseable|malformed/)
  })

  // Regression guards for the reviewer findings (packaging review, 2026-12-04):
  // inputs that would otherwise parse to zero rules or inert rules SILENTLY —
  // the one failure mode a deny-by-default security parser must never produce.

  test("trailing comment on the key line throws (silent whole-block drop)", () => {
    expect(() =>
      parsePermissionsList(
        '---\npermissions: # deny block\n  - action: edit\n    resource: "*"\n    effect: deny\n---\n',
      ),
    ).toThrow(/bare key line/)
  })

  test("inline value on the key line throws (silent whole-block drop)", () => {
    expect(() =>
      parsePermissionsList('---\npermissions: []\n  - action: edit\n    resource: "*"\n    effect: deny\n---\n'),
    ).toThrow(/bare key line/)
  })

  test("empty resource throws (inert rule)", () => {
    expect(() =>
      parsePermissionsList(
        '---\npermissions:\n  - action: shell\n    resource: ""\n    effect: deny\n---\n',
      ),
    ).toThrow(/empty resource/)
  })

  test("trailing comment on an action throws (inert rule)", () => {
    expect(() =>
      parsePermissionsList(
        '---\npermissions:\n  - action: shell # note\n    resource: "x"\n    effect: deny\n---\n',
      ),
    ).toThrow(/invalid action/)
  })

  test("valid actions with digits/underscores still parse", () => {
    const r = parsePermissionsList(
      '---\npermissions:\n  - action: web_fetch2\n    resource: "x"\n    effect: deny\n---\n',
    )
    expect(r).toEqual([{ action: "web_fetch2", resource: "x", effect: "deny" }])
  })
})

describe("shared parseAgent on the shipped file (scalars consumed by index.ts)", () => {
  const rec = parseAgent(raw, "software-config-auditor")

  test("id falls back to the file name (no name: key in frontmatter)", () => {
    expect(rec.id).toBe("software-config-auditor")
  })

  test("mode and model carry through", () => {
    expect(rec.mode).toBe("subagent")
    expect(rec.model).toBe("proxy/11-l-lieutenant")
  })

  test("description is present and the system prompt is the body, not the frontmatter", () => {
    expect(rec.description?.length ?? 0).toBeGreaterThan(20)
    expect(rec.system.startsWith("You are an independent auditor")).toBe(true)
    expect(rec.system).not.toContain("permissions:")
  })
})
