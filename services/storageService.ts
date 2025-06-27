import AsyncStorage from "@react-native-async-storage/async-storage"
import type { Todo } from "../types/todo"

const TODOS_KEY = "todos"

export const saveTodos = async (todos: Todo[]): Promise<void> => {
  try {
    await AsyncStorage.setItem(TODOS_KEY, JSON.stringify(todos))
  } catch (error) {
    console.error("Error saving todos:", error)
  }
}

export const loadTodos = async (): Promise<Todo[]> => {
  try {
    const todosJson = await AsyncStorage.getItem(TODOS_KEY)
    if (todosJson) {
      const todos = JSON.parse(todosJson)
      return todos.map((todo: any) => ({
        ...todo,
        createdAt: new Date(todo.createdAt),
        dueDate: todo.dueDate ? new Date(todo.dueDate) : undefined,
      }))
    }
    return []
  } catch (error) {
    console.error("Error loading todos:", error)
    return []
  }
}

export const clearTodos = async (): Promise<void> => {
  try {
    await AsyncStorage.removeItem(TODOS_KEY)
  } catch (error) {
    console.error("Error clearing todos:", error)
  }
}
