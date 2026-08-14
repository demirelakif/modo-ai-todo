import assert from "node:assert/strict"
import test from "node:test"
import { aiTodoListSchema } from "../services/ai/schemas"

test("AI schema rejects unknown categories", () => {
  const result = aiTodoListSchema.safeParse({
    todos: [{ title: "Test", priority: "medium", category: "invalid" }],
  })
  assert.equal(result.success, false)
})

test("AI schema applies safe defaults", () => {
  const result = aiTodoListSchema.parse({
    todos: [{ title: "Test" }],
  })
  assert.equal(result.todos[0].recurrence, "none")
  assert.deepEqual(result.todos[0].subtasks, [])
})
