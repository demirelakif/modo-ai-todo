import type { ScheduleData, TimeInterval, PlanChange } from "@/types/schedule"
import { INTENSITY_RATIOS } from "@/types/schedule"
import type { Todo } from "@/types/todo"
import { getTodoScheduledStart } from "@/types/todo"
import { addLocalDays, isSameLocalDay, toLocalDateKey } from "./dateUtils"

const clampMinute = (value: number) => Math.max(0, Math.min(24 * 60, Math.round(value)))

export const minuteOfDay = (date: Date): number => date.getHours() * 60 + date.getMinutes()

export const dateAtMinute = (date: Date, minute: number): Date => {
  const result = new Date(date)
  result.setHours(0, clampMinute(minute), 0, 0)
  return result
}

export const roundToStep = (minute: number, step = 15): number =>
  clampMinute(Math.round(minute / step) * step)

export const mergeIntervals = (intervals: TimeInterval[]): TimeInterval[] => {
  const sorted = intervals
    .filter((item) => item.endMinute > item.startMinute)
    .map((item) => ({
      startMinute: clampMinute(item.startMinute),
      endMinute: clampMinute(item.endMinute),
    }))
    .sort((a, b) => a.startMinute - b.startMinute)

  return sorted.reduce<TimeInterval[]>((result, current) => {
    const previous = result[result.length - 1]
    if (!previous || current.startMinute > previous.endMinute) return [...result, current]
    previous.endMinute = Math.max(previous.endMinute, current.endMinute)
    return result
  }, [])
}

export const getAvailabilityForDate = (date: Date, schedule: ScheduleData): TimeInterval[] =>
  schedule.availability
    .filter((item) => item.weekday === date.getDay())
    .map(({ startMinute, endMinute }) => ({ startMinute, endMinute }))

export const getCommitmentsForDate = (date: Date, schedule: ScheduleData): TimeInterval[] => {
  const key = toLocalDateKey(date)
  const weekday = date.getDay()
  return schedule.commitments
    .filter((item) => {
      if (item.recurrence === "none") return item.dateKey === key
      if (item.recurrence === "daily") return true
      return item.weekdays.includes(weekday)
    })
    .map(({ startMinute, endMinute }) => ({ startMinute, endMinute }))
}

export const getOccupiedTodoIntervals = (
  date: Date,
  todos: Todo[],
  excludedTodoId?: string
): TimeInterval[] =>
  todos
    .filter((todo) => {
      const start = getTodoScheduledStart(todo)
      return (
        todo.id !== excludedTodoId &&
        !todo.completed &&
        start &&
        isSameLocalDay(start, date) &&
        todo.planningStatus !== "inbox"
      )
    })
    .map((todo) => {
      const start = getTodoScheduledStart(todo)!
      return {
        startMinute: minuteOfDay(start),
        endMinute: minuteOfDay(start) + (todo.remainingMinutes ?? todo.durationMinutes ?? 30),
      }
    })

export const subtractIntervals = (
  availability: TimeInterval[],
  occupied: TimeInterval[]
): TimeInterval[] => {
  const blocked = mergeIntervals(occupied)
  return availability.flatMap((window) => {
    let cursor = window.startMinute
    const free: TimeInterval[] = []
    for (const interval of blocked) {
      if (interval.endMinute <= cursor || interval.startMinute >= window.endMinute) continue
      if (interval.startMinute > cursor) {
        free.push({ startMinute: cursor, endMinute: Math.min(interval.startMinute, window.endMinute) })
      }
      cursor = Math.max(cursor, interval.endMinute)
      if (cursor >= window.endMinute) break
    }
    if (cursor < window.endMinute) free.push({ startMinute: cursor, endMinute: window.endMinute })
    return free
  })
}

export const getFreeSlots = (
  date: Date,
  schedule: ScheduleData,
  todos: Todo[],
  excludedTodoId?: string
): TimeInterval[] =>
  subtractIntervals(
    getAvailabilityForDate(date, schedule),
    mergeIntervals([
      ...getCommitmentsForDate(date, schedule),
      ...getOccupiedTodoIntervals(date, todos, excludedTodoId),
    ])
  )

export const canPlaceTodo = (
  todo: Todo,
  date: Date,
  startMinute: number,
  schedule: ScheduleData,
  todos: Todo[]
): boolean => {
  const duration = todo.remainingMinutes ?? todo.durationMinutes ?? 30
  return getFreeSlots(date, schedule, todos, todo.id).some(
    (slot) => startMinute >= slot.startMinute && startMinute + duration <= slot.endMinute
  )
}

export type PlacementConflict = {
  kind: "outside_availability" | "commitment" | "todo"
  message: string
}

const intervalsOverlap = (startA: number, endA: number, startB: number, endB: number) =>
  startA < endB && endA > startB

const formatMinute = (minute: number) =>
  `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`

export const getPlacementConflict = (
  todo: Todo,
  date: Date,
  startMinute: number,
  schedule: ScheduleData,
  todos: Todo[]
): PlacementConflict | undefined => {
  const endMinute = startMinute + (todo.remainingMinutes ?? todo.durationMinutes ?? 30)
  const available = getAvailabilityForDate(date, schedule).some(
    (slot) => startMinute >= slot.startMinute && endMinute <= slot.endMinute
  )
  if (!available) return { kind: "outside_availability", message: "Bu saat, Programım bölümünde belirlediğin planlanabilir saatlerin dışında." }

  const key = toLocalDateKey(date)
  const commitment = schedule.commitments.find((item) => {
    const applies = item.recurrence === "none" ? item.dateKey === key : item.recurrence === "daily" || item.weekdays.includes(date.getDay())
    return applies && intervalsOverlap(startMinute, endMinute, item.startMinute, item.endMinute)
  })
  if (commitment) return { kind: "commitment", message: `“${commitment.title}” meşguliyeti ${formatMinute(commitment.startMinute)}–${formatMinute(commitment.endMinute)} arasında.` }

  const otherTodo = todos.find((item) => {
    const start = getTodoScheduledStart(item)
    if (!start || item.id === todo.id || item.completed || !isSameLocalDay(start, date) || item.planningStatus === "inbox") return false
    const otherStart = minuteOfDay(start)
    return intervalsOverlap(startMinute, endMinute, otherStart, otherStart + (item.remainingMinutes ?? item.durationMinutes ?? 30))
  })
  if (otherTodo) {
    const otherStart = minuteOfDay(getTodoScheduledStart(otherTodo)!)
    return { kind: "todo", message: `Bu aralıkta “${otherTodo.title}” görevi var (${formatMinute(otherStart)}–${formatMinute(otherStart + (otherTodo.remainingMinutes ?? otherTodo.durationMinutes ?? 30))}).` }
  }
  return undefined
}

const priorityScore = (todo: Todo): number => {
  const base = { high: 30, medium: 20, low: 10 }[todo.priority]
  const deadline = todo.deadlineAt?.getTime()
  const urgency = deadline ? Math.max(0, 20 - Math.floor((deadline - Date.now()) / 86_400_000)) : 0
  return base + urgency + (todo.planningStatus === "missed" ? 15 : 0)
}

export const createPlanProposal = ({
  todos,
  schedule,
  startDate = new Date(),
  days = 7,
  now = new Date(),
}: {
  todos: Todo[]
  schedule: ScheduleData
  startDate?: Date
  days?: number
  now?: Date
}): { changes: PlanChange[]; unscheduledTodoIds: string[] } => {
  const candidates = todos
    .filter((todo) => {
      const start = getTodoScheduledStart(todo)
      const conflicts = start
        ? !canPlaceTodo(todo, start, minuteOfDay(start), schedule, todos)
        : false
      return (
        !todo.completed &&
        !todo.locked &&
        todo.scheduleType !== "fixed" &&
        (todo.planningStatus === "inbox" ||
          todo.planningStatus === "missed" ||
          Boolean(start && start < now) ||
          conflicts)
      )
    })
    .sort((a, b) => priorityScore(b) - priorityScore(a))

  const simulated = [...todos]
  const changes: PlanChange[] = []
  const unscheduledTodoIds: string[] = []
  const plannedMinutes = new Map<string, number>()

  todos.forEach((todo) => {
    const start = getTodoScheduledStart(todo)
    if (!todo.completed && start && start >= now && !candidates.some((item) => item.id === todo.id)) {
      const key = toLocalDateKey(start)
      plannedMinutes.set(
        key,
        (plannedMinutes.get(key) ?? 0) +
          (todo.remainingMinutes ?? todo.durationMinutes ?? 30) +
          schedule.preferences.bufferMinutes
      )
    }
  })

  for (const todo of candidates) {
    const duration = todo.remainingMinutes ?? todo.durationMinutes ?? 30
    let placed = false
    for (let offset = 0; offset < days && !placed; offset += 1) {
      const date = addLocalDays(startDate, offset)
      if (todo.deadlineAt && date > todo.deadlineAt) break
      const key = toLocalDateKey(date)
      const planCapacityMinutes = subtractIntervals(
        getAvailabilityForDate(date, schedule),
        getCommitmentsForDate(date, schedule)
      ).reduce(
        (sum, slot) => sum + slot.endMinute - slot.startMinute,
        0
      )
      const cap = planCapacityMinutes * INTENSITY_RATIOS[schedule.preferences.intensity]
      if ((plannedMinutes.get(key) ?? 0) + duration > cap) continue

      const earliestStartMinute = isSameLocalDay(date, now)
        ? Math.ceil(minuteOfDay(now) / 15) * 15
        : 0
      const slots = getFreeSlots(date, schedule, simulated, todo.id).map((slot) => ({
        ...slot,
        startMinute: Math.max(slot.startMinute, earliestStartMinute),
      }))
      const slot = slots.find((item) => item.endMinute - item.startMinute >= duration)
      if (!slot) continue
      const start = dateAtMinute(date, slot.startMinute)
      const index = simulated.findIndex((item) => item.id === todo.id)
      simulated[index] = {
        ...simulated[index],
        scheduledStartAt: start,
        dueDate: start,
        planningStatus: "planned",
        remainingMinutes: duration + schedule.preferences.bufferMinutes,
      }
      changes.push({
        todoId: todo.id,
        from: getTodoScheduledStart(todo),
        to: start,
        reason:
          todo.planningStatus === "missed" || Boolean(getTodoScheduledStart(todo)?.getTime() && getTodoScheduledStart(todo)! < now)
            ? "Tamamlanmayan görev için yeni boşluk"
            : getTodoScheduledStart(todo)
              ? "Program değişikliği nedeniyle çakışmasız boşluğa taşındı"
              : "Uygun boş zamana yerleştirildi",
      })
      plannedMinutes.set(key, (plannedMinutes.get(key) ?? 0) + duration + schedule.preferences.bufferMinutes)
      placed = true
    }
    if (!placed) unscheduledTodoIds.push(todo.id)
  }

  return { changes, unscheduledTodoIds }
}

export const getDayCapacity = (date: Date, schedule: ScheduleData, todos: Todo[]) => {
  const available = getAvailabilityForDate(date, schedule).reduce(
    (sum, item) => sum + item.endMinute - item.startMinute,
    0
  )
  const blocked = getCommitmentsForDate(date, schedule).reduce(
    (sum, item) => sum + item.endMinute - item.startMinute,
    0
  )
  const planned = todos
    .filter((todo) => {
      const start = getTodoScheduledStart(todo)
      return !todo.completed && start && isSameLocalDay(start, date)
    })
    .reduce((sum, todo) => sum + (todo.remainingMinutes ?? todo.durationMinutes ?? 30), 0)
  return {
    availableMinutes: Math.max(0, available - blocked),
    plannedMinutes: planned,
    targetMinutes: Math.max(
      0,
      Math.floor((available - blocked) * INTENSITY_RATIOS[schedule.preferences.intensity])
    ),
  }
}
