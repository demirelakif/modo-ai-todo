import { loadSchedule, saveSchedule } from "@/services/storageService"
import type {
  AvailabilityWindow,
  Commitment,
  PlanningIntensity,
  ScheduleData,
} from "@/types/schedule"
import { create } from "zustand"

const defaultAvailability = (): AvailabilityWindow[] =>
  Array.from({ length: 7 }, (_, weekday) => ({
    id: `default-${weekday}`,
    weekday,
    startMinute: 8 * 60,
    endMinute: 22 * 60,
  }))

export const DEFAULT_SCHEDULE: ScheduleData = {
  availability: defaultAvailability(),
  commitments: [],
  preferences: {
    setupCompleted: false,
    intensity: "balanced",
    bufferMinutes: 10,
    morningCheckIn: false,
    eveningCheckIn: true,
  },
}

interface ScheduleStore extends ScheduleData {
  initialized: boolean
  initializeSchedule: () => Promise<void>
  setAvailability: (availability: AvailabilityWindow[]) => Promise<void>
  addCommitment: (commitment: Commitment) => Promise<void>
  addCommitments: (commitments: Commitment[]) => Promise<void>
  deleteCommitment: (id: string) => Promise<void>
  setIntensity: (intensity: PlanningIntensity) => Promise<void>
  setCheckIns: (morning: boolean, evening: boolean) => Promise<void>
  completeSetup: () => Promise<void>
  replaceSchedule: (data: ScheduleData) => Promise<void>
  resetSchedule: () => Promise<void>
}

export const useScheduleStore = create<ScheduleStore>((set, get) => {
  const persist = async (updates: Partial<ScheduleData>) => {
    const next = {
      availability: updates.availability ?? get().availability,
      commitments: updates.commitments ?? get().commitments,
      preferences: updates.preferences ?? get().preferences,
    }
    set(next)
    await saveSchedule(next)
  }

  return {
    ...DEFAULT_SCHEDULE,
    initialized: false,
    initializeSchedule: async () => {
      if (get().initialized) return
      const saved = await loadSchedule()
      set({ ...(saved ?? DEFAULT_SCHEDULE), initialized: true })
    },
    setAvailability: async (availability) => persist({ availability }),
    addCommitment: async (commitment) =>
      persist({ commitments: [...get().commitments, commitment] }),
    addCommitments: async (commitments) =>
      persist({ commitments: [...get().commitments, ...commitments] }),
    deleteCommitment: async (id) =>
      persist({ commitments: get().commitments.filter((item) => item.id !== id) }),
    setIntensity: async (intensity) =>
      persist({ preferences: { ...get().preferences, intensity } }),
    setCheckIns: async (morningCheckIn, eveningCheckIn) =>
      persist({ preferences: { ...get().preferences, morningCheckIn, eveningCheckIn } }),
    completeSetup: async () =>
      persist({ preferences: { ...get().preferences, setupCompleted: true } }),
    replaceSchedule: async (data) => {
      set({ ...data, initialized: true })
      await saveSchedule(data)
    },
    resetSchedule: async () => persist(DEFAULT_SCHEDULE),
  }
})
