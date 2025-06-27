import { loadTodos, saveTodos } from "@/services/storageService"
import type { Todo } from "@/types/todo"
import { create } from "zustand"
import { subscribeWithSelector } from "zustand/middleware"

interface TodoStore {
  todos: Todo[]
  loading: boolean
  initialized: boolean

  // Actions
  initializeTodos: () => Promise<void>
  addTodo: (todo: Todo) => Promise<void>
  addTodos: (todos: Todo[]) => Promise<void>
  updateTodo: (id: string, updates: Partial<Todo>) => Promise<void>
  deleteTodo: (id: string) => Promise<void>
  toggleTodo: (id: string) => Promise<void>

  // Selectors
  getTodosByDate: (date: Date) => Todo[]
  getTodayTodos: () => Todo[]
  getCompletedTodos: () => Todo[]
  getPendingTodos: () => Todo[]
  getHighPriorityTodos: () => Todo[]
  getTodoSummary: () => {
    total: number
    completed: number
    pending: number
    highPriority: number
  }
}

export const useTodoStore = create<TodoStore>()(
  subscribeWithSelector((set, get) => ({
    todos: [],
    loading: false,
    initialized: false,

    initializeTodos: async () => {
      if (get().initialized) return

      set({ loading: true })
      try {
        const todos = await loadTodos()
        set({ todos, initialized: true })
      } catch (error) {
        console.error("Error initializing todos:", error)
      } finally {
        set({ loading: false })
      }
    },

    addTodo: async (todo: Todo) => {
      const { todos } = get()
      const newTodos = [...todos, todo].sort((a, b) => {
        const priorityOrder = { high: 3, medium: 2, low: 1 }
        return priorityOrder[b.priority] - priorityOrder[a.priority]
      })

      set({ todos: newTodos })
      await saveTodos(newTodos)
    },

    addTodos: async (newTodos: Todo[]) => {
      const { todos } = get()
      const allTodos = [...todos, ...newTodos].sort((a, b) => {
        const priorityOrder = { high: 3, medium: 2, low: 1 }
        return priorityOrder[b.priority] - priorityOrder[a.priority]
      })

      set({ todos: allTodos })
      await saveTodos(allTodos)
    },

    updateTodo: async (id: string, updates: Partial<Todo>) => {
      const { todos } = get()
      const updatedTodos = todos.map((todo) => (todo.id === id ? { ...todo, ...updates } : todo))

      set({ todos: updatedTodos })
      await saveTodos(updatedTodos)
    },

    deleteTodo: async (id: string) => {
      const { todos } = get()
      const filteredTodos = todos.filter((todo) => todo.id !== id)

      set({ todos: filteredTodos })
      await saveTodos(filteredTodos)
    },

    toggleTodo: async (id: string) => {
      const { todos } = get()
      const updatedTodos = todos.map((todo) => (todo.id === id ? { ...todo, completed: !todo.completed } : todo))

      set({ todos: updatedTodos })
      await saveTodos(updatedTodos)
    },

    getTodosByDate: (date: Date) => {
      const { todos } = get()
      return todos.filter((todo) => {
        const todoDate = todo.dueDate || todo.createdAt
        return todoDate.toDateString() === date.toDateString()
      })
    },

    getTodayTodos: () => {
      const today = new Date()
      return get().getTodosByDate(today)
    },

    getCompletedTodos: () => {
      return get().todos.filter((todo) => todo.completed)
    },

    getPendingTodos: () => {
      return get().todos.filter((todo) => !todo.completed)
    },

    getHighPriorityTodos: () => {
      return get().todos.filter((todo) => todo.priority === "high" && !todo.completed)
    },

    getTodoSummary: () => {
      const todayTodos = get().getTodayTodos()
      const total = todayTodos.length
      const completed = todayTodos.filter((todo) => todo.completed).length
      const pending = total - completed
      const highPriority = todayTodos.filter((todo) => todo.priority === "high" && !todo.completed).length

      return { total, completed, pending, highPriority }
    },
  })),
)
