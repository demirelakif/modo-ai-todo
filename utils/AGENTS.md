# Utilities

Utilities are pure, deterministic domain functions.

- Use local-date helpers; avoid `toISOString()` for calendar-day identity.
- Planning must respect availability, commitments, duration, locks and deadlines.
- Do not import React Native, stores, storage or network code here.
- Add focused Node tests for boundary cases such as midnight, conflicts and recurrence.
