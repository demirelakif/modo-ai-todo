"use client"

import AddTodoBottomSheet from "@/components/BottomSheets/AddTodoBottomSheet"
import EditTodoBottomSheet from "@/components/BottomSheets/EditTodoBottomSheet"
import FilterBottomSheet from "@/components/BottomSheets/FilterBottomSheet"
import CalendarStrip from "@/components/Calendar/CalendarStrip"
import Header from "@/components/Header/Header"
import SwipeableTodoItem from "@/components/Todo/SwipeableTodoItem"
import { BORDER_RADIUS, FONT_SIZES, SPACING } from "@/constants/AppConstants"
import { Colors } from "@/constants/Colors"
import { parseNaturalLanguageToTodos } from "@/services/geminiService"
import { loadTodos, saveTodos } from "@/services/storageService"
import type { Todo } from "@/types/todo"
import FontAwesome from "@expo/vector-icons/FontAwesome"
import type { BottomSheetModal } from "@gorhom/bottom-sheet"
import { useCallback, useEffect, useRef, useState } from "react"
import { Alert, FlatList, StyleSheet, Text, TouchableOpacity, View } from "react-native"

export default function TodoScreen() {
  const [todos, setTodos] = useState<Todo[]>([])
  const [inputText, setInputText] = useState("")
  const [manualTitle, setManualTitle] = useState("")
  const [manualDescription, setManualDescription] = useState("")
  const [manualPriority, setManualPriority] = useState<"high" | "medium" | "low">("medium")
  const [manualCategory, setManualCategory] = useState("personal")
  const [loading, setLoading] = useState(false)
  const [filterCategory, setFilterCategory] = useState<string>("all")
  const [filterPriority, setFilterPriority] = useState<string>("all")
  const [selectedDate, setSelectedDate] = useState(new Date())
  const [addMode, setAddMode] = useState<"ai" | "manual">("ai")
  const [editingTodo, setEditingTodo] = useState<Todo | null>(null)

  // Bottom Sheet refs
  const addBottomSheetRef = useRef<BottomSheetModal>(null)
  const filterBottomSheetRef = useRef<BottomSheetModal>(null)
  const editBottomSheetRef = useRef<BottomSheetModal>(null)

  useEffect(() => {
    loadTodosFromStorage()
  }, [])

  const loadTodosFromStorage = async () => {
    const loadedTodos = await loadTodos()
    setTodos(loadedTodos)
  }

  const saveTodosToStorage = async (newTodos: Todo[]) => {
    await saveTodos(newTodos)
    setTodos(newTodos)
  }

  const handleOpenAddSheet = useCallback(() => {
    addBottomSheetRef.current?.present()
  }, [])

  const handleCloseAddSheet = useCallback(() => {
    addBottomSheetRef.current?.dismiss()
  }, [])

  const handleOpenFilterSheet = useCallback(() => {
    filterBottomSheetRef.current?.present()
  }, [])

  const handleCloseFilterSheet = useCallback(() => {
    filterBottomSheetRef.current?.dismiss()
  }, [])

  const handleOpenEditSheet = useCallback((todo: Todo) => {
    setEditingTodo(todo)
    editBottomSheetRef.current?.present()
  }, [])

  const handleCloseEditSheet = useCallback(() => {
    editBottomSheetRef.current?.dismiss()
    setEditingTodo(null)
  }, [])

  const resetForm = () => {
    setInputText("")
    setManualTitle("")
    setManualDescription("")
    setManualPriority("medium")
    setManualCategory("personal")
  }

  const handleAddAITodos = async () => {
    if (!inputText.trim()) {
      Alert.alert("Uyarı", "Lütfen bir metin girin.")
      return
    }

    setLoading(true)
    try {
      const parsedTodos = await parseNaturalLanguageToTodos(inputText)

      if (parsedTodos.length === 0) {
        Alert.alert("Uyarı", "Todo oluşturulamadı. Lütfen daha açık bir metin yazın.")
        return
      }

      const newTodos = parsedTodos.map((parsed) => ({
        id: Date.now().toString() + Math.random().toString(),
        title: parsed.title,
        description: parsed.description,
        priority: parsed.priority,
        category: parsed.category,
        completed: false,
        createdAt: new Date(),
        dueDate: parsed.dueDate ? new Date(parsed.dueDate) : new Date(selectedDate), // Ensure we create a new Date object
      }))

      const sortedTodos = [...todos, ...newTodos].sort((a, b) => {
        const priorityOrder = { high: 3, medium: 2, low: 1 }
        return priorityOrder[b.priority] - priorityOrder[a.priority]
      })

      await saveTodosToStorage(sortedTodos)
      resetForm()
      handleCloseAddSheet()

      Alert.alert("Başarılı! 🎉", `${newTodos.length} todo eklendi ve önceliğe göre sıralandı.`)
    } catch (error) {
      console.error("Todo ekleme hatası:", error)
      Alert.alert("Hata", "Todo'lar eklenirken bir hata oluştu. İnternet bağlantınızı kontrol edin.")
    } finally {
      setLoading(false)
    }
  }

  const handleAddManualTodo = async () => {
    if (!manualTitle.trim()) {
      Alert.alert("Uyarı", "Lütfen todo başlığı girin.")
      return
    }

    const newTodo: Todo = {
      id: Date.now().toString() + Math.random().toString(),
      title: manualTitle,
      description: manualDescription || undefined,
      priority: manualPriority,
      category: manualCategory,
      completed: false,
      createdAt: new Date(),
      dueDate: new Date(selectedDate), // Ensure we create a new Date object
    }

    const sortedTodos = [...todos, newTodo].sort((a, b) => {
      const priorityOrder = { high: 3, medium: 2, low: 1 }
      return priorityOrder[b.priority] - priorityOrder[a.priority]
    })

    await saveTodosToStorage(sortedTodos)
    resetForm()
    handleCloseAddSheet()

    Alert.alert("Başarılı! ✅", "Todo başarıyla eklendi.")
  }

  const handleSubmit = () => {
    if (addMode === "ai") {
      handleAddAITodos()
    } else {
      handleAddManualTodo()
    }
  }

  const toggleTodo = async (id: string) => {
    const updatedTodos = todos.map((todo) => (todo.id === id ? { ...todo, completed: !todo.completed } : todo))
    await saveTodosToStorage(updatedTodos)
  }

  const deleteTodo = async (id: string) => {
    const updatedTodos = todos.filter((todo) => todo.id !== id)
    await saveTodosToStorage(updatedTodos)
  }

  const handleEditTodo = async (updatedTodo: Todo) => {
    const updatedTodos = todos.map((todo) => (todo.id === updatedTodo.id ? updatedTodo : todo))
    await saveTodosToStorage(updatedTodos)
    Alert.alert("Başarılı! ✅", "Todo başarıyla güncellendi.")
  }

  const getFilteredTodos = () => {
    return todos.filter((todo) => {
      const categoryMatch = filterCategory === "all" || todo.category === filterCategory
      const priorityMatch = filterPriority === "all" || todo.priority === filterPriority

      const todoDate = todo.dueDate || todo.createdAt
      const isSameDay = todoDate.toDateString() === selectedDate.toDateString()

      return categoryMatch && priorityMatch && isSameDay
    })
  }

  const renderTodoItem = ({ item }: { item: Todo }) => (
    <SwipeableTodoItem item={item} onToggle={toggleTodo} onDelete={deleteTodo} onEdit={handleOpenEditSheet} />
  )

  return (
    <View style={styles.container}>
      <Header title="Todo Listesi" />

      <CalendarStrip selectedDate={selectedDate} onDateSelect={setSelectedDate} />

      <View style={styles.actionBar}>
        <TouchableOpacity style={styles.addButton} onPress={handleOpenAddSheet} activeOpacity={0.8}>
          <FontAwesome name="plus" size={20} color={Colors.white} />
          <Text style={styles.addButtonText}>Yeni Todo</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.filterButton} onPress={handleOpenFilterSheet} activeOpacity={0.8}>
          <FontAwesome name="filter" size={18} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      <View style={styles.todosContainer}>
        <Text style={styles.sectionTitle}>
          {selectedDate.toLocaleDateString("tr-TR", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
        </Text>

        <FlatList
          data={getFilteredTodos()}
          renderItem={renderTodoItem}
          keyExtractor={(item) => item.id}
          style={styles.todoList}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <FontAwesome name="calendar-o" size={64} color={Colors.textTertiary} />
              <Text style={styles.emptyText}>Bu gün için todo bulunamadı</Text>
              <Text style={styles.emptySubText}>Yeni bir todo ekleyerek başlayın!</Text>
              <Text style={styles.swipeHint}>💡 Todo'ları kaydırarak düzenleyebilir veya silebilirsiniz</Text>
            </View>
          }
        />
      </View>

      {/* Add Todo Bottom Sheet */}
      <AddTodoBottomSheet
        ref={addBottomSheetRef}
        addMode={addMode}
        onModeChange={setAddMode}
        inputText={inputText}
        onInputTextChange={setInputText}
        title={manualTitle}
        onTitleChange={setManualTitle}
        description={manualDescription}
        onDescriptionChange={setManualDescription}
        priority={manualPriority}
        onPriorityChange={setManualPriority}
        category={manualCategory}
        onCategoryChange={setManualCategory}
        loading={loading}
        onSubmit={handleSubmit}
        onClose={handleCloseAddSheet}
      />

      {/* Filter Bottom Sheet */}
      <FilterBottomSheet
        ref={filterBottomSheetRef}
        filterCategory={filterCategory}
        onCategoryChange={setFilterCategory}
        filterPriority={filterPriority}
        onPriorityChange={setFilterPriority}
        onClose={handleCloseFilterSheet}
      />

      {/* Edit Todo Bottom Sheet */}
      <EditTodoBottomSheet
        ref={editBottomSheetRef}
        todo={editingTodo}
        onSave={handleEditTodo}
        onClose={handleCloseEditSheet}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  actionBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.lg,
    gap: SPACING.md,
  },
  addButton: {
    backgroundColor: Colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.xxl,
    borderRadius: BORDER_RADIUS.md,
    flex: 1,
    gap: SPACING.sm,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  addButtonText: {
    color: Colors.white,
    fontSize: FONT_SIZES.lg,
    fontFamily: "lato-regular",
    fontWeight: "600",
  },
  filterButton: {
    backgroundColor: Colors.surface,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: Colors.primaryLight,
  },
  todosContainer: {
    flex: 1,
    paddingHorizontal: SPACING.xl,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.xl,
    fontFamily: "lato-regular",
    fontWeight: "600",
    color: Colors.textPrimary,
    marginBottom: SPACING.lg,
    textAlign: "center",
  },
  todoList: {
    flex: 1,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 80,
  },
  emptyText: {
    fontSize: FONT_SIZES.xl,
    fontFamily: "lato-regular",
    fontWeight: "600",
    color: Colors.textPrimary,
    marginTop: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  emptySubText: {
    fontSize: FONT_SIZES.md,
    fontFamily: "lato-regular",
    color: Colors.textSecondary,
    marginBottom: SPACING.lg,
  },
  swipeHint: {
    fontSize: FONT_SIZES.sm,
    fontFamily: "lato-regular",
    color: Colors.textTertiary,
    textAlign: "center",
    fontStyle: "italic",
  },
})
