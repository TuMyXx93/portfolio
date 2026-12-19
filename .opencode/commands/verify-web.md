# Verify Web Command

Alias: /verify-web

Action:

1. Run `pnpm audit --prod --audit-level=high`
2. Run `pnpm run format:check`
3. Run `pnpm run lint`
4. Run `pnpm run type-check`
5. Run `pnpm run spec:trace`
6. Run `pnpm run doc:drift`
7. Run `pnpm run test`
8. Run `pnpm run build`
9. Run `pnpm run test:e2e:ci` (runs Playwright against the single production build without triggering a second build)
10. Report concise pass/fail output and blockers.
