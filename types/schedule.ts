export const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6] as const

export type PlanningIntensity = "relaxed" | "balanced" | "intense"
export type CheckInTime = "off" | "morning" | "evening"
export type CommitmentRecurrence = "none" | "daily" | "weekly"

export interface AvailabilityWindow {
  id: string
  weekday: number
  startMinute: number
  endMinute: number
}

export interface Commitment {
  id: string
  title: string
  startMinute: number
  endMinute: number
  recurrence: CommitmentRecurrence
  weekdays: number[]
  /** YYYY-MM-DD for a one-off commitment. */
  dateKey?: string
  createdAt: Date
}

export interface SchedulePreferences {
  setupCompleted: boolean
  intensity: PlanningIntensity
  bufferMinutes: number
  morningCheckIn: boolean
  eveningCheckIn: boolean
}

export interface ScheduleData {
  availability: AvailabilityWindow[]
  commitments: Commitment[]
  preferences: SchedulePreferences
}

export interface TimeInterval {
  startMinute: number
  endMinute: number
}

export interface PlanChange {
  todoId: string
  from?: Date
  to: Date
  reason: string
}

export const INTENSITY_RATIOS: Record<PlanningIntensity, number> = {
  relaxed: 0.6,
  balanced: 0.75,
  intense: 0.9,
}
