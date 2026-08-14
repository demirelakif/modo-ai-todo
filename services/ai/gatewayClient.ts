import {
  aiGoalPlanSchema,
  aiScheduleInterpretationSchema,
  aiTodoListSchema,
  type AiGoalTask,
  type AiScheduleInterpretation,
  type AiTodo,
} from "./schemas"
import { createLocalGoalPlan, parseLocally } from "./localPlanner"
import { parseRoutineTextLocally } from "./scheduleParser"
import { toLocalDateKey } from "@/utils/dateUtils"

const GATEWAY_URL = process.env.EXPO_PUBLIC_AI_GATEWAY_URL?.replace(/\/$/, "")
const REQUEST_TIMEOUT_MS = 25_000

const toLocalIsoWithOffset = (date: Date): string => {
  const offsetMinutes = -date.getTimezoneOffset()
  const sign = offsetMinutes >= 0 ? "+" : "-"
  const absoluteOffset = Math.abs(offsetMinutes)
  const pad = (value: number) => String(value).padStart(2, "0")
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}${sign}${pad(Math.floor(absoluteOffset / 60))}:${pad(absoluteOffset % 60)}`
}

export type AiParseSource = "gateway" | "local"
export type AiFallbackReason = "not_configured" | "timeout" | "unavailable"

export interface TodoParseResult {
  todos: AiTodo[]
  source: AiParseSource
  fallbackReason?: AiFallbackReason
}

export interface GoalPlanResult {
  tasks: AiGoalTask[]
  source: AiParseSource
  fallbackReason?: AiFallbackReason
}

export const isAiGatewayConfigured = Boolean(GATEWAY_URL)

const request = async <T>(path: string, body: unknown, parse: (value: unknown) => T): Promise<T> => {
  if (!GATEWAY_URL) throw new Error("AI gateway is not configured")
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  try {
    const response = await fetch(`${GATEWAY_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    })
    if (!response.ok) throw new Error(`AI gateway returned ${response.status}`)
    return parse(await response.json())
  } finally {
    clearTimeout(timeout)
  }
}

export const parseTodoTextWithMeta = async (
  input: string,
  now = new Date()
): Promise<TodoParseResult> => {
  try {
    const temporalHints = parseLocally(input, now).map((todo) => ({
      dueAt: todo.dueAt,
      timingIntent: todo.timingIntent,
      durationMinutes: todo.durationMinutes,
    }))
    const todos = await request(
      "/v1/todos/parse",
      {
        input: input.slice(0, 2_000),
        now: now.toISOString(),
        localNow: toLocalIsoWithOffset(now),
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        locale: "tr-TR",
        temporalHints,
      },
      (value) => aiTodoListSchema.parse(value).todos
    )
    return { todos, source: "gateway" }
  } catch (error) {
    const fallbackReason: AiFallbackReason = !GATEWAY_URL
      ? "not_configured"
      : error instanceof Error && error.name === "AbortError"
        ? "timeout"
        : "unavailable"
    return { todos: parseLocally(input, now), source: "local", fallbackReason }
  }
}

export const parseTodoText = async (input: string, now = new Date()): Promise<AiTodo[]> =>
  (await parseTodoTextWithMeta(input, now)).todos

export const generateGoalPlanWithMeta = async (input: {
  goalTitle: string
  motivation: string
  dueDate: Date
  restDays: number[]
  dailyMinutes?: number
  maxTasksPerDay?: number
}): Promise<GoalPlanResult> => {
  try {
    const tasks = await request(
      "/v1/goals/plan",
      {
        ...input,
        dueDate: input.dueDate.toISOString(),
        dueDateKey: toLocalDateKey(input.dueDate),
        localToday: toLocalDateKey(new Date()),
        locale: "tr-TR",
      },
      (value) => aiGoalPlanSchema.parse(value).tasks
    )
    return { tasks, source: "gateway" }
  } catch (error) {
    const fallbackReason: AiFallbackReason = !GATEWAY_URL
      ? "not_configured"
      : error instanceof Error && error.name === "AbortError"
        ? "timeout"
        : "unavailable"
    return { tasks: createLocalGoalPlan(input), source: "local", fallbackReason }
  }
}

export const generateGoalPlan = async (input: Parameters<typeof generateGoalPlanWithMeta>[0]) =>
  (await generateGoalPlanWithMeta(input)).tasks

export const parseScheduleText = async (
  input: string,
  now = new Date()
): Promise<AiScheduleInterpretation> => {
  try {
    return await request(
      "/v1/schedule/parse",
      { input: input.slice(0, 2_000), now: now.toISOString(), locale: "tr-TR" },
      (value) => aiScheduleInterpretationSchema.parse(value)
    )
  } catch {
    return parseRoutineTextLocally(input, now)
  }
}
