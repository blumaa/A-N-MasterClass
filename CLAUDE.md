@AGENTS.md
@~/.claude/AGENTS-COMPACT.md

# masterclass

Multi-tenant Kajabi-like platform. Plan + decisions log (G0–G30): `docs/PLAN.md`.

- Rule G0: mimic Kajabi behaviour (verify on help.kajabi.com) unless docs/PLAN.md says otherwise.
- TDD. `pnpm verify` green while working. Before every push: commit, then `pnpm verify:ci` green (CI verify job from a clean checkout, CI env only). After push: CI must be green.
- UI: MDS + CSS Modules. No Tailwind.
- Host -> space: `src/proxy.ts` -> `src/lib/tenancy/`. Platform host SSOT: `src/config/platform.ts`.
- Dev hosts: `localhost` (platform admin), `discover.localhost`, `old-time-fiddle.localhost` (organizations), `<slug>.localhost` (space).
- Reference app: `../kinbaku-study-group` (copy code, never share — G27).
- Storybook: `pnpm storybook` (port 6006). App components + real screens + journey map. MDS basics live in MDS's own Storybook.
- New component: story in `src/stories/components/`. New or moved screen: story in `src/stories/journeys/`, row in `map/mapData.ts`. Check: `pnpm test:storybook`.
