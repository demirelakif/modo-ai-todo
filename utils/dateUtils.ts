import type { TodoRecurrence } from "@/types/todo"

const DAY_MS = 24 * 60 * 60 * 1000

export const startOfLocalDay = (date: Date): Date => {
  const result = new Date(date)
  result.setHours(0, 0, 0, 0)
  return result
}

export const isSameLocalDay = (left: Date, right: Date): boolean =>
  left.getFullYear() === right.getFullYear() &&
  left.getMonth() === right.getMonth() &&
  left.getDate() === right.getDate()

export const toLocalDateKey = (date: Date): string => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

export const parseLocalDate = (value: string): Date | undefined => {
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/.exec(
    value
  )
  if (!match) return undefined

  const [, year, month, day, hour = "09", minute = "00"] = match
  const parsed = new Date(
    Number(year),
    Number(month) - 1,
    Number(day),
    Number(hour),
    Number(minute),
    0,
    0
  )
  return Number.isNaN(parsed.getTime()) ? undefined : parsed
}

export const addLocalDays = (date: Date, days: number): Date => {
  const result = new Date(date)
  result.setDate(result.getDate() + days)
  return result
}

export const daysBetween = (from: Date, to: Date): number =>
  Math.max(
    0,
    Math.ceil(
      (startOfLocalDay(to).getTime() - startOfLocalDay(from).getTime()) / DAY_MS
    )
  )

export const getNextOccurrence = (
  date: Date,
  recurrence: TodoRecurrence
): Date | undefined => {
  if (recurrence === "none") return undefined

  const next = new Date(date)
  if (recurrence === "daily") next.setDate(next.getDate() + 1)
  if (recurrence === "weekly") next.setDate(next.getDate() + 7)
  if (recurrence === "monthly") next.setMonth(next.getMonth() + 1)
  if (recurrence === "weekdays") {
    do {
      next.setDate(next.getDate() + 1)
    } while (next.getDay() === 0 || next.getDay() === 6)
  }
  return next
}

export const setLocalTime = (date: Date, hours: number, minutes: number): Date => {
  const result = new Date(date)
  result.setHours(hours, minutes, 0, 0)
  return result
}
