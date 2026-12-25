# APS Frontend (`domestic-aps`) — AGENTS.md

> **Authority**: Single authoritative repo is `D:\Work\BENDA\domestic-aps` (`origin/master @ bd260a7`).
> This file is loaded on the isolated foundation branch `jb919914087/aps-p1-foundation`.
> Keep this guide ≤100 lines. Prose never overrides executable gates.

## 1. Minimal Rule Load (`project:aps`)
Run before changing code or governance files:
```sh
pwsh -NoProfile -File D:/Work/Orca-Projects/Projects/portfolio/check-governance.ps1 -Scope project:aps
```
Active rule IDs (`rules-registry.json`):
- `R-GLB-001` [BLOCKER]: No gate self-modification; protected-path edits require `NEEDS_INDEPENDENT_REVIEW`.
- `R-GLB-002` [ERROR]: Single source of truth for ledgers; no duplicate/drifted rule versions.
- `R-GLB-003` [BLOCKER]: No `.skip`/`.only`/deleting critical tests; bind evidence to commit SHA.
- `R-GLB-004` [ERROR]: Anti-recurrence loop — 2nd occurrence sinks to L1/L2 executable check.
- `R-GLB-005` [BLOCKER]: Owner approval required for remote permissions, Rulesets, auto-merge, deploys.
- `R-GLB-006` [BLOCKER]: PingCode dual-space isolation (verify target space before any call).
- `R-ROLE-001` [BLOCKER]: Separation of duties across Dev, QA, and Release Guard (no self-review).
- `R-APS-001` [BLOCKER]: Authority repo confirmed (`bd260a7`); G2/P1 & legacy merges gated on owner approval; `PartLabel` must clear state on close and await `printPartLabel`.

## 2. Tech Stack & Constraints
- Stack: **Vue 3.2+** (`^3.2.25`), **Vite 2.9** (`^2.9.16`), **Element Plus** (`^2.2.0` declared), **Pinia**, **Axios**, **Less**, **JavaScript** (do NOT force-migrate to TS).
- Do **NOT** upgrade `vite@2.9.x` or alter `build-test` / `build-online` semantics.
- Unit tests use Node native `node:test` + `node:assert/strict` (Vitest 0.28+ conflicts with Vite 2.9).
- ESLint 9 flat config (`eslint.config.mjs`) separates legacy baseline warnings/errors from new regressions.
- Never bulk-reformat or mass-edit unrelated legacy `src/` files.

## 3. Protected Paths (`NEEDS_INDEPENDENT_REVIEW`)
Any diff touching these paths fails `npm run check:diff` until independently reviewed (QA / Release Guard) and explicitly approved where L3 applies:
- `.github/workflows/**`
- `scripts/verify*`, `scripts/check-*`, `package.json`
- `AGENTS.md`
- `eslint.config.*`, `vitest.config.*`
- `tests/guardrails*`, `tests/fixtures/eslint-legacy-baseline.json`
- `**/rules-registry.json`, `**/check-governance.ps1`, `**/G0_G3_SOP.md`, `**/BUSINESS_RULES.md`

## 4. Forbidden Actions
- Do NOT modify `master`, `jaeger` (`#143`), desktop legacy repos (`APS重构`, `APS配件分类-test`), or archive dirs.
- Do NOT push, alter GitHub Rulesets/branch protections, enable auto-merge, or deploy.
- Do NOT add `.skip`, `.only`, `xtest`, `xit`, or weaken/delete assertions or baselines.
- Do NOT fabricate mock contract assertions for unverified backend APIs (mark `UNKNOWN_CONTRACT / GAP`).
- Do NOT merge the 3 archived candidate fixes (`Po/OrderQueryPart.vue`, `Mo/Vin.vue`, `Mo/Mo.vue` status bar) without explicit owner approval & backend verification.

## 5. Verification Commands
- `npm run lint` — ESLint strict on tooling/tests + legacy baseline gate on `src/`
- `npm run lint:report` — Full legacy ESLint violation summary across `src/`
- `npm test` — `node --test tests/*.test.mjs` (guardrails + positive/negative fixtures)
- `npm run check:rules` — Static rule & known-defect scan of `src/` + `UNVERIFIED_CONTRACTS`
- `npm run check:diff` — Protected-path & forbidden-diff check (fail-closed)
- `npm run check:workflow` — Static validation of `.github/workflows/aps-ci.yml`
- `npm run build-test` — Existing Vite 2.9 test build (unchanged semantics)
- `npm run verify` — Runs governance + lint + rules + tests + workflow + build-test

## 6. Active Boundaries & Open Gaps
- **`#143` (`jaeger @ bda5fcf`) overlap**: `src/views/Mo/MoCreate.vue`, `src/views/Mo/index.vue`.
- **`#140` / `Q1` / `Q2` / `Q7` unresolved**:
  - `POST /partLabel/print` real receipt schema & idempotency (`PartLabel.vue` early return hides parsing)
  - `mo.status` enum dictionary (blocks `Mo.vue` `orderStatusRef` fix)
  - `brand=0` query semantics, `brand="4"` engine filter decision, diagram hotspot summary API
  - DMS host `401`/`403` contract, role permission matrix (`/partDault`, `/partSupplier`, `PartLog`, `PartRelation.vue:165`)
