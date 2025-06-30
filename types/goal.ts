export interface Goal {
  id: string
  title: string
  description?: string
  motivation: string
  dueDate?: Date
  completed: boolean
  createdAt: Date
  parentGoalId?: string // for subgoals
  progress: number // 0-100
  reminderEnabled: boolean
  reminderTime?: string // HH:MM format
  color?: string
  category: string
  milestones?: Milestone[]
  totalTodos?: number
  completedTodos?: number
  restDays?: number[] // Days of week to rest (0=Sunday, 1=Monday, etc.)
}

export interface Milestone {
  percentage: number
  title: string
  description: string
  icon: string
  achieved?: boolean
  achievedAt?: Date
}

export interface Achievement {
  id: string
  goalId: string
  milestonePercentage: number
  title: string
  description: string
  icon: string
  achievedAt: Date
}

export interface GoalSummary {
  total: number
  completed: number
  inProgress: number
  overdue: number
}

export interface GoalProgress {
  goalId: string
  totalTodos: number
  completedTodos: number
  percentage: number
}

export interface ParsedGoalTodo {
  title: string
  description?: string
  priority: "high" | "medium" | "low"
  category: string
}
