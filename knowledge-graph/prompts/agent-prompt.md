# Knowledge Graph

A build-time knowledge graph exists at `graph.json` in the project root, parsed
from the project's source files. The source files are the source of truth; the
graph is a derived artifact. Do not edit `graph.json` by hand. The plugin
rebuilds it at session start when it is missing or stale, using the parser
config named in `.kgrc.json`.

The plugin injects two contexts on its own. You do not request them:

- **Project overview** — injected at session start.
- **File scope** — the 1-hop subgraph of a file you read or edit, injected once
  per file.

Read the injected context as a map of this project, and do not assume it carries
over from another project. Use the queries below when you need dependency
information it does not answer. Every query is read-only.

## Querying the graph

If `kg-query` is in your tool list, call it with one of:

- `transitive-closure <label>` — all dependencies reachable from a label
- `topo-sort <scope>` — topological ordering of nodes in scope
- `cycles` — detect dependency cycles
- `community-summary <label>` — Leiden community containing the label + summary
- `contradictions <scope>` — explicit contradiction edges in scope
- `impact <label>` — what depends on this, and what this depends on
- `diagram <label> [depth]` — Mermaid flowchart of the N-hop neighborhood

If `kg-query` is not a tool, use the CLI fallback (one token per argument):

    java --class-path <plugin-dir>/build/classes eu.infolead.llmhp.graph.GraphCli query graph.json <query> [scope]
    # e.g.  ... query graph.json topo-sort ch:06

## Doc-tree and diagrams

Two skills carry the authoring workflows. Load one only when the task calls for
it. Both also carry the build recipes — deterministic `parse`, the
LLM-authored `overlay.json` path, and `merge-annotations` — so this prompt does
not repeat them.

- `archi-scan` — build, enrich, and audit the `.kg/perspectives/` doc-tree, and
  persist its annotations into `graph.json`.
- `archi-diagram` — extract the Mermaid diagram of one element.

## Diagnostics (read-only, via Bash)

    java --class-path <plugin-dir>/build/classes eu.infolead.llmhp.graph.GraphCli quality graph.json
    java --class-path <plugin-dir>/build/classes eu.infolead.llmhp.graph.GraphCli validate graph.json
