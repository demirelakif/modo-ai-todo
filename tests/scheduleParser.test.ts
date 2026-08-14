import assert from "node:assert/strict"
import test from "node:test"
import { parseRoutineTextLocally } from "../services/ai/scheduleParser"

test("parses Turkish weekly work and sport routines", () => {
  const result = parseRoutineTextLocally(
    "Hafta içi 9-18 çalışıyorum. Pazartesi ve çarşamba 19-20 spor yapıyorum.",
    new Date(2026, 7, 14)
  )
  assert.equal(result.commitments.length, 2)
  assert.deepEqual(result.commitments[0].weekdays, [1, 2, 3, 4, 5])
  assert.equal(result.commitments[0].startMinute, 540)
  assert.deepEqual(result.commitments[1].weekdays, [1, 3])
})

test("parses a one-off daily change", () => {
  const result = parseRoutineTextLocally("Bugün 15-18 arası dışarıdayım", new Date(2026, 7, 14))
  assert.equal(result.commitments[0].recurrence, "none")
  assert.equal(result.commitments[0].dateKey, "2026-08-14")
})

test("detects a weekday that should not be planned", () => {
  const result = parseRoutineTextLocally("Pazar plan yapmak istemiyorum")
  assert.deepEqual(result.unavailableWeekdays, [0])
})
