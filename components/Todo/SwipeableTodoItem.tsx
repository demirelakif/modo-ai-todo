"use client"

import { BORDER_RADIUS, FONT_SIZES, SPACING } from "@/constants/AppConstants"
import { Colors } from "@/constants/Colors"
import type { Todo } from "@/types/todo"
import FontAwesome from "@expo/vector-icons/FontAwesome"
import type React from "react"
import { useRef } from "react"
import { Alert, Animated, StyleSheet, Text, TouchableOpacity, View } from "react-native"
import { PanGestureHandler, State } from "react-native-gesture-handler"

interface SwipeableTodoItemProps {
  item: Todo
  onToggle: (id: string) => void
  onDelete: (id: string) => void
  onEdit: (todo: Todo) => void
}

const SwipeableTodoItem: React.FC<SwipeableTodoItemProps> = ({ item, onToggle, onDelete, onEdit }) => {
  const translateX = useRef(new Animated.Value(0)).current
  const isSwipedRef = useRef(false)

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high":
        return Colors.highPriority
      case "medium":
        return Colors.mediumPriority
      case "low":
        return Colors.lowPriority
      default:
        return Colors.textSecondary
    }
  }

  const onGestureEvent = Animated.event([{ nativeEvent: { translationX: translateX } }], { useNativeDriver: true })

  const onHandlerStateChange = (event: any) => {
    if (event.nativeEvent.oldState === State.ACTIVE) {
      const { translationX } = event.nativeEvent

      if (translationX < -80) {
        // Swipe left - show actions
        Animated.spring(translateX, {
          toValue: -160,
          useNativeDriver: true,
          tension: 100,
          friction: 8,
        }).start()
        isSwipedRef.current = true
      } else if (translationX > 80) {
        // Swipe right - toggle completion
        onToggle(item.id)
        resetPosition()
      } else {
        // Reset to original position
        resetPosition()
      }
    }
  }

  const resetPosition = () => {
    Animated.spring(translateX, {
      toValue: 0,
      useNativeDriver: true,
      tension: 100,
      friction: 8,
    }).start(() => {
      // Reset the swiped state after animation completes
      isSwipedRef.current = false
    })
  }

  const handleDelete = () => {
    Alert.alert("Todo Sil", "Bu todo'yu silmek istediğinizden emin misiniz?", [
      { text: "İptal", style: "cancel", onPress: resetPosition },
      {
        text: "Sil",
        style: "destructive",
        onPress: () => {
          onDelete(item.id)
        },
      },
    ])
  }

  const handleEdit = () => {
    onEdit(item)
    resetPosition()
  }

  const handleTodoPress = () => {
    if (isSwipedRef.current) {
      resetPosition()
    } else {
      onToggle(item.id)
    }
  }

  return (
    <View style={styles.container}>
      {/* Background Actions */}
      <View style={styles.actionsContainer}>
        <TouchableOpacity style={styles.editAction} onPress={handleEdit} activeOpacity={0.8}>
          <FontAwesome name="edit" size={20} color={Colors.white} />
          <Text style={styles.actionText}>Düzenle</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.deleteAction} onPress={handleDelete} activeOpacity={0.8}>
          <FontAwesome name="trash" size={20} color={Colors.white} />
          <Text style={styles.actionText}>Sil</Text>
        </TouchableOpacity>
      </View>

      {/* Main Todo Item */}
      <PanGestureHandler
        onGestureEvent={onGestureEvent}
        onHandlerStateChange={onHandlerStateChange}
        activeOffsetX={[-15, 15]}
        failOffsetY={[-20, 20]}
      >
        <Animated.View
          style={[styles.todoItem, item.completed && styles.completedTodo, { transform: [{ translateX }] }]}
        >
          <TouchableOpacity style={styles.todoContent} onPress={handleTodoPress} activeOpacity={0.7}>
            <View style={styles.todoHeader}>
              <View style={styles.todoInfo}>
                <Text style={[styles.todoTitle, item.completed && styles.completedText]}>{item.title}</Text>
                <View style={styles.todoMeta}>
                  <View style={[styles.priorityBadge, { backgroundColor: getPriorityColor(item.priority) }]}>
                    <Text style={styles.priorityText}>{item.priority.toUpperCase()}</Text>
                  </View>
                  <Text style={styles.categoryText}>{item.category}</Text>
                </View>
              </View>
              <View style={[styles.checkbox, item.completed && styles.checkedBox]}>
                {item.completed && <FontAwesome name="check" size={14} color={Colors.white} />}
              </View>
            </View>
            {item.description && (
              <Text style={[styles.todoDescription, item.completed && styles.completedText]}>{item.description}</Text>
            )}
          </TouchableOpacity>

          {/* Swipe Indicator */}
          <View style={styles.swipeIndicator}>
            <FontAwesome name="arrows-h" size={12} color={Colors.textTertiary} />
          </View>
        </Animated.View>
      </PanGestureHandler>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    marginBottom: SPACING.md,
  },
  actionsContainer: {
    position: "absolute",
    right: 0,
    top: 0,
    bottom: 0,
    flexDirection: "row",
    alignItems: "center",
    zIndex: 1,
  },
  editAction: {
    backgroundColor: Colors.warning,
    width: 80,
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  deleteAction: {
    backgroundColor: Colors.error,
    width: 80,
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
    borderTopRightRadius: BORDER_RADIUS.lg,
    borderBottomRightRadius: BORDER_RADIUS.lg,
  },
  actionText: {
    color: Colors.white,
    fontSize: FONT_SIZES.xs,
    fontFamily: "lato-regular",
    fontWeight: "600",
    marginTop: SPACING.xs,
  },
  todoItem: {
    backgroundColor: Colors.surface,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    flexDirection: "row",
    alignItems: "center",
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: Colors.surfaceSecondary,
    zIndex: 2,
  },
  completedTodo: {
    opacity: 0.6,
  },
  todoContent: {
    flex: 1,
  },
  todoHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  todoInfo: {
    flex: 1,
  },
  todoTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: "lato-regular",
    fontWeight: "600",
    color: Colors.textPrimary,
    marginBottom: SPACING.sm,
    lineHeight: 22,
  },
  completedText: {
    textDecorationLine: "line-through",
    color: Colors.textTertiary,
  },
  todoMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
  },
  priorityBadge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.md,
  },
  priorityText: {
    color: Colors.white,
    fontSize: FONT_SIZES.xs,
    fontFamily: "lato-regular",
    fontWeight: "bold",
  },
  categoryText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: "lato-regular",
    color: Colors.textSecondary,
    fontStyle: "italic",
  },
  todoDescription: {
    fontSize: FONT_SIZES.md,
    fontFamily: "lato-regular",
    color: Colors.textSecondary,
    marginTop: SPACING.sm,
    lineHeight: 20,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 2,
    borderColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: SPACING.md,
  },
  checkedBox: {
    backgroundColor: Colors.primary,
  },
  swipeIndicator: {
    position: "absolute",
    right: SPACING.sm,
    top: SPACING.sm,
    opacity: 0.3,
  },
})

export default SwipeableTodoItem
