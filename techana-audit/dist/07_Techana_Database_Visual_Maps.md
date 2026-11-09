# 07 — Techana Database Visual Maps

*All diagrams are Mermaid sources under `diagrams/` (editable, render in GitHub, VS Code, mermaid.live or the HTML report `html/index.html`). Legend: `diagrams/legend.md`. Current-state ER diagrams were generated from the live catalog on 2026-11-09; proposed diagrams are labelled **Proposed — Not Implemented**. No diagram contains an invented table or relationship: every entity name appears in `appendix/table_register.md` or in `sql/01_proposed_schema.sql`.*

## 1. Current Techana database overview

| # | Diagram | File | What it shows |
|---|---|---|---|
| Map 1 | Global architecture | `diagrams/map1_global_architecture.mmd` | Products → runtimes (Cloudflare Workers, Vercel) → Supabase API layer → PostgreSQL schemas; staging; Locationaty; external systems; shared services |
| Map 1b | Global schema map | `diagrams/global_schema_map.mmd` | 70+ table families as nodes, foreign keys between families as weighted edges; hubs highlighted |
| Map 3 | Dependency map | `diagrams/map3_dependency_map.mmd` | Frontend → API endpoint kind → function layer → hub tables with counts (functions referencing each table, incoming FKs) |
| Map 4 | Data duplication map | `diagrams/map4_duplication_map.mmd` | Confirmed (solid) vs suspected (dashed) duplication for customers, products, people, sales lines, invoice balances, inventory, notifications |

## 2. Current ER diagrams (generated, AS-IS)

`diagrams/er_core_business.mmd` (28 hub tables, 71 relationships) plus one diagram per table family — 54 for `public`, 50 for `private` (keys only), one for `erp` — listed in `diagrams/er_index.json`. Examples: `er_public_orders.mmd`, `er_public_maintenance_1.mmd`, `er_public_partner_os_1..4.mmd`, `er_public_sales.mmd`, `er_erp_schema.mmd`. Each entity shows PK, FKs, up to nine business columns and a `+N more` marker; cardinality is derived from unique constraints (`||--||` when the FK column is unique, else `||--o{`).

Reading guide for non-developers: a box is a table (a spreadsheet); the first lines are its key columns; a line between boxes means one table points at the other by id. Where two boxes carry the same descriptive words (name, phone, barcode) that is the duplication the audit reports.

## 3. Data duplication map
`diagrams/map4_duplication_map.mmd` — see report 05 §5 for the evidence behind every red node (counts measured live: 9,701 drifted customer labels in `mnt_cases`, 60 duplicate products, 36 duplicated phones, 0 inventory mismatches, …).

## 4. Proposed normalized ER diagrams — Proposed — Not Implemented
`diagrams/diagramB_tobe_core.mmd` (core TO-BE, 26 entities). Full DDL in `sql/01_proposed_schema.sql`.

## 5. Before vs after
* `diagrams/diagramA_asis_core.mmd` — AS-IS core with audit annotations on redundant fields (`COPY of …`), missing FKs (`NO FK`), free-text lookups and workflow mixing.
* `diagrams/diagramC_before_after.mmd` — LEFT current / RIGHT proposed, same names and colours, arrows show where each current structure lands.

## 6. Data transformation map
`diagrams/diagramD_data_movement.mmd` — column-group level movement from current tables to proposed tables, including what stays unchanged (derived caches, logs, ERP mirror).

## 7. Final product / API / database dependency map
`diagrams/diagramE_full_optimized.mmd` — products → APIs → services → schemas → normalized tables, with existing (green/grey) and proposed (blue) elements distinguished.

## 8. Locationaty
`diagrams/locationaty_er.mmd` — current five-table schema with the jsonb attribute blocks annotated; proposed relational columns are described in report 06 §9.

## 9. Rendering and export
Rendered inline in `html/index.html` (Mermaid 10 from CDN; print to PDF from the browser for a static copy). SVG/PNG export was not produced on the audit machine (no node/mermaid-cli); run `npx -p @mermaid-js/mermaid-cli mmdc -i diagrams/<file>.mmd -o <file>.svg` on any machine with node to export.
