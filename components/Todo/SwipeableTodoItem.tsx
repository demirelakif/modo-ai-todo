"use client";

import { BORDER_RADIUS, FONT_SIZES, SPACING } from "@/constants/AppConstants";
import { Colors } from "@/constants/Colors";
import type { Todo } from "@/types/todo";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import * as Haptics from "expo-haptics";
import type React from "react";
import { useCallback, useRef } from "react";
import {
  Alert,
  Animated,
  Dimensions,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { PanGestureHandler, State } from "react-native-gesture-handler";

interface SwipeableTodoItemProps {
  item: Todo;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onEdit: (todo: Todo) => void;
}

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const SWIPE_THRESHOLD = 80;
const ACTION_WIDTH = 80;

const SwipeableTodoItem: React.FC<SwipeableTodoItemProps> = ({
  item,
  onToggle,
  onDelete,
  onEdit,
}) => {
  const translateX = useRef(new Animated.Value(0)).current;
  const leftActionOpacity = useRef(new Animated.Value(0)).current;
  const rightActionOpacity = useRef(new Animated.Value(0)).current;
  const itemScale = useRef(new Animated.Value(1)).current;

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high":
        return Colors.highPriority;
      case "medium":
        return Colors.mediumPriority;
      case "low":
        return Colors.lowPriority;
      default:
        return Colors.textSecondary;
    }
  };

  const hapticFeedback = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft); // veya Strong
  }, []);

  const animateToPosition = useCallback(
    (toValue: number, callback?: () => void) => {
      Animated.spring(translateX, {
        toValue,
        useNativeDriver: false,
        tension: 300,
        friction: 35,
        restDisplacementThreshold: 0.1,
        restSpeedThreshold: 0.1,
      }).start(callback);
    },
    [translateX]
  );

  const updateActionVisibility = useCallback(
    (translationX: number) => {
      const progress = Math.min(Math.abs(translationX) / ACTION_WIDTH, 1);

      if (translationX > 0) {
        // Swiping right - show complete action
        leftActionOpacity.setValue(progress);
        rightActionOpacity.setValue(0);
      } else if (translationX < 0) {
        // Swiping left - show delete action
        rightActionOpacity.setValue(progress);
        leftActionOpacity.setValue(0);
      } else {
        leftActionOpacity.setValue(0);
        rightActionOpacity.setValue(0);
      }
    },
    [leftActionOpacity, rightActionOpacity]
  );

  const onGestureEvent = Animated.event(
    [{ nativeEvent: { translationX: translateX } }],
    {
      useNativeDriver: false,
      listener: (event: { nativeEvent: { translationX: number } }) => {
        const { translationX } = event.nativeEvent;
        updateActionVisibility(translationX);

        // Subtle scale effect
        const scale = 1 - Math.abs(translationX) * 0.0002;
        itemScale.setValue(Math.max(scale, 0.98));
      },
    }
  );

  const onHandlerStateChange = useCallback(
    (event: any) => {
      const { state, translationX, velocityX } = event.nativeEvent;

      if (state === State.BEGAN) {
        hapticFeedback();
      }

      if (state === State.END) {
        const shouldTriggerAction =
          Math.abs(translationX) > SWIPE_THRESHOLD ||
          Math.abs(velocityX) > 1000;

        if (translationX > 0 && shouldTriggerAction) {
          // Complete action
          handleComplete();
        } else if (translationX < 0 && shouldTriggerAction) {
          // Delete action
          handleDelete();
        } else {
          // Reset position
          animateToPosition(0);
          updateActionVisibility(0);
          itemScale.setValue(1);
        }
      }
    },
    [hapticFeedback, animateToPosition, updateActionVisibility]
  );

  const handleComplete = useCallback(() => {
    hapticFeedback();

    // Animate completion
    Animated.sequence([
      Animated.parallel([
        Animated.spring(itemScale, {
          toValue: 1.02,
          useNativeDriver: false,
          tension: 400,
          friction: 10,
        }),
        Animated.spring(translateX, {
          toValue: 0,
          useNativeDriver: false,
          tension: 300,
          friction: 25,
        }),
      ]),
      Animated.spring(itemScale, {
        toValue: 1,
        useNativeDriver: false,
        tension: 400,
        friction: 10,
      }),
    ]).start();

    updateActionVisibility(0);
    onToggle(item.id);
  }, [
    hapticFeedback,
    itemScale,
    translateX,
    updateActionVisibility,
    onToggle,
    item.id,
  ]);

  const handleDelete = useCallback(() => {
    hapticFeedback();

    Alert.alert("Todo Sil", "Bu todo'yu silmek istediğinizden emin misiniz?", [
      {
        text: "İptal",
        style: "cancel",
        onPress: () => {
          animateToPosition(0);
          updateActionVisibility(0);
          itemScale.setValue(1);
        },
      },
      {
        text: "Sil",
        style: "destructive",
        onPress: () => {
          // Slide out animation
          Animated.parallel([
            Animated.timing(translateX, {
              toValue: -SCREEN_WIDTH,
              duration: 300,
              useNativeDriver: false,
            }),
            Animated.timing(itemScale, {
              toValue: 0.8,
              duration: 300,
              useNativeDriver: false,
            }),
          ]).start(() => {
            onDelete(item.id);
          });
        },
      },
    ]);
  }, [
    hapticFeedback,
    animateToPosition,
    updateActionVisibility,
    translateX,
    itemScale,
    onDelete,
    item.id,
  ]);

  const handlePress = useCallback(() => {
    hapticFeedback();
    handleComplete();
  }, [hapticFeedback, handleComplete]);

  const handleLongPress = useCallback(() => {
    hapticFeedback();
    onEdit(item);
  }, [hapticFeedback, onEdit, item]);

  return (
    <View style={styles.container}>
      {/* Left Action - Complete */}
      <Animated.View
        style={[styles.leftAction, { opacity: leftActionOpacity }]}
      >
        <View style={styles.actionContent}>
          <FontAwesome name="check" size={20} color={Colors.white} />
          <Text style={styles.actionText}>Tamamla</Text>
        </View>
      </Animated.View>

      {/* Right Action - Delete */}
      <Animated.View
        style={[styles.rightAction, { opacity: rightActionOpacity }]}
      >
        <View style={styles.actionContent}>
          <FontAwesome name="trash" size={20} color={Colors.white} />
          <Text style={styles.actionText}>Sil</Text>
        </View>
      </Animated.View>

      {/* Main Todo Item */}
      <PanGestureHandler
        onGestureEvent={onGestureEvent}
        onHandlerStateChange={onHandlerStateChange}
        activeOffsetX={[-10, 10]}
        failOffsetY={[-15, 15]}
      >
        <Animated.View
          style={[
            styles.todoItem,
            item.completed && styles.completedTodo,
            {
              transform: [{ translateX }, { scale: itemScale }],
            },
          ]}
        >
          <TouchableOpacity
            style={styles.todoContent}
            onPress={handlePress}
            onLongPress={handleLongPress}
            delayLongPress={500}
            activeOpacity={0.95}
          >
            <View style={styles.todoHeader}>
              <View style={styles.todoInfo}>
                <Text
                  style={[
                    styles.todoTitle,
                    item.completed && styles.completedText,
                  ]}
                >
                  {item.title}
                </Text>
                <View style={styles.todoMeta}>
                  <View
                    style={[
                      styles.priorityBadge,
                      { backgroundColor: getPriorityColor(item.priority) },
                    ]}
                  >
                    <Text style={styles.priorityText}>
                      {item.priority.toUpperCase()}
                    </Text>
                  </View>
                  <Text style={styles.categoryText}>{item.category}</Text>
                </View>
              </View>
              <View
                style={[styles.checkbox, item.completed && styles.checkedBox]}
              >
                {item.completed && (
                  <FontAwesome name="check" size={12} color={Colors.white} />
                )}
              </View>
            </View>
            {item.description && (
              <Text
                style={[
                  styles.todoDescription,
                  item.completed && styles.completedText,
                ]}
              >
                {item.description}
              </Text>
            )}
          </TouchableOpacity>

          {/* Subtle gesture indicator */}
          <View style={styles.gestureIndicator}>
            <View style={styles.indicatorDots}>
              <View style={styles.dot} />
              <View style={styles.dot} />
              <View style={styles.dot} />
            </View>
          </View>
        </Animated.View>
      </PanGestureHandler>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: SPACING.md,
    marginHorizontal: SPACING.xs,
  },
  leftAction: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: ACTION_WIDTH,
    backgroundColor: Colors.success,
    borderTopLeftRadius: BORDER_RADIUS.lg,
    borderBottomLeftRadius: BORDER_RADIUS.lg,
    zIndex: 1,
  },
  rightAction: {
    position: "absolute",
    right: 0,
    top: 0,
    bottom: 0,
    width: ACTION_WIDTH,
    backgroundColor: Colors.error,
    borderTopRightRadius: BORDER_RADIUS.lg,
    borderBottomRightRadius: BORDER_RADIUS.lg,
    zIndex: 1,
  },
  actionContent: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING.xs,
  },
  actionText: {
    color: Colors.white,
    fontSize: FONT_SIZES.xs,
    fontFamily: "lato-regular",
    fontWeight: "600",
  },
  todoItem: {
    backgroundColor: Colors.surface,
    borderRadius: BORDER_RADIUS.lg,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg,
    zIndex: 2,
    // Clean, minimal shadow
    shadowColor: Colors.black,
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  completedTodo: {
    opacity: 0.7,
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
    marginRight: SPACING.md,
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
    borderRadius: BORDER_RADIUS.sm,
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
    width: 22,
    height: 22,
    borderRadius: BORDER_RADIUS.sm,
    borderWidth: 2,
    borderColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  checkedBox: {
    backgroundColor: Colors.primary,
  },
  gestureIndicator: {
    position: "absolute",
    bottom: SPACING.sm,
    right: SPACING.sm,
    opacity: 0.3,
  },
  indicatorDots: {
    flexDirection: "row",
    gap: 3,
  },
  dot: {
    width: 2,
    height: 2,
    borderRadius: 1,
    backgroundColor: Colors.textTertiary,
  },
});

export default SwipeableTodoItem;
