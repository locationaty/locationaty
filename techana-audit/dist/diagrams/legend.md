# Diagram legend

| Visual | Meaning |
|---|---|
| Dark green node | Canonical / existing production component or table that owns the fact |
| Red node | Confirmed redundant copy, overlapping table or structural issue (current state) |
| Blue node | **Proposed — Not Implemented** table, view or change |
| Light green node | Existing and legitimately repeated data (event log, derived cache, history, external mirror) |
| Grey node | External system |
| Orange cylinder | Database / schema |
| Solid arrow | Confirmed relationship or dependency (foreign key, call, data flow) |
| Dashed arrow | Suspected relationship or indirect call (through `pg_net`) |
| `PK` / `FK` / `UK` | Primary key / foreign key / unique key in ER diagrams |
| Attribute comment in quotes | Audit note: `COPY of …`, `NO FK`, `free text`, `explicit snapshot`, counts measured on 2026-11-09 |
| `||--o{` | one-to-many; `||--o|` one-to-zero-or-one; `}o--||` many-to-one |
| `+N more` attribute | the generated ER diagrams show keys plus up to nine notable columns; the full column list is in the data dictionary |
