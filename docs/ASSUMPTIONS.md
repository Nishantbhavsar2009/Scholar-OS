# Assumptions — Scholar OS Restructuring

Assumptions made during the repository restructuring. Items flagged here may need human review.

---

## Design Files

1. **No image design files found.** The project contained no `.fig`, `.sketch`, `.svg`, `.png`, `.pdf`, or `.ai` files. All design direction was derived from:
   - `PRD.md` — complete product requirements
   - `design_guidelines.json` — full design system spec
   - `components.json` — ShadCN component config

2. **SVG icons created as placeholders.** PWA icons (192px, 512px) were created as simple SVG text badges. These should be replaced with proper branded icons.

3. **No source code directory existed.** The original project was built on the Emergent.sh platform, which does not expose a `src/` directory locally. A fresh Vite + React scaffold was created.

---

## Architecture Decisions

4. **CRA → Vite migration.** The original project used Create React App + CRACO. The restructured project uses Vite, which is faster, actively maintained, and natively supports ES modules. Original CRA configs are archived in `frontend/design/source/`.

5. **Express 5 chosen for bridge.** The bridge uses Express 5 (stable as of 2025). The `server.py` (FastAPI + MongoDB) from the original project was not applicable for the local-first design.

6. **better-sqlite3 over JSON files.** SQLite was chosen over plain JSON files for durability, concurrent access safety, and query capability.

7. **Dexie over raw IndexedDB.** Dexie provides a cleaner API and versioned schema migrations for IndexedDB.

---

## Naming & Organization

8. **Design files classified as "source" specs.** Since all design artifacts were JSON/MD specs (not visual mockups), they were archived under `frontend/design/source/` rather than `exports/`.

9. **Component names inferred from PRD.** Component names (e.g., `TaskCard`, `KanbanColumn`, `MatrixQuadrant`) were inferred from the PRD screen descriptions. These are recommendations and can be renamed.

10. **Macro template params use string interpolation.** The `{{paramName}}` syntax was chosen for simplicity. A more robust templating engine (e.g., Mustache) could be adopted later.

---

## Security

11. **Preview mode enforced by default.** All OS-modifying commands (AppleScript, OpenClaw) default to preview mode. This is a conservative safety measure.

12. **No bridge authentication in scaffold.** Token-based auth is documented in SECURITY.md but not implemented. Should be added before any remote access.

13. **OPENCLAW_TEST_MODE=true by default.** The `.env.example` enables test mode, preventing any real OS commands during development.

---

## Items Needing Human Review

- [ ] Replace SVG icon placeholders with proper branded icons
- [ ] Download and localize the Unsplash avatar image for offline use
- [ ] Verify macro templates against actual OpenClaw API when available
- [ ] Add bridge token authentication before enabling remote access
- [ ] Consider if Emergent.sh platform assets can be exported to `frontend/design/exports/`
