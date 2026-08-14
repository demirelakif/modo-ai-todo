import AsyncStorage from "@react-native-async-storage/async-storage"
import {
  TODO_CATEGORIES,
  TODO_PRIORITIES,
  TODO_RECURRENCES,
  type Todo,
} from "../types/todo"
import type { ScheduleData } from "../types/schedule"

const TODOS_KEY = "todos:v3"
const PREVIOUS_TODOS_KEY = "todos:v2"
const LEGACY_TODOS_KEY = "todos"
const SCHEDULE_KEY = "schedule:v1"

const normalizeTodo = (todo: Record<string, unknown>): Todo => {
  const createdAt = new Date(String(todo.createdAt ?? new Date().toISOString()))
  const dueDate = todo.dueDate ? new Date(String(todo.dueDate)) : undefined
  const scheduledStartAt = todo.scheduledStartAt
    ? new Date(String(todo.scheduledStartAt))
    : dueDate
  const deadlineAt = todo.deadlineAt
    ? new Date(String(todo.deadlineAt))
    : undefined
  const completedAt = todo.completedAt
    ? new Date(String(todo.completedAt))
    : undefined
  const priority = TODO_PRIORITIES.includes(todo.priority as Todo["priority"])
    ? (todo.priority as Todo["priority"])
    : "medium"
  const category = TODO_CATEGORIES.includes(todo.category as Todo["category"])
    ? (todo.category as Todo["category"])
    : "other"
  const recurrence = TODO_RECURRENCES.includes(
    todo.recurrence as Todo["recurrence"]
  )
    ? (todo.recurrence as Todo["recurrence"])
    : "none"

  return {
    id: String(todo.id),
    title: String(todo.title ?? "İsimsiz görev"),
    description:
      typeof todo.description === "string" ? todo.description : undefined,
    priority,
    category,
    completed: Boolean(todo.completed),
    createdAt: Number.isNaN(createdAt.getTime()) ? new Date() : createdAt,
    completedAt:
      completedAt && !Number.isNaN(completedAt.getTime())
        ? completedAt
        : undefined,
    dueDate:
      dueDate && !Number.isNaN(dueDate.getTime()) ? dueDate : undefined,
    scheduledStartAt:
      scheduledStartAt && !Number.isNaN(scheduledStartAt.getTime())
        ? scheduledStartAt
        : undefined,
    deadlineAt:
      deadlineAt && !Number.isNaN(deadlineAt.getTime()) ? deadlineAt : undefined,
    durationMinutes:
      typeof todo.durationMinutes === "number" ? todo.durationMinutes : undefined,
    remainingMinutes:
      typeof todo.remainingMinutes === "number" ? todo.remainingMinutes : undefined,
    scheduleType: todo.scheduleType === "fixed" ? "fixed" : "flexible",
    planningStatus:
      todo.completed
        ? "completed"
        : todo.planningStatus === "inbox" || todo.planningStatus === "missed"
          ? todo.planningStatus
          : scheduledStartAt
            ? "planned"
            : "inbox",
    locked: Boolean(todo.locked),
    recurrence,
    recurrencePaused: todo.recurrencePaused === true,
    reminderOffsetsMinutes: Array.isArray(todo.reminderOffsetsMinutes)
      ? todo.reminderOffsetsMinutes.filter(
          (value): value is number => typeof value === "number" && value >= 0
        )
      : [],
    subtasks: Array.isArray(todo.subtasks)
      ? todo.subtasks
          .filter(
            (subtask): subtask is Record<string, unknown> =>
              Boolean(subtask) && typeof subtask === "object"
          )
          .map((subtask, index) => ({
            id: String(subtask.id ?? `${todo.id}-subtask-${index}`),
            title: String(subtask.title ?? "Alt görev"),
            completed: Boolean(subtask.completed),
          }))
      : [],
    goalId: typeof todo.goalId === "string" ? todo.goalId : undefined,
    recurrenceParentId:
      typeof todo.recurrenceParentId === "string"
        ? todo.recurrenceParentId
        : undefined,
  }
}

export const normalizeTodosPayload = (value: unknown): Todo[] => {
  if (!Array.isArray(value)) return []
  return value
    .filter(
      (todo): todo is Record<string, unknown> =>
        Boolean(todo) && typeof todo === "object" && "id" in todo
    )
    .map(normalizeTodo)
}

export const saveTodos = async (todos: Todo[]): Promise<void> => {
  try {
    await AsyncStorage.setItem(TODOS_KEY, JSON.stringify(todos))
  } catch (error) {
    console.error("Error saving todos:", error)
  }
}

export const loadTodos = async (): Promise<Todo[]> => {
  try {
    const todosJson =
      (await AsyncStorage.getItem(TODOS_KEY)) ??
      (await AsyncStorage.getItem(PREVIOUS_TODOS_KEY)) ??
      (await AsyncStorage.getItem(LEGACY_TODOS_KEY))
    if (todosJson) {
      const todos = JSON.parse(todosJson)
      const normalized = normalizeTodosPayload(todos)
      await saveTodos(normalized)
      return normalized
    }
    return []
  } catch (error) {
    console.error("Error loading todos:", error)
    return []
  }
}

export const clearTodos = async (): Promise<void> => {
  try {
    await Promise.all([
      AsyncStorage.removeItem(TODOS_KEY),
      AsyncStorage.removeItem(PREVIOUS_TODOS_KEY),
      AsyncStorage.removeItem(LEGACY_TODOS_KEY),
    ])
  } catch (error) {
    console.error("Error clearing todos:", error)
  }
}

export const saveSchedule = async (data: ScheduleData): Promise<void> => {
  await AsyncStorage.setItem(SCHEDULE_KEY, JSON.stringify(data))
}

export const normalizeSchedulePayload = (value: unknown): ScheduleData | null => {
  if (!value || typeof value !== "object") return null
  const source = value as Partial<ScheduleData>
  if (!Array.isArray(source.availability) || !Array.isArray(source.commitments)) return null
  return {
    availability: source.availability
      .filter((item) => item && Number.isInteger(item.weekday))
      .map((item, index) => ({
        id: String(item.id ?? `imported-window-${index}`),
        weekday: Math.max(0, Math.min(6, Number(item.weekday))),
        startMinute: Math.max(0, Math.min(1439, Number(item.startMinute))),
        endMinute: Math.max(1, Math.min(1440, Number(item.endMinute))),
      }))
      .filter((item) => item.endMinute > item.startMinute),
    commitments: source.commitments
      .filter((item) => item && typeof item.title === "string")
      .map((item, index) => ({
        id: String(item.id ?? `imported-commitment-${index}`),
        title: String(item.title).slice(0, 120),
        startMinute: Math.max(0, Math.min(1439, Number(item.startMinute))),
        endMinute: Math.max(1, Math.min(1440, Number(item.endMinute))),
        recurrence: (
          item.recurrence === "daily" || item.recurrence === "weekly"
            ? item.recurrence
            : "none"
        ) as "none" | "daily" | "weekly",
        weekdays: Array.isArray(item.weekdays)
          ? item.weekdays.map(Number).filter((day) => day >= 0 && day <= 6)
          : [],
        dateKey: typeof item.dateKey === "string" ? item.dateKey : undefined,
        createdAt: item.createdAt ? new Date(item.createdAt) : new Date(),
      }))
      .filter((item) => item.endMinute > item.startMinute),
    preferences: {
      setupCompleted: Boolean(source.preferences?.setupCompleted),
      intensity:
        source.preferences?.intensity === "relaxed" || source.preferences?.intensity === "intense"
          ? source.preferences.intensity
          : "balanced",
      bufferMinutes: Math.max(0, Math.min(60, Number(source.preferences?.bufferMinutes ?? 10))),
      morningCheckIn: Boolean(source.preferences?.morningCheckIn),
      eveningCheckIn: source.preferences?.eveningCheckIn !== false,
    },
  }
}

export const loadSchedule = async (): Promise<ScheduleData | null> => {
  try {
    const value = await AsyncStorage.getItem(SCHEDULE_KEY)
    if (!value) return null
    return normalizeSchedulePayload(JSON.parse(value))
  } catch {
    return null
  }
}

export const clearSchedule = async (): Promise<void> => {
  await AsyncStorage.removeItem(SCHEDULE_KEY)
}
