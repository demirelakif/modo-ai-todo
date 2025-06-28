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
