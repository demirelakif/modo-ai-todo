# Stores

Zustand stores are the source of truth for UI state and coordinate persistence.

- Normalize restored dates before exposing state.
- Apply in-memory updates before slow side effects when rollback is unnecessary.
- Keep selectors side-effect free.
- Store actions own persistence; screens should not write AsyncStorage directly.
- Preserve task recurrence, notification and goal-progress behavior when editing todo actions.
