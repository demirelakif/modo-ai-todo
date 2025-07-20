"use client";

import Header from "@/components/Header/Header";
import SwipeableTodoItem from "@/components/Todo/SwipeableTodoItem";
import { BORDER_RADIUS, FONT_SIZES, SPACING } from "@/constants/AppConstants";
import { Colors } from "@/constants/Colors";
import { useGoalStore } from "@/stores/goalStore";
import { useTodoStore } from "@/stores/todoStore";
import type { Todo } from "@/types/todo";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function GoalDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { getGoalById } = useGoalStore();
  const { getTodosByGoal, toggleTodo, deleteTodo } = useTodoStore();

  const insets = useSafeAreaInsets();

  const [filterType, setFilterType] = useState<"all" | "pending" | "completed">(
    "all"
  );

  const goal = getGoalById(id!);
  const allTodos = getTodosByGoal(id!);

  useEffect(() => {
    if (!goal) {
      Alert.alert("Hata", "Hedef bulunamadı", [
        { text: "Tamam", onPress: () => router.back() },
      ]);
    }
  }, [goal]);

  if (!goal) {
    return (
      <View style={styles.container}>
        <Header title="Hedef Bulunamadı" />
        <View style={styles.errorContainer}>
          <FontAwesome
            name="exclamation-triangle"
            size={64}
            color={Colors.error}
          />
          <Text style={styles.errorText}>Hedef bulunamadı</Text>
        </View>
      </View>
    );
  }

  const getFilteredTodos = () => {
    switch (filterType) {
      case "pending":
        return allTodos.filter((todo) => !todo.completed);
      case "completed":
        return allTodos.filter((todo) => todo.completed);
      default:
        return allTodos;
    }
  };

  const completedTodos = allTodos.filter((todo) => todo.completed).length;
  const totalTodos = allTodos.length;
  const progressPercentage =
    totalTodos > 0 ? Math.round((completedTodos / totalTodos) * 100) : 0;

  const getNextMilestone = () => {
    if (!goal.milestones) return null;
    return goal.milestones.find(
      (m) => !m.achieved && progressPercentage < m.percentage
    );
  };

  const nextMilestone = getNextMilestone();

  const formatDueDate = (date: Date) => {
    const now = new Date();
    const diffTime = date.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) return "Süresi geçti";
    if (diffDays === 0) return "Bugün";
    if (diffDays === 1) return "Yarın";
    if (diffDays <= 7) return `${diffDays} gün kaldı`;
    return date.toLocaleDateString("tr-TR");
  };

  const handleEditTodo = (todo: Todo) => {
    // Navigate to edit todo (to be implemented)
    Alert.alert(
      "Todo Düzenle",
      `${todo.title} düzenleme özelliği yakında eklenecek.`
    );
  };

  const renderTodoItem = ({ item }: { item: Todo }) => (
    <SwipeableTodoItem
      item={item}
      onToggle={toggleTodo}
      onDelete={deleteTodo}
      onEdit={handleEditTodo}
    />
  );

  const renderFilterButton = (
    type: typeof filterType,
    label: string,
    count: number
  ) => (
    <TouchableOpacity
      style={[
        styles.filterButton,
        filterType === type && styles.activeFilterButton,
      ]}
      onPress={() => setFilterType(type)}
      activeOpacity={0.8}
    >
      <Text
        style={[
          styles.filterButtonText,
          filterType === type && styles.activeFilterButtonText,
        ]}
      >
        {label}
      </Text>
      <View
        style={[
          styles.filterBadge,
          filterType === type && styles.activeFilterBadge,
        ]}
      >
        <Text
          style={[
            styles.filterBadgeText,
            filterType === type && styles.activeFilterBadgeText,
          ]}
        >
          {count}
        </Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <Header title={goal.title} />

      {/* Goal Info */}
      <View style={styles.goalInfoContainer}>
        <View style={styles.goalHeader}>
          <View style={styles.goalTitleContainer}>
            <Text style={styles.goalTitle}>{goal.title}</Text>
            {goal.dueDate && (
              <Text
                style={[
                  styles.dueDate,
                  goal.dueDate < new Date() && styles.overdueDueDate,
                ]}
              >
                📅 {formatDueDate(goal.dueDate)}
              </Text>
            )}
          </View>
          <TouchableOpacity
            style={[
              styles.statusBadge,
              goal.completed ? styles.completedBadge : styles.activeBadge,
            ]}
            activeOpacity={0.8}
          >
            <FontAwesome
              name={goal.completed ? "check-circle" : "clock-o"}
              size={16}
              color={goal.completed ? Colors.white : Colors.primary}
            />
            <Text
              style={[
                styles.statusText,
                goal.completed && styles.completedStatusText,
              ]}
            >
              {goal.completed ? "Tamamlandı" : "Devam Ediyor"}
            </Text>
          </TouchableOpacity>
        </View>

        {goal.motivation && (
          <View style={styles.motivationContainer}>
            <FontAwesome name="quote-left" size={12} color={Colors.primary} />
            <Text style={styles.motivationText}>{goal.motivation}</Text>
            <FontAwesome name="quote-right" size={12} color={Colors.primary} />
          </View>
        )}

        {/* Progress */}
        <View style={styles.progressContainer}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressLabel}>İlerleme</Text>
            <Text style={styles.progressPercentage}>{progressPercentage}%</Text>
          </View>
          <View style={styles.progressBar}>
            <View
              style={[styles.progressFill, { width: `${progressPercentage}%` }]}
            />
          </View>
          <View style={styles.progressStats}>
            <Text style={styles.progressStatsText}>
              {completedTodos} / {totalTodos} görev tamamlandı
            </Text>
          </View>
        </View>

        {/* Next Milestone */}
        {nextMilestone && (
          <View style={styles.milestoneContainer}>
            <FontAwesome
              name={nextMilestone.icon}
              size={16}
              color={Colors.warning}
            />
            <View style={styles.milestoneContent}>
              <Text style={styles.milestoneTitle}>
                Sonraki Başarım: {nextMilestone.title}
              </Text>
              <Text style={styles.milestoneDescription}>
                %{nextMilestone.percentage} tamamlandığında kazanılacak
              </Text>
            </View>
          </View>
        )}
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterContainer}>
        {renderFilterButton("all", "Tümü", totalTodos)}
        {renderFilterButton("pending", "Bekleyen", totalTodos - completedTodos)}
        {renderFilterButton("completed", "Tamamlanan", completedTodos)}
      </View>

      {/* Todos List */}
      <View style={styles.todosContainer}>
        <FlatList
          data={getFilteredTodos()}
          renderItem={renderTodoItem}
          keyExtractor={(item) => item.id}
          style={[styles.todosList, { marginBottom: insets.bottom }]}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.todosListContent}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <FontAwesome name="tasks" size={64} color={Colors.textTertiary} />
              <Text style={styles.emptyText}>
                {filterType === "all"
                  ? "Bu hedef için görev bulunamadı"
                  : filterType === "pending"
                  ? "Bekleyen görev yok"
                  : "Tamamlanan görev yok"}
              </Text>
              <Text style={styles.emptySubText}>
                {filterType === "all"
                  ? "Hedef için görevler otomatik oluşturulmuş olmalı"
                  : "Farklı bir filtre deneyin"}
              </Text>
            </View>
          }
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  errorContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: SPACING.xl,
  },
  errorText: {
    fontSize: FONT_SIZES.xl,
    fontFamily: "lato-regular",
    fontWeight: "600",
    color: Colors.error,
    marginTop: SPACING.lg,
  },
  goalInfoContainer: {
    backgroundColor: Colors.surface,
    marginHorizontal: SPACING.xl,
    marginBottom: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: Colors.surfaceSecondary,
  },
  goalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: SPACING.md,
  },
  goalTitleContainer: {
    flex: 1,
    marginRight: SPACING.md,
  },
  goalTitle: {
    fontSize: FONT_SIZES.xl,
    fontFamily: "lato-regular",
    fontWeight: "bold",
    color: Colors.textPrimary,
    marginBottom: SPACING.xs,
  },
  dueDate: {
    fontSize: FONT_SIZES.sm,
    fontFamily: "lato-regular",
    color: Colors.textSecondary,
  },
  overdueDueDate: {
    color: Colors.error,
    fontWeight: "600",
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    gap: SPACING.xs,
  },
  activeBadge: {
    backgroundColor: Colors.primaryLight,
  },
  completedBadge: {
    backgroundColor: Colors.success,
  },
  statusText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: "lato-regular",
    fontWeight: "600",
    color: Colors.primary,
  },
  completedStatusText: {
    color: Colors.white,
  },
  motivationContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.background,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    marginBottom: SPACING.lg,
    gap: SPACING.sm,
  },
  motivationText: {
    flex: 1,
    fontSize: FONT_SIZES.sm,
    fontFamily: "lato-regular",
    color: Colors.primary,
    fontStyle: "italic",
    lineHeight: 18,
  },
  progressContainer: {
    marginBottom: SPACING.lg,
  },
  progressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: SPACING.sm,
  },
  progressLabel: {
    fontSize: FONT_SIZES.md,
    fontFamily: "lato-regular",
    fontWeight: "600",
    color: Colors.textPrimary,
  },
  progressPercentage: {
    fontSize: FONT_SIZES.lg,
    fontFamily: "lato-regular",
    fontWeight: "bold",
    color: Colors.primary,
  },
  progressBar: {
    height: 12,
    backgroundColor: Colors.background,
    borderRadius: BORDER_RADIUS.sm,
    overflow: "hidden",
    marginBottom: SPACING.sm,
  },
  progressFill: {
    height: "100%",
    backgroundColor: Colors.primary,
    borderRadius: BORDER_RADIUS.sm,
  },
  progressStats: {
    alignItems: "center",
  },
  progressStatsText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: "lato-regular",
    color: Colors.textSecondary,
  },
  milestoneContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.primaryLight,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    gap: SPACING.sm,
  },
  milestoneContent: {
    flex: 1,
  },
  milestoneTitle: {
    fontSize: FONT_SIZES.sm,
    fontFamily: "lato-regular",
    fontWeight: "600",
    color: Colors.primary,
    marginBottom: SPACING.xs,
  },
  milestoneDescription: {
    fontSize: FONT_SIZES.xs,
    fontFamily: "lato-regular",
    color: Colors.primary,
  },
  filterContainer: {
    flexDirection: "row",
    paddingHorizontal: SPACING.xl,
    marginBottom: SPACING.lg,
    gap: SPACING.sm,
  },
  filterButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.surface,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: Colors.surfaceSecondary,
    gap: SPACING.xs,
  },
  activeFilterButton: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterButtonText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: "lato-regular",
    fontWeight: "500",
    color: Colors.textSecondary,
  },
  activeFilterButtonText: {
    color: Colors.white,
  },
  filterBadge: {
    backgroundColor: Colors.background,
    paddingHorizontal: SPACING.xs,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.sm,
    minWidth: 20,
    alignItems: "center",
  },
  activeFilterBadge: {
    backgroundColor: Colors.white,
  },
  filterBadgeText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: "lato-regular",
    fontWeight: "600",
    color: Colors.textSecondary,
  },
  activeFilterBadgeText: {
    color: Colors.primary,
  },
  todosContainer: {
    flex: 1,
    paddingHorizontal: SPACING.xl,
  },
  todosList: {
    flex: 1,
  },
  todosListContent: {
    paddingBottom: SPACING.xxl,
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
    textAlign: "center",
  },
  emptySubText: {
    fontSize: FONT_SIZES.md,
    fontFamily: "lato-regular",
    color: Colors.textSecondary,
    textAlign: "center",
  },
});
