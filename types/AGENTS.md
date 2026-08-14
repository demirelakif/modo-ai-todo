# Domain types

Keep shared contracts provider-agnostic and serializable.

- `scheduledStartAt` is placement; `deadlineAt` is a constraint.
- `dueDate` remains for backward compatibility—use `getTodoScheduledStart()` when reading placement.
- Update storage normalization, schemas and tests when adding persisted fields.
- Prefer literal unions and exported constants over duplicate string unions.
