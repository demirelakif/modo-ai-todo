"use client"

import { BORDER_RADIUS, FONT_SIZES, SPACING } from "@/constants/AppConstants"
import { Colors } from "@/constants/Colors"
import type { Todo } from "@/types/todo"
import FontAwesome from "@expo/vector-icons/FontAwesome"
import type React from "react"
import { useEffect, useRef } from "react"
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
  const scale = useRef(new Animated.Value(1)).current

  // Reset position whenever item changes
  useEffect(() => {
    resetPositionImmediate()
  }, [item.completed, item.id])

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

  const onGestureEvent = Animated.event([{ nativeEvent: { translationX: translateX } }], { useNativeDriver: false })

  const onHandlerStateChange = (event: any) => {
    if (event.nativeEvent.oldState === State.ACTIVE) {
      const { translationX } = event.nativeEvent

      if (translationX < -100) {
        // Swipe left - delete todo
        handleDeleteWithConfirmation()
      } else if (translationX > 100) {
        // Swipe right - toggle completion
        handleToggle()
      } else {
        // Reset to original position
        resetPosition()
      }
    }
  }

  const resetPositionImmediate = () => {
    translateX.setValue(0)
    scale.setValue(1)
  }

  const resetPosition = () => {
    Animated.parallel([
      Animated.spring(translateX, {
        toValue: 0,
        useNativeDriver: false,
        tension: 100,
        friction: 8,
      }),
      Animated.spring(scale, {
        toValue: 1,
        useNativeDriver: false,
        tension: 100,
        friction: 8,
      }),
    ]).start()
  }

  const handleToggle = () => {
    // Show completion animation
    Animated.sequence([
      Animated.parallel([
        Animated.spring(scale, {
          toValue: 1.05,
          useNativeDriver: false,
          tension: 200,
          friction: 8,
        }),
        Animated.spring(translateX, {
          toValue: 0,
          useNativeDriver: false,
          tension: 100,
          friction: 8,
        }),
      ]),
      Animated.spring(scale, {
        toValue: 1,
        useNativeDriver: false,
        tension: 200,
        friction: 8,
      }),
    ]).start()

    // Toggle the todo
    onToggle(item.id)
  }

  const handleDeleteWithConfirmation = () => {
    // Show delete animation
    Animated.parallel([
      Animated.spring(translateX, {
        toValue: -300,
        useNativeDriver: false,
        tension: 100,
        friction: 8,
      }),
      Animated.spring(scale, {
        toValue: 0.8,
        useNativeDriver: false,
        tension: 100,
        friction: 8,
      }),
    ]).start(() => {
      Alert.alert("Todo Sil", "Bu todo'yu silmek istediğinizden emin misiniz?", [
        {
          text: "İptal",
          style: "cancel",
          onPress: resetPosition,
        },
        {
          text: "Sil",
          style: "destructive",
          onPress: () => {
            onDelete(item.id)
          },
        },
      ])
    })
  }

  const handleEdit = () => {
    // Show edit animation
    Animated.sequence([
      Animated.spring(scale, {
        toValue: 0.95,
        useNativeDriver: false,
        tension: 200,
        friction: 8,
      }),
      Animated.spring(scale, {
        toValue: 1,
        useNativeDriver: false,
        tension: 200,
        friction: 8,
      }),
    ]).start()

    onEdit(item)
  }

  const handleTodoPress = () => {
    handleToggle()
  }

  const handleLongPress = () => {
    handleEdit()
  }

  return (
    <View style={styles.container}>
      {/* Delete indicator (left) */}
      <View style={styles.deleteIndicator}>
        <FontAwesome name="trash" size={24} color={Colors.white} />
        <Text style={styles.indicatorText}>Sil</Text>
      </View>

      {/* Complete indicator (right) */}
      <View style={styles.completeIndicator}>
        <FontAwesome name="check" size={24} color={Colors.white} />
        <Text style={styles.indicatorText}>Tamamla</Text>
      </View>

      {/* Main Todo Item */}
      <PanGestureHandler
        onGestureEvent={onGestureEvent}
        onHandlerStateChange={onHandlerStateChange}
        activeOffsetX={[-20, 20]}
        failOffsetY={[-20, 20]}
      >
        <Animated.View
          style={[styles.todoItem, item.completed && styles.completedTodo, { transform: [{ translateX }, { scale }] }]}
        >
          <TouchableOpacity
            style={styles.todoContent}
            onPress={handleTodoPress}
            onLongPress={handleLongPress}
            delayLongPress={400}
            activeOpacity={0.7}
          >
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

          {/* Gesture Hints */}
          <View style={styles.gestureHints}>
            <Text style={styles.hintText}>Basılı tut: Düzenle</Text>
          </View>
        </Animated.View>
      </PanGestureHandler>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    marginBottom: SPACING.md,
    position: "relative",
  },
  deleteIndicator: {
    position: "absolute",
    left: SPACING.lg,
    top: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
  },
  completeIndicator: {
    position: "absolute",
    right: SPACING.lg,
    top: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
  },
  indicatorText: {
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
  gestureHints: {
    position: "absolute",
    bottom: SPACING.xs,
    right: SPACING.sm,
    opacity: 0.4,
  },
  hintText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: "lato-regular",
    color: Colors.textTertiary,
    fontStyle: "italic",
  },
})

export default SwipeableTodoItem
