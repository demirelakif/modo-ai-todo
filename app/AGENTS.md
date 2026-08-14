# App routes

Expo Router screens compose stores, services and reusable components; keep domain logic outside route files.

- `app/(tabs)/todo.tsx` owns daily-plan orchestration, previews and modals.
- Use safe-area insets for fixed headers, footers and full-screen modals.
- User-visible async fallbacks must be explicit; never present local parsing as AI output.
- Keep destructive actions behind confirmation and accessibility labels on icon buttons.
- Date selection uses local `Date` values and helpers from `utils/dateUtils.ts`.
