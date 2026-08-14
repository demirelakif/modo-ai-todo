import type { Commitment } from "@/types/schedule"
import { addLocalDays, toLocalDateKey } from "@/utils/dateUtils"

const DAY_NAMES: Record<string, number> = {
  pazar: 0,
  pazartesi: 1,
  salı: 2,
  sali: 2,
  çarşamba: 3,
  carsamba: 3,
  perşembe: 4,
  persembe: 4,
  cuma: 5,
  cumartesi: 6,
}

const getWeekdays = (text: string): number[] => {
  const lower = text.toLocaleLowerCase("tr-TR")
  if (/hafta içi/.test(lower)) return [1, 2, 3, 4, 5]
  if (/hafta sonu/.test(lower)) return [0, 6]
  if (/her gün/.test(lower)) return [0, 1, 2, 3, 4, 5, 6]
  return Object.entries(DAY_NAMES)
    .filter(([name]) =>
      new RegExp(`(^|[^a-zçğıöşü])${name}([^a-zçğıöşü]|$)`, "iu").test(lower)
    )
    .map(([, value]) => value)
}

const parseClock = (hour: string, minute?: string) =>
  Math.min(23, Number(hour)) * 60 + Number(minute ?? 0)

export const parseRoutineTextLocally = (
  input: string,
  now = new Date()
): { commitments: Commitment[]; unavailableWeekdays: number[] } => {
  const commitments: Commitment[] = []
  const unavailableWeekdays = new Set<number>()
  const parts = input
    .split(/[\n.;]+/)
    .map((item) => item.trim())
    .filter(Boolean)

  parts.forEach((part, index) => {
    const lower = part.toLocaleLowerCase("tr-TR")
    const weekdays = getWeekdays(lower)
    if (/plan yapmak istemiyorum|müsait değilim|boş değilim/.test(lower) && !/\d/.test(lower)) {
      weekdays.forEach((day) => unavailableWeekdays.add(day))
      return
    }

    const range = /(?:saat\s*)?(\d{1,2})(?:[:.](\d{2}))?\s*(?:-|–|ile|den|dan)\s*(\d{1,2})(?:[:.](\d{2}))?/.exec(lower)
    const single = /(?:saat\s*)?(\d{1,2})(?:[:.](\d{2}))?/.exec(lower)
    if (!range && !single) return

    const startMinute = range
      ? parseClock(range[1], range[2])
      : parseClock(single![1], single![2])
    const endMinute = range
      ? parseClock(range[3], range[4])
      : Math.min(24 * 60, startMinute + 60)
    if (endMinute <= startMinute) return

    const isToday = /bugün/.test(lower)
    const isTomorrow = /yarın/.test(lower)
    const isOneOff = isToday || isTomorrow
    const date = isTomorrow ? addLocalDays(now, 1) : now
    const title = part
      .replace(/(?:saat\s*)?\d{1,2}(?:[:.]\d{2})?\s*(?:-|–|ile|den|dan)?\s*\d{0,2}(?:[:.]\d{2})?/gi, "")
      .replace(/hafta içi|hafta sonu|her gün|bugün|yarın/gi, "")
      .replace(/\s+/g, " ")
      .trim()

    commitments.push({
      id: `${Date.now()}-${index}-${Math.random().toString(36).slice(2)}`,
      title: title || "Meşgul",
      startMinute,
      endMinute,
      recurrence: isOneOff ? "none" : weekdays.length === 7 ? "daily" : "weekly",
      weekdays: weekdays.length > 0 ? weekdays : [date.getDay()],
      dateKey: isOneOff ? toLocalDateKey(date) : undefined,
      createdAt: new Date(),
    })
  })

  return { commitments, unavailableWeekdays: [...unavailableWeekdays] }
}
