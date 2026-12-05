/**
 * configure-software — docs-first, hypothesis-verified software configuration.
 *
 * Ports the review-converged setup that lived in nixos-config's
 * `.opencode/` (converged R1–R9, closed 2026-12-04) into a per-repo-enableable
 * plugin. Each repo opts in with ONE line in its `opencode.json`:
 *
 *   "plugins": [ "…", "../llm-harness-plugins/configure-software/opencode" ]
 *
 * and keeps the mandate (docs-first, hypothesis-verified) in its own
 * AGENTS.md — the mandate is repo-specific prose and stays repo-owned.
 *
 * Registered here (no symlinks; plugin directories are never scanned, so
 * everything goes through the V2 transform editors):
 *
 * - skills: `configure-software` (+ references/), `validate-command`
 *   → `ctx.skill.transform`, via shared/v2-skills.ts. The skill's base
 *   directory is the real SKILL.md's directory, so `references/*` resolve
 *   inside this package.
 * - agent:  `software-config-auditor` (subagent, deny-by-default 95-rule
 *   permission block) → `ctx.agent.transform`.
 *
 * V2-only on purpose: the V1 permission schema is a closed verb->effect map
 * (no per-resource patterns), so a V1 path could not express the converged
 * ruleset at all — it would be a silent downgrade, not a fallback. Requires
 * OpenCode V2.
 *
 * If a repo defines an agent with the same id in its config, the repo's
 * wins: the transform skips ids already present (same convention as
 * shared/agents.ts).
 */
import { join } from "path"
import { readFileSync } from "fs"
import { createLogger } from "../../shared/plugin-logger"
import { moduleDir } from "../../shared/module-dir"
import { writeLoadCanary } from "../../shared/load-canary"
import { registerSkillDir } from "../../shared/v2-skills"
import { readAgentRecords } from "../../shared/agents"
import { parseModelRef } from "../../shared/model-ref"
import { parsePermissionsList } from "./permissions"

const pluginDir = join(moduleDir(import.meta.url, import.meta.dir), "..")
const skillsDir = join(pluginDir, "skills")
const agentsDir = join(pluginDir, "agents")

export default {
  id: "configure-software",
  // V2-only on purpose (see header): a V1 path could not express the
  // converged permission ruleset — the contract test honors this marker.
  v2Only: true,

  async setup(ctx: any) {
    writeLoadCanary("configure-software")
    const logger = createLogger(ctx, "configure-software")

    const skills = await ctx.skill.transform((editor: any) => registerSkillDir(editor, skillsDir))

    let rules = 0
    const agents = await ctx.agent.transform((editor: any) => {
      let n = 0
      for (const rec of readAgentRecords(agentsDir)) {
        // A repo-defined agent of the same id wins (config is read first).
        if (editor.get(rec.id)) continue
        const raw = readFileSync(join(agentsDir, `${rec.id}.md`), "utf8")
        const recRules = parsePermissionsList(raw)
        editor.update(rec.id, (agent: any) => {
          agent.name = rec.id
          if (rec.description) agent.description = rec.description
          agent.mode = rec.mode
          if (rec.steps) agent.steps = rec.steps
          if (rec.color) agent.color = rec.color
          if (rec.hidden) agent.hidden = true
          if (rec.model) {
            const ref = parseModelRef(rec.model)
            if (ref) agent.model = ref
          }
          agent.system = rec.system
          // Rules are APPENDED to the runtime defaults (last match wins), the
          // same merge order a project-local .opencode/agents file gets — the
          // block's deny-then-allow-then-narrow-deny layout depends on it.
          for (const rule of recRules) agent.permissions.push(rule)
        })
        rules += recRules.length
        n++
      }
      return n
    })

    logger.info(
      `plugin active — ${skills} skills, ${agents} agents, ${rules} permission rules (agents/${agentsDir.split("/").pop()})`,
    )
  },
}
