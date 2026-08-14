import assert from "node:assert/strict"
import test from "node:test"
import { createLocalGoalPlan, parseLocally } from "../services/ai/localPlanner"

test("Turkish quick capture extracts tomorrow and reminder", () => {
  const now = new Date(2026, 7, 14, 12, 0)
  const [todo] = parseLocally("Yarın saat 9'da doktora git", now)
  assert.equal(todo.category, "health")
  assert.equal(todo.reminderOffsetsMinutes[0], 0)
  assert.equal(new Date(todo.dueAt!).getDate(), 15)
  assert.equal(todo.timingIntent, "exact")
})

test("Turkish quick capture keeps a concise title", () => {
  const now = new Date(2026, 7, 14, 12, 0)
  const [todo] = parseLocally("Yarın sabah 9'a koşu", now)
  assert.equal(todo.title, "Koşu")
  assert.equal(new Date(todo.dueAt!).getHours(), 9)
})

test("next-week weekday and evening range use the local start and duration", () => {
  const now = new Date(2026, 7, 14, 12, 0) // Friday
  const [todo] = parseLocally("Haftaya salı akşam 6 ile 9 arasında LinkedIn'de iş ara", now)
  const start = new Date(todo.dueAt!)
  assert.equal(start.getFullYear(), 2026)
  assert.equal(start.getMonth(), 7)
  assert.equal(start.getDate(), 18)
  assert.equal(start.getHours(), 18)
  assert.equal(todo.durationMinutes, 180)
  assert.equal(todo.title, "LinkedIn'de iş ara")
})

test("date-only input is treated as a deadline instead of an invented start time", () => {
  const now = new Date(2026, 7, 14, 12, 0)
  const [todo] = parseLocally("Yarın sunumu hazırla", now)
  assert.equal(todo.timingIntent, "deadline")
  assert.deepEqual(todo.reminderOffsetsMinutes, [])
})

test("quick capture detects recurrence", () => {
  const [todo] = parseLocally("Her hafta raporu gönder")
  assert.equal(todo.recurrence, "weekly")
  assert.equal(todo.category, "work")
})

test("local goal plan respects daily task cap and rest days", () => {
  const tasks = createLocalGoalPlan({
    goalTitle: "Sunum hazırla",
    dueDate: new Date(2026, 7, 21),
    restDays: [0, 6],
    dailyMinutes: 60,
    maxTasksPerDay: 2,
  })
  const perDate = Object.values(
    tasks.reduce<Record<string, number>>((counts, task) => {
      counts[task.scheduledDate] = (counts[task.scheduledDate] ?? 0) + 1
      return counts
    }, {})
  )
  assert.ok(perDate.every((count) => count <= 2))
  assert.ok(tasks.every((task) => task.durationMinutes === 30))
})
