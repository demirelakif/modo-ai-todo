import assert from "node:assert/strict"
import test from "node:test"
import { getNextOccurrence, isSameLocalDay, parseLocalDate, toLocalDateKey } from "../utils/dateUtils"

test("local date key does not shift the calendar day", () => {
  const date = new Date(2026, 7, 14, 23, 30)
  assert.equal(toLocalDateKey(date), "2026-08-14")
})

test("parses a date-only value in local time", () => {
  const parsed = parseLocalDate("2026-08-14")
  if (!parsed) throw new Error("Date should be parsed")
  assert.equal(parsed.getHours(), 9)
  assert.ok(isSameLocalDay(parsed, new Date(2026, 7, 14)))
})

test("weekday recurrence skips weekends", () => {
  const friday = new Date(2026, 7, 14, 9, 0)
  const next = getNextOccurrence(friday, "weekdays")
  assert.equal(next?.getDay(), 1)
  assert.equal(toLocalDateKey(next!), "2026-08-17")
})
