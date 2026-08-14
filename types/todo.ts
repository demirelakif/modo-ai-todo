export const TODO_PRIORITIES = ["high", "medium", "low"] as const
export const TODO_CATEGORIES = [
  "work",
  "personal",
  "health",
  "study",
  "shopping",
  "other",
] as const
export const TODO_RECURRENCES = [
  "none",
  "daily",
  "weekdays",
  "weekly",
  "monthly",
] as const

export type TodoPriority = (typeof TODO_PRIORITIES)[number]
export type TodoCategory = (typeof TODO_CATEGORIES)[number]
export type TodoRecurrence = (typeof TODO_RECURRENCES)[number]
export type TodoScheduleType = "flexible" | "fixed"
export type TodoPlanningStatus = "inbox" | "planned" | "missed" | "completed"

export interface Subtask {
  id: string
  title: string
  completed: boolean
}

export interface Todo {
  id: string
  title: string
  description?: string
  priority: TodoPriority
  category: TodoCategory
  completed: boolean
  createdAt: Date
  completedAt?: Date
  /** Due date and local reminder time. */
  dueDate?: Date
  /** Calendar placement. `dueDate` is retained for backwards compatibility. */
  scheduledStartAt?: Date
  /** A constraint; unlike scheduledStartAt this is not moved by replanning. */
  deadlineAt?: Date
  durationMinutes?: number
  remainingMinutes?: number
  scheduleType: TodoScheduleType
  planningStatus: TodoPlanningStatus
  locked: boolean
  recurrence: TodoRecurrence
  recurrencePaused?: boolean
  reminderOffsetsMinutes: number[]
  subtasks: Subtask[]
  goalId?: string
  recurrenceParentId?: string
}

export const getTodoScheduledStart = (todo: Todo): Date | undefined =>
  todo.scheduledStartAt ?? todo.dueDate

export interface TodoSummary {
  total: number
  completed: number
  pending: number
  highPriority: number
}
