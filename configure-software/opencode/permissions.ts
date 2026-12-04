/**
 * Parser for the V2 `permissions:` frontmatter block of an agent file:
 *
 *   ---
 *   permissions:
 *     - action: shell
 *       resource: "cat *"
 *       effect: allow
 *   ---
 *
 * `shared/agents.ts` (`parseAgent`) predates this format — it reads only the
 * legacy flat `permission:` verb map (verb -> effect, resource always `*`) —
 * so this plugin parses its own agent files' rulesets.
 *
 * Order is part of the meaning: OpenCode matches rules in order, LAST MATCH
 * WINS, and the converged software-config-auditor ruleset depends on it
 * (narrow denies follow the allows they re-close; the `git branch` list-form
 * re-allows follow the `git branch ?*` deny). The parser preserves order and
 * fails loudly on anything it cannot parse — a silently dropped rule in a
 * deny-by-default allowlist is a security hole, and a plugin that fails to
 * load disappears on its own (see shared/load-canary.ts).
 *
 * Deliberately no YAML dependency: `yaml` is transitive in this repo's
 * node_modules, and the block is a controlled, flat shape — three
 * single-line scalar keys per list item — that a line parser covers exactly.
 */

export interface V2PermissionRule {
  action: string
  resource: string
  effect: "allow" | "deny" | "ask"
}

/** Strip one matching pair of surrounding quotes from a scalar value. */
function unquote(value: string): string {
  const v = value.trim()
  if (
    v.length >= 2 &&
    ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'")))
  ) {
    return v.slice(1, -1)
  }
  return v
}

/**
 * Parse the `permissions:` block of a raw agent file. Returns the ordered
 * rules, or `[]` when the file has no frontmatter / no `permissions:` key.
 *
 * Throws on: an incomplete rule (missing action/resource/effect), an effect
 * outside allow/deny/ask, a resource/effect line before its action, or any
 * line inside the block that is not a list item, a known key, a comment, or
 * blank.
 */
export function parsePermissionsList(agentFileRaw: string): V2PermissionRule[] {
  const fm = agentFileRaw.match(/^---\r?\n([\s\S]*?)\r?\n---(\r?\n|$)/)
  if (!fm) return []
  const lines = fm[1].split(/\r?\n/)
  const out: V2PermissionRule[] = []
  let inBlock = false
  let cur: { action?: string; resource?: string; effect?: string } | null = null

  const flush = (): void => {
    if (!cur) return
    if (cur.action === undefined || cur.resource === undefined || cur.effect === undefined) {
      throw new Error(`permissions: incomplete rule ${JSON.stringify(cur)}`)
    }
    if (cur.effect !== "allow" && cur.effect !== "deny" && cur.effect !== "ask") {
      throw new Error(
        `permissions: bad effect ${JSON.stringify(cur.effect)} for ${cur.action} ${cur.resource}`,
      )
    }
    out.push({
      action: cur.action,
      resource: cur.resource,
      effect: cur.effect as V2PermissionRule["effect"],
    })
    cur = null
  }

  for (const line of lines) {
    if (!inBlock) {
      if (/^permissions:\s*$/.test(line)) inBlock = true
      continue
    }
    // A non-indented line is a new top-level frontmatter key: the block ended.
    if (/^\S/.test(line)) {
      flush()
      inBlock = false
      continue
    }
    const t = line.trim()
    if (t === "" || t.startsWith("#")) continue
    const item = t.match(/^-\s+action:\s*(.+)$/)
    if (item) {
      flush()
      cur = { action: unquote(item[1]) }
      continue
    }
    const res = t.match(/^resource:\s*(.+)$/)
    if (res) {
      if (!cur || cur.resource !== undefined) {
        throw new Error(`permissions: malformed rule line ${JSON.stringify(line)}`)
      }
      cur.resource = unquote(res[1])
      continue
    }
    const eff = t.match(/^effect:\s*(.+)$/)
    if (eff) {
      if (!cur || cur.effect !== undefined) {
        throw new Error(`permissions: malformed rule line ${JSON.stringify(line)}`)
      }
      cur.effect = unquote(eff[1])
      continue
    }
    throw new Error(`permissions: unparseable line inside permissions block ${JSON.stringify(line)}`)
  }
  if (inBlock) flush()
  return out
}
