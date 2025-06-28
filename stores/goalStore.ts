import type { Goal, GoalProgress, GoalSummary } from "@/types/goal"
import AsyncStorage from "@react-native-async-storage/async-storage"
import { create } from "zustand"
import { subscribeWithSelector } from "zustand/middleware"

const GOALS_KEY = "goals"

interface GoalStore {
  goals: Goal[]
  loading: boolean
  initialized: boolean

  // Actions
  initializeGoals: () => Promise<void>
  addGoal: (goal: Goal) => Promise<void>
  updateGoal: (id: string, updates: Partial<Goal>) => Promise<void>
  deleteGoal: (id: string) => Promise<void>
  toggleGoal: (id: string) => Promise<void>
  updateGoalProgress: (goalId: string, progress: number) => Promise<void>

  // Selectors
  getGoalById: (id: string) => Goal | undefined
  getMainGoals: () => Goal[] // goals without parent
  getSubGoals: (parentId: string) => Goal[]
  getActiveGoals: () => Goal[]
  getCompletedGoals: () => Goal[]
  getOverdueGoals: () => Goal[]
  getGoalSummary: () => GoalSummary
  getGoalProgress: (goalId: string) => GoalProgress
}

const saveGoals = async (goals: Goal[]): Promise<void> => {
  try {
    await AsyncStorage.setItem(GOALS_KEY, JSON.stringify(goals))
  } catch (error) {
    console.error("Error saving goals:", error)
  }
}

const loadGoals = async (): Promise<Goal[]> => {
  try {
    const goalsJson = await AsyncStorage.getItem(GOALS_KEY)
    if (goalsJson) {
      const goals = JSON.parse(goalsJson)
      return goals.map((goal: any) => ({
        ...goal,
        createdAt: new Date(goal.createdAt),
        dueDate: goal.dueDate ? new Date(goal.dueDate) : undefined,
      }))
    }
    return []
  } catch (error) {
    console.error("Error loading goals:", error)
    return []
  }
}

export const useGoalStore = create<GoalStore>()(
  subscribeWithSelector((set, get) => ({
    goals: [],
    loading: false,
    initialized: false,

    initializeGoals: async () => {
      if (get().initialized) return

      set({ loading: true })
      try {
        const goals = await loadGoals()
        set({ goals, initialized: true })
      } catch (error) {
        console.error("Error initializing goals:", error)
      } finally {
        set({ loading: false })
      }
    },

    addGoal: async (goal: Goal) => {
      const { goals } = get()
      const newGoals = [...goals, goal]

      set({ goals: newGoals })
      await saveGoals(newGoals)
    },

    updateGoal: async (id: string, updates: Partial<Goal>) => {
      const { goals } = get()
      const updatedGoals = goals.map((goal) => (goal.id === id ? { ...goal, ...updates } : goal))

      set({ goals: updatedGoals })
      await saveGoals(updatedGoals)
    },

    deleteGoal: async (id: string) => {
      const { goals } = get()
      // Also delete subgoals
      const filteredGoals = goals.filter((goal) => goal.id !== id && goal.parentGoalId !== id)

      set({ goals: filteredGoals })
      await saveGoals(filteredGoals)
    },

    toggleGoal: async (id: string) => {
      const { goals } = get()
      const updatedGoals = goals.map((goal) =>
        goal.id === id ? { ...goal, completed: !goal.completed, progress: goal.completed ? 0 : 100 } : goal,
      )

      set({ goals: updatedGoals })
      await saveGoals(updatedGoals)
    },

    updateGoalProgress: async (goalId: string, progress: number) => {
      const { goals } = get()
      const updatedGoals = goals.map((goal) =>
        goal.id === goalId ? { ...goal, progress: Math.min(100, Math.max(0, progress)) } : goal,
      )

      set({ goals: updatedGoals })
      await saveGoals(updatedGoals)
    },

    getGoalById: (id: string) => {
      return get().goals.find((goal) => goal.id === id)
    },

    getMainGoals: () => {
      return get().goals.filter((goal) => !goal.parentGoalId)
    },

    getSubGoals: (parentId: string) => {
      return get().goals.filter((goal) => goal.parentGoalId === parentId)
    },

    getActiveGoals: () => {
      return get().goals.filter((goal) => !goal.completed)
    },

    getCompletedGoals: () => {
      return get().goals.filter((goal) => goal.completed)
    },

    getOverdueGoals: () => {
      const now = new Date()
      return get().goals.filter((goal) => !goal.completed && goal.dueDate && goal.dueDate < now)
    },

    getGoalSummary: () => {
      const goals = get().goals
      const total = goals.length
      const completed = goals.filter((goal) => goal.completed).length
      const inProgress = goals.filter((goal) => !goal.completed && goal.progress > 0).length
      const overdue = get().getOverdueGoals().length

      return { total, completed, inProgress, overdue }
    },

    getGoalProgress: (goalId: string) => {
      // This will be calculated based on linked todos
      // For now, return the stored progress
      const goal = get().getGoalById(goalId)
      return {
        goalId,
        totalTodos: 0,
        completedTodos: 0,
        percentage: goal?.progress || 0,
      }
    },
  })),
)
