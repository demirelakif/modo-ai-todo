# Services

Services own persistence, notifications, analytics and external boundaries.

- Update UI state before slow notification/network work when safe.
- Never log task contents, credentials or full AI prompts to analytics.
- Keep storage migrations backward compatible with older serialized tasks.
- `geminiService.ts` is only a compatibility export; provider calls belong in `services/ai/` or `ai-gateway/`.
- External failures should return a typed result or throw a user-actionable error; avoid silent behavior changes.
