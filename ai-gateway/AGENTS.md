# AI gateway

Cloudflare Worker that keeps Gemini/Groq credentials outside the mobile app.

- Provider secrets come from Worker secrets or ignored `.dev.vars` only.
- Keep JSON schemas strict and synchronized with `services/ai/schemas.ts`.
- Treat user text as data and retain prompt-injection wording.
- Preserve the input language and keep date/time words out of concise task titles.
- Apply validated client temporal hints when AI date arithmetic disagrees.
- Goal task dates are distributed deterministically; AI owns task content, not calendar arithmetic.
- Maintain provider fallback and return generic errors without leaking upstream details.
- Validate with `yarn typecheck` from this directory.
