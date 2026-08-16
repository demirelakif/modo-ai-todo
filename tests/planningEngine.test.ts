import assert from "node:assert/strict"
import test from "node:test"
import type { ScheduleData } from "../types/schedule"
import type { Todo } from "../types/todo"
import {
  canPlaceTodo,
  createPlanProposal,
  getFreeSlots,
} from "../utils/planningEngine"

const date = new Date(2026, 7, 17, 8, 0)
const schedule: ScheduleData = {
  availability: [{ id: "monday", weekday: 1, startMinute: 9 * 60, endMinute: 18 * 60 }],
  commitments: [
    {
      id: "meeting",
      title: "Toplantı",
      startMinute: 10 * 60,
      endMinute: 11 * 60,
      recurrence: "weekly",
      weekdays: [1],
      createdAt: date,
    },
  ],
  preferences: {
    setupCompleted: true,
    intensity: "balanced",
    bufferMinutes: 10,
    morningCheckIn: false,
    eveningCheckIn: true,
  },
}

const todo = (updates: Partial<Todo> = {}): Todo => ({
  id: "todo-1",
  title: "Rapor",
  priority: "high",
  category: "work",
  completed: false,
  createdAt: date,
  durationMinutes: 60,
  scheduleType: "flexible",
  planningStatus: "inbox",
  locked: false,
  recurrence: "none",
  reminderOffsetsMinutes: [],
  subtasks: [],
  ...updates,
})

test("free slots exclude recurring commitments", () => {
  assert.deepEqual(getFreeSlots(date, schedule, []), [
    { startMinute: 540, endMinute: 600 },
    { startMinute: 660, endMinute: 1080 },
  ])
})

test("drag placement rejects a busy commitment", () => {
  assert.equal(canPlaceTodo(todo(), date, 10 * 60, schedule, []), false)
  assert.equal(canPlaceTodo(todo(), date, 11 * 60, schedule, []), true)
})

test("planner places inbox tasks in a valid free slot", () => {
  const result = createPlanProposal({ todos: [todo()], schedule, startDate: date, days: 1 })
  assert.equal(result.changes.length, 1)
  assert.equal(result.changes[0].to.getHours(), 9)
  assert.equal(result.unscheduledTodoIds.length, 0)
})

test("planner never places a new task earlier than the current time", () => {
  const now = new Date(2026, 7, 17, 17, 7)
  const result = createPlanProposal({
    todos: [todo({ durationMinutes: 30 })],
    schedule,
    startDate: now,
    days: 1,
    now,
  })

  assert.equal(result.changes.length, 1)
  assert.equal(result.changes[0].to.getHours(), 17)
  assert.equal(result.changes[0].to.getMinutes(), 15)
})

test("locked tasks are never moved by replanning", () => {
  const result = createPlanProposal({
    todos: [todo({ locked: true, planningStatus: "missed" })],
    schedule,
    startDate: date,
  })
  assert.equal(result.changes.length, 0)
})

test("a newly added commitment causes a conflicting flexible task to move", () => {
  const scheduledStartAt = new Date(2026, 7, 17, 10, 0)
  const result = createPlanProposal({
    todos: [
      todo({
        scheduledStartAt,
        dueDate: scheduledStartAt,
        planningStatus: "planned",
      }),
    ],
    schedule,
    startDate: date,
    days: 1,
  })
  assert.equal(result.changes.length, 1)
  assert.equal(result.changes[0].to.getHours(), 9)
})
