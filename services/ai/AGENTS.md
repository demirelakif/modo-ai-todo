# Mobile AI module

This module validates gateway responses and provides clearly labelled offline fallbacks.

- All remote responses pass through Zod schemas in `schemas.ts`.
- `gatewayClient.ts` is the only mobile HTTP boundary.
- `localPlanner.ts` is deterministic fallback logic, not AI; expose `source: "local"` to UI.
- Preserve `timingIntent`: `exact` resists auto-replanning but remains user-draggable; `deadline` is a constraint.
- Explicit local dates/ranges are deterministic temporal hints; AI supplies language and task quality.
- Never add provider secrets or direct Gemini/Groq calls to the mobile bundle.
- Add tests when changing parsing, time interpretation or schema defaults.
- Goal generation exposes its gateway/local source; never present deterministic fallback as AI output.
