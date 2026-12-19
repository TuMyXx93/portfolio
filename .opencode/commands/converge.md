# Converge Command

Alias: /converge

Action:

1. Run `/verify-web` gates cleanly:
   - `pnpm audit --prod --audit-level=high`
   - `pnpm run format:check`
   - `pnpm run lint`
   - `pnpm run type-check`
   - `pnpm run spec:trace`
   - `pnpm run doc:drift`
   - `pnpm run test`
   - `pnpm run build`
   - `pnpm run test:e2e:ci`
2. Verify active spec requirements and documentation remain synchronized (`0` errors in `spec:trace` and `doc:drift`).
3. Confirm working tree hygiene before PR or merge to `dev`/`main`.
