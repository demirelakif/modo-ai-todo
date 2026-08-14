# Tests

Tests run with Node's test runner through `yarn test`.

- Test pure behavior rather than component implementation details.
- Use fixed local dates; do not depend on the current clock or timezone defaults.
- Cover Turkish parsing, date boundaries, planning conflicts and schema rejection/defaults.
- Keep fixtures minimal and assertions specific.
