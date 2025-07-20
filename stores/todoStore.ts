import posthog from "@/lib/posthog";
import {
  cancelTodoNotification,
  scheduleTodoNotification,
} from "@/services/notificationService";
import { loadTodos, saveTodos } from "@/services/storageService";
import type { Todo } from "@/types/todo";
import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";
import { useGoalStore } from "./goalStore";

interface TodoStore {
  todos: Todo[];
  loading: boolean;
  initialized: boolean;

  // Actions
  initializeTodos: () => Promise<void>;
  addTodo: (todo: Todo) => Promise<void>;
  addTodos: (todos: Todo[]) => Promise<void>;
  updateTodo: (id: string, updates: Partial<Todo>) => Promise<void>;
  deleteTodo: (id: string) => Promise<void>;
  toggleTodo: (id: string) => Promise<void>;

  // Selectors
  getTodosByDate: (date: Date) => Todo[];
  getTodayTodos: () => Todo[];
  getCompletedTodos: () => Todo[];
  getPendingTodos: () => Todo[];
  getHighPriorityTodos: () => Todo[];
  getTodoSummary: () => {
    total: number;
    completed: number;
    pending: number;
    highPriority: number;
  };
  getTodosByGoal: (goalId: string) => Todo[];

  // Form states
  inputText: string;
  setInputText: (text: string) => void;

  title: string;
  setTitle: (title: string) => void;

  description: string;
  setDescription: (desc: string) => void;

  priority: "medium" | "high" | "low";
  setPriority: (priority: "medium" | "high" | "low") => void;

  category: string;
  setCategory: (category: string) => void;
}

export const useTodoStore = create<TodoStore>()(
  subscribeWithSelector((set, get) => ({
    todos: [],
    loading: false,
    initialized: false,

    initializeTodos: async () => {
      if (get().initialized) return;

      set({ loading: true });
      try {
        const todos = await loadTodos();
        set({ todos, initialized: true });
      } catch (error) {
        console.error("Error initializing todos:", error);
      } finally {
        set({ loading: false });
      }
    },

    addTodo: async (todo: Todo) => {
      const { todos } = get();
      const newTodos = [...todos, todo].sort((a, b) => {
        const priorityOrder = { high: 3, medium: 2, low: 1 };
        return priorityOrder[b.priority] - priorityOrder[a.priority];
      });

      set({ todos: newTodos });
      await saveTodos(newTodos);
      await scheduleTodoNotification(todo);
      posthog.capture("todo_added", {
        todo_id: todo.id,
        title: todo.title,
        priority: todo.priority,
        category: todo.category,
        goal_id: todo.goalId ?? "",
      });
    },

    addTodos: async (newTodos: Todo[]) => {
      const { todos } = get();
      const allTodos = [...todos, ...newTodos].sort((a, b) => {
        const priorityOrder = { high: 3, medium: 2, low: 1 };
        return priorityOrder[b.priority] - priorityOrder[a.priority];
      });

      for (const todo of newTodos) {
        await scheduleTodoNotification(todo);
      }

      set({ todos: allTodos });
      await saveTodos(allTodos);
      for (const todo of newTodos) {
        posthog.capture("todo_added", {
          todo_id: todo.id,
          title: todo.title,
          priority: todo.priority,
          category: todo.category,
          goal_id: todo.goalId ?? "",
        });
      }
    },

    updateTodo: async (id: string, updates: Partial<Todo>) => {
      const { todos } = get();
      const oldTodo = todos.find((t) => t.id === id);
      if (oldTodo) {
        await cancelTodoNotification(oldTodo.id); // Eski bildirimi iptal et
      }
      const updatedTodos = todos.map((todo) =>
        todo.id === id ? { ...todo, ...updates } : todo
      );

      set({ todos: updatedTodos });
      await saveTodos(updatedTodos);

      // Update goal progress if todo is linked to a goal
      const updatedTodo = updatedTodos.find((t) => t.id === id);

      if (updatedTodo) {
        posthog.capture("todo_updated", {
          todo_id: updatedTodo.id,
          title: updatedTodo.title,
          priority: updatedTodo.priority,
          category: updatedTodo.category,
          completed: updatedTodo.completed,
          goal_id: updatedTodo.goalId ?? "",
          updates: Object.keys(updates),
        });
      }

      if (updatedTodo) {
        await scheduleTodoNotification(updatedTodo);
      }
      if (updatedTodo?.goalId) {
        updateGoalProgressFromTodos(updatedTodo.goalId, updatedTodos);
      }
    },

    deleteTodo: async (id: string) => {
      const { todos } = get();
      const todoToDelete = todos.find((t) => t.id === id);
      const filteredTodos = todos.filter((todo) => todo.id !== id);

      set({ todos: filteredTodos });
      await saveTodos(filteredTodos);

      if (todoToDelete) {
        posthog.capture("todo_deleted", {
          todo_id: todoToDelete.id,
          title: todoToDelete.title,
          priority: todoToDelete.priority,
          category: todoToDelete.category,
          goal_id: todoToDelete.goalId ?? "",
        });
      }

      if (todoToDelete) {
        await cancelTodoNotification(todoToDelete.id);
      }
      // Update goal progress if todo was linked to a goal
      if (todoToDelete?.goalId) {
        updateGoalProgressFromTodos(todoToDelete.goalId, filteredTodos);
      }
    },

    toggleTodo: async (id: string) => {
      const { todos } = get();
      const updatedTodos = todos.map((todo) =>
        todo.id === id ? { ...todo, completed: !todo.completed } : todo
      );

      set({ todos: updatedTodos });
      await saveTodos(updatedTodos);

      // Update goal progress if todo is linked to a goal
      const toggledTodo = updatedTodos.find((t) => t.id === id);

      if (toggledTodo) {
        posthog.capture("todo_toggled", {
          todo_id: toggledTodo.id,
          title: toggledTodo.title,
          completed: toggledTodo.completed,
          goal_id: toggledTodo.goalId ?? "",
        });
      }
      if (toggledTodo?.goalId) {
        updateGoalProgressFromTodos(toggledTodo.goalId, updatedTodos);
      }
    },

    getTodosByDate: (date: Date) => {
      const { todos } = get();
      return todos.filter((todo) => {
        const todoDate = todo.dueDate || todo.createdAt;
        return todoDate.toDateString() === date.toDateString();
      });
    },

    getTodayTodos: () => {
      const today = new Date();
      return get().getTodosByDate(today);
    },

    getCompletedTodos: () => {
      return get().todos.filter((todo) => todo.completed);
    },

    getPendingTodos: () => {
      return get().todos.filter((todo) => !todo.completed);
    },

    getHighPriorityTodos: () => {
      return get().todos.filter(
        (todo) => todo.priority === "high" && !todo.completed
      );
    },

    getTodoSummary: () => {
      const todayTodos = get().getTodayTodos();
      const total = todayTodos.length;
      const completed = todayTodos.filter((todo) => todo.completed).length;
      const pending = total - completed;
      const highPriority = todayTodos.filter(
        (todo) => todo.priority === "high" && !todo.completed
      ).length;

      return { total, completed, pending, highPriority };
    },

    getTodosByGoal: (goalId: string) => {
      return get().todos.filter((todo) => todo.goalId === goalId);
    },

    inputText: "",
    title: "",
    description: "",
    priority: "medium",
    category: "",

    // Form state setter'ları
    setInputText: (text) => set({ inputText: text }),
    setTitle: (title) => set({ title }),
    setDescription: (description) => set({ description }),
    setPriority: (priority) => set({ priority }),
    setCategory: (category) => set({ category }),
  }))
);

// Helper function to update goal progress based on todos
const updateGoalProgressFromTodos = (goalId: string, todos: Todo[]) => {
  const goalTodos = todos.filter((todo) => todo.goalId === goalId);
  const completedTodos = goalTodos.filter((todo) => todo.completed).length;
  const totalTodos = goalTodos.length;

  // Update goal progress
  const goalStore = useGoalStore.getState();
  goalStore.updateGoalProgress(goalId, completedTodos, totalTodos);
};
