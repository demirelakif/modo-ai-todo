export interface Todo {
  id: string
  title: string
  description?: string
  priority: "high" | "medium" | "low"
  category: string
  completed: boolean
  createdAt: Date
  dueDate?: Date
}

export interface TodoSummary {
  total: number
  completed: number
  pending: number
  highPriority: number
}
