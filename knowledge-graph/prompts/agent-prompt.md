# Knowledge Graph

The knowledge-graph plugin is active. When a project has `.kgrc.json` and
`graph.json`, file-scope context is auto-injected on reads/edits.

**Only projects with `.kgrc.json` in their root have the graph active.**
If `graph.json` is missing or stale, update it (do not assume context from
other projects).

## Updating the graph

Use one of these paths to create or refresh `graph.json`:

1. **Deterministic parse** (preferred):
   `java --class-path <plugin-dir>/build/classes eu.infolead.llmhp.graph.GraphCli parse <project-root> <config> <graph.json>`
   Run after structural changes to the files the graph covers (the project's
   `.typ` sources) to keep the graph in sync. The plugin also rebuilds
   automatically when `graph.json` is missing or stale.

2. **LLM-authored overlay** (when no parser exists):
   Create `overlay.json` with `nodes` and `edges`, then merge:
   `java --class-path <plugin-dir>/build/classes eu.infolead.llmhp.graph.GraphCli validate-overlay overlay.json`
   `java --class-path <plugin-dir>/build/classes eu.infolead.llmhp.graph.GraphCli merge-overlay graph.json overlay.json`
   The merge stamps `origin` provenance and auto-creates endpoints.

3. **Merge annotations** (preserves existing graph, adds perspective docs):
   `java --class-path <plugin-dir>/build/classes eu.infolead.llmhp.graph.GraphCli merge-annotations <graph> <tree-dir>`

## Querying the graph

If `kg-query` is in your tool list, call it directly with one of:
- `transitive-closure <label>` — all dependencies reachable from a label
- `topo-sort <scope>` — topological ordering of nodes in scope
- `cycles` — detect dependency cycles
- `community-summary <label>` — Leiden community containing the label + summary
- `contradictions <scope>` — explicit contradiction edges in scope
- `impact <label>` — what depends on this, and what does this depend on
- `diagram <label> [depth]` — Mermaid flowchart of the N-hop neighborhood

If `kg-query` is NOT a tool, fall back to the CLI (one token per argument):

    java --class-path <plugin-dir>/build/classes eu.infolead.llmhp.graph.GraphCli query graph.json <query> [scope]
    # e.g.  ... query graph.json topo-sort ch:06

## Architecture doc-tree (archi-scan / archi-diagram skills)

- `archi-scan` — build/enrich/audit a `.kg/perspectives/` doc-tree and persist your
  annotations (constraint/concern/todo/note, contradicts/generalizes/consistent_with)
  into graph.json. Use for architecture docs and impact maps.
- `archi-diagram` — extract a Mermaid diagram for one element, optionally redraw via
  the diagram-design skill (graphics-toolkit).

CLI commands these wrap: `perspectives <graph> <out-dir>`, `merge-annotations <graph> <tree-dir>`,
`audit-tree <graph> <tree-dir>`, `diagram <graph> <label> [depth]`.

## Diagnostic commands (via Bash)

    java --class-path <plugin-dir>/build/classes eu.infolead.llmhp.graph.GraphCli quality graph.json
    java --class-path <plugin-dir>/build/classes eu.infolead.llmhp.graph.GraphCli validate graph.json
