import posthog from "@/lib/posthog";
import {
  cancelTodoNotification,
  scheduleTodoNotification,
} from "@/services/notificationService";
import { loadTodos, saveTodos } from "@/services/storageService";
import type { PlanChange } from "@/types/schedule";
import type { Todo, TodoCategory, TodoRecurrence } from "@/types/todo";
import { addLocalDays, getNextOccurrence, isSameLocalDay } from "@/utils/dateUtils";
import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";
import { useGoalStore } from "./goalStore";

interface TodoStore {
  todos: Todo[];
  loading: boolean;
  initialized: boolean;
  lastDeletedTodo: Todo | null;

  // Actions
  initializeTodos: () => Promise<void>;
  addTodo: (todo: Todo) => Promise<void>;
  addTodos: (todos: Todo[]) => Promise<void>;
  updateTodo: (id: string, updates: Partial<Todo>) => Promise<void>;
  deleteTodo: (id: string) => Promise<void>;
  deleteTodosByGoal: (goalId: string) => Promise<void>;
  toggleTodo: (id: string) => Promise<void>;
  toggleSubtask: (todoId: string, subtaskId: string) => Promise<void>;
  snoozeTodo: (id: string, until: Date) => Promise<void>;
  restoreDeletedTodo: () => Promise<void>;
  clearDeletedTodo: () => void;
  rescheduleOverdueTodos: (targetDate?: Date) => Promise<number>;
  applyPlanChanges: (changes: PlanChange[]) => Promise<void>;
  markTodoMissed: (id: string, remainingMinutes?: number) => Promise<void>;
  replaceTodos: (todos: Todo[]) => Promise<void>;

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

  category: TodoCategory;
  setCategory: (category: TodoCategory) => void;
  durationMinutes: number;
  setDurationMinutes: (minutes: number) => void;
  recurrence: TodoRecurrence;
  setRecurrence: (recurrence: TodoRecurrence) => void;
  reminderEnabled: boolean;
  setReminderEnabled: (enabled: boolean) => void;
  subtasksText: string;
  setSubtasksText: (value: string) => void;
}

export const useTodoStore = create<TodoStore>()(
  subscribeWithSelector((set, get) => ({
    todos: [],
    loading: false,
    initialized: false,
    lastDeletedTodo: null,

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
          priority: todo.priority,
          category: todo.category,
          goal_id: todo.goalId ?? "",
        });
      }
    },

    updateTodo: async (id: string, updates: Partial<Todo>) => {
      const { todos } = get();
      const oldTodo = todos.find((t) => t.id === id);
      const updatedTodos = todos.map((todo) =>
        todo.id === id ? { ...todo, ...updates } : todo
      );

      // Keep drag/edit interactions visually immediate. Notification work can
      // finish after the in-memory state has already moved to its new position.
      set({ todos: updatedTodos });
      await saveTodos(updatedTodos);

      if (oldTodo) {
        await cancelTodoNotification(oldTodo.id);
      }

      // Update goal progress if todo is linked to a goal
      const updatedTodo = updatedTodos.find((t) => t.id === id);

      if (updatedTodo) {
        posthog.capture("todo_updated", {
          todo_id: updatedTodo.id,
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

      set({ todos: filteredTodos, lastDeletedTodo: todoToDelete ?? null });
      await saveTodos(filteredTodos);

      if (todoToDelete) {
        posthog.capture("todo_deleted", {
          todo_id: todoToDelete.id,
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

    deleteTodosByGoal: async (goalId: string) => {
      const linked = get().todos.filter((todo) => todo.goalId === goalId);
      const remaining = get().todos.filter((todo) => todo.goalId !== goalId);
      await Promise.all(linked.map((todo) => cancelTodoNotification(todo.id)));
      set({ todos: remaining });
      await saveTodos(remaining);
    },

    toggleTodo: async (id: string) => {
      const { todos } = get();
      const source = todos.find((todo) => todo.id === id);
      if (!source) return;

      const isCompleting = !source.completed;
      let updatedTodos = todos.map((todo) =>
        todo.id === id
          ? {
              ...todo,
              completed: isCompleting,
              completedAt: isCompleting ? new Date() : undefined,
              planningStatus: isCompleting ? ("completed" as const) : ("planned" as const),
            }
          : todo
      );

      const recurrenceRoot = source.recurrenceParentId
        ? todos.find((todo) => todo.id === source.recurrenceParentId)
        : source;
      const nextDate =
        isCompleting && source.dueDate && !recurrenceRoot?.recurrencePaused
          ? getNextOccurrence(source.dueDate, source.recurrence)
          : undefined;
      if (nextDate) {
        const recurrenceRootId = source.recurrenceParentId ?? source.id;
        const alreadyCreated = updatedTodos.some(
          (todo) =>
            todo.recurrenceParentId === recurrenceRootId &&
            todo.dueDate &&
            isSameLocalDay(todo.dueDate, nextDate)
        );
        if (!alreadyCreated) {
          updatedTodos.push({
            ...source,
            id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
            completed: false,
            completedAt: undefined,
            planningStatus: "planned",
            createdAt: new Date(),
            dueDate: nextDate,
            scheduledStartAt: nextDate,
            recurrenceParentId: recurrenceRootId,
            subtasks: source.subtasks.map((subtask) => ({
              ...subtask,
              id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
              completed: false,
            })),
          });
        } else {
          const seriesDates = updatedTodos
            .filter((todo) => todo.id === recurrenceRootId || todo.recurrenceParentId === recurrenceRootId)
            .map((todo) => todo.dueDate)
            .filter((date): date is Date => Boolean(date))
            .sort((a, b) => b.getTime() - a.getTime());
          const lastDate = seriesDates[0];
          const appendedDate = lastDate ? getNextOccurrence(lastDate, source.recurrence) : undefined;
          if (appendedDate) {
            updatedTodos.push({
              ...source,
              id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
              completed: false,
              completedAt: undefined,
              planningStatus: "planned",
              createdAt: new Date(),
              dueDate: appendedDate,
              scheduledStartAt: appendedDate,
              recurrenceParentId: recurrenceRootId,
              subtasks: source.subtasks.map((subtask) => ({ ...subtask, id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, completed: false })),
            });
          }
        }
      }

      set({ todos: updatedTodos });
      await saveTodos(updatedTodos);
      await cancelTodoNotification(source.id);
      const generated = updatedTodos.find(
        (todo) => !todos.some((existing) => existing.id === todo.id)
      );
      if (generated) await scheduleTodoNotification(generated);

      // Update goal progress if todo is linked to a goal
      const toggledTodo = updatedTodos.find((t) => t.id === id);

      if (toggledTodo) {
        posthog.capture("todo_toggled", {
          todo_id: toggledTodo.id,
          completed: toggledTodo.completed,
          goal_id: toggledTodo.goalId ?? "",
        });
      }
      if (toggledTodo?.goalId) {
        updateGoalProgressFromTodos(toggledTodo.goalId, updatedTodos);
      }
    },

    toggleSubtask: async (todoId, subtaskId) => {
      const todos = get().todos.map((todo) =>
        todo.id === todoId
          ? {
              ...todo,
              subtasks: todo.subtasks.map((subtask) =>
                subtask.id === subtaskId
                  ? { ...subtask, completed: !subtask.completed }
                  : subtask
              ),
            }
          : todo
      );
      set({ todos });
      await saveTodos(todos);
    },

    snoozeTodo: async (id, until) => {
      await get().updateTodo(id, { dueDate: until, scheduledStartAt: until });
    },

    restoreDeletedTodo: async () => {
      const todo = get().lastDeletedTodo;
      if (!todo) return;
      set({ lastDeletedTodo: null });
      await get().addTodo(todo);
    },

    clearDeletedTodo: () => set({ lastDeletedTodo: null }),

    rescheduleOverdueTodos: async (targetDate = addLocalDays(new Date(), 1)) => {
      const today = new Date();
      let moved = 0;
      const todos = get().todos.map((todo) => {
        if (!todo.completed && todo.dueDate && todo.dueDate < today) {
          moved += 1;
          const next = new Date(targetDate);
          next.setHours(todo.dueDate.getHours(), todo.dueDate.getMinutes(), 0, 0);
          return {
            ...todo,
            dueDate: next,
            scheduledStartAt: next,
            planningStatus: "planned" as const,
          };
        }
        return todo;
      });
      if (moved === 0) return 0;
      set({ todos });
      await saveTodos(todos);
      await Promise.all(
        todos.filter((todo) => !todo.completed).map(scheduleTodoNotification)
      );
      return moved;
    },

    applyPlanChanges: async (changes) => {
      const byId = new Map(changes.map((change) => [change.todoId, change]));
      const todos = get().todos.map((todo) => {
        const change = byId.get(todo.id);
        return change
          ? {
              ...todo,
              dueDate: change.to,
              scheduledStartAt: change.to,
              planningStatus: "planned" as const,
            }
          : todo;
      });
      set({ todos });
      await saveTodos(todos);
      await Promise.all(
        changes.map(async ({ todoId }) => {
          await cancelTodoNotification(todoId);
          const todo = todos.find((item) => item.id === todoId);
          if (todo) await scheduleTodoNotification(todo);
        })
      );
    },

    markTodoMissed: async (id, remainingMinutes) => {
      await get().updateTodo(id, {
        planningStatus: "missed",
        remainingMinutes,
        scheduledStartAt: undefined,
        dueDate: undefined,
      });
    },

    replaceTodos: async (todos) => {
      set({ todos, initialized: true, lastDeletedTodo: null });
      await saveTodos(todos);
    },

    getTodosByDate: (date: Date) => {
      const { todos } = get();
      return todos.filter((todo) => {
        const todoDate = todo.scheduledStartAt || todo.dueDate || todo.createdAt;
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
    category: "personal",
    durationMinutes: 30,
    recurrence: "none",
    reminderEnabled: false,
    subtasksText: "",

    // Form state setter'ları
    setInputText: (text) => set({ inputText: text }),
    setTitle: (title) => set({ title }),
    setDescription: (description) => set({ description }),
    setPriority: (priority) => set({ priority }),
    setCategory: (category) => set({ category }),
    setDurationMinutes: (durationMinutes) => set({ durationMinutes }),
    setRecurrence: (recurrence) => set({ recurrence }),
    setReminderEnabled: (reminderEnabled) => set({ reminderEnabled }),
    setSubtasksText: (subtasksText) => set({ subtasksText }),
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
