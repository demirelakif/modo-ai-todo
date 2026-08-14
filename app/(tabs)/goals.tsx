"use client";

import AddGoalBottomSheet from "@/components/BottomSheets/AddGoalBottomSheet";
import GoalCard from "@/components/Goal/GoalCard";
import Header from "@/components/Header/Header";
import { BORDER_RADIUS, FONT_SIZES, SPACING } from "@/constants/AppConstants";
import { Colors } from "@/constants/Colors";
import { generateMotivationalMessage } from "@/services/goalAiService";
import { useGoalStore } from "@/stores/goalStore";
import { useTodoStore } from "@/stores/todoStore";
import type { Goal } from "@/types/goal";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import { useRouter } from "expo-router";
import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function GoalsScreen() {
  const {
    goals,
    initializeGoals,
    deleteGoal,
    toggleGoal,
    getMainGoals,
    getActiveGoals,
    getCompletedGoals,
    getOverdueGoals,
    getGoalSummary,
  } = useGoalStore();

  const [filterType, setFilterType] = useState<
    "all" | "active" | "completed" | "overdue"
  >("all");
  const [motivationalMessage, setMotivationalMessage] = useState("");
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const deleteTodosByGoal = useTodoStore((state) => state.deleteTodosByGoal);

  // Bottom Sheet refs
  const addGoalBottomSheetRef = useRef<BottomSheetModal>(null);

  useEffect(() => {
    initializeGoals();
  }, [initializeGoals]);

  useEffect(() => {
    // Generate motivational message for active goals
    const activeGoals = goals.filter((goal) => !goal.completed);
    if (activeGoals.length > 0) {
      const randomGoal =
        activeGoals[Math.floor(Math.random() * activeGoals.length)];
      generateMotivationalMessage(randomGoal.title, randomGoal.progress).then(
        setMotivationalMessage
      );
    }
  }, [goals]);

  const handleOpenAddGoal = useCallback(() => {
    addGoalBottomSheetRef.current?.present();
  }, []);

  const handleCloseAddGoal = useCallback(() => {
    addGoalBottomSheetRef.current?.dismiss();
  }, []);

  const handleGoalPress = (goal: Goal) => {
    router.push({ pathname: "/goal_detail/[id]", params: { id: goal.id } });
  };

  const handleToggleGoal = async (goalId: string) => {
    await toggleGoal(goalId);
  };

  const handleDeleteGoal = async (goalId: string) => {
    Alert.alert("Hedef Sil", "Bu hedefi silmek istediğinizden emin misiniz?", [
      { text: "İptal", style: "cancel" },
      {
        text: "Sil",
        style: "destructive",
        onPress: async () => {
          await deleteTodosByGoal(goalId);
          await deleteGoal(goalId);
        },
      },
    ]);
  };

  const getFilteredGoals = () => {
    switch (filterType) {
      case "active":
        return getActiveGoals();
      case "completed":
        return getCompletedGoals();
      case "overdue":
        return getOverdueGoals();
      default:
        return getMainGoals(); // Only main goals, not subgoals
    }
  };

  const summary = getGoalSummary();

  const renderGoalItem = ({ item }: { item: Goal }) => (
    <GoalCard
      goal={item}
      onPress={() => handleGoalPress(item)}
      onToggle={() => handleToggleGoal(item.id)}
      onDelete={() => handleDeleteGoal(item.id)}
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
      accessibilityRole="button"
      accessibilityState={{ selected: filterType === type }}
      accessibilityLabel={`${label}, ${count}`}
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
      <Header title="Hedeflerim" showBackButton={false} />

      {/* Motivational Header */}
      {motivationalMessage && (
        <View style={styles.motivationalHeader}>
          <FontAwesome name="quote-left" size={16} color={Colors.primary} />
          <Text style={styles.motivationalText}>{motivationalMessage}</Text>
          <FontAwesome name="quote-right" size={16} color={Colors.primary} />
        </View>
      )}

      {/* Summary Stats */}
      <View style={styles.summaryContainer}>
        <View style={styles.summaryCard}>
          <FontAwesome name="bullseye" size={24} color={Colors.primary} />
          <Text style={styles.summaryNumber}>{summary.total}</Text>
          <Text style={styles.summaryLabel}>Toplam Hedef</Text>
        </View>
        <View style={styles.summaryCard}>
          <FontAwesome name="trophy" size={24} color={Colors.success} />
          <Text style={styles.summaryNumber}>{summary.completed}</Text>
          <Text style={styles.summaryLabel}>Tamamlanan</Text>
        </View>
        <View style={styles.summaryCard}>
          <FontAwesome name="clock-o" size={24} color={Colors.warning} />
          <Text style={styles.summaryNumber}>{summary.inProgress}</Text>
          <Text style={styles.summaryLabel}>Devam Eden</Text>
        </View>
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterContainer}>
        {renderFilterButton("all", "Tümü", summary.total)}
        {renderFilterButton(
          "active",
          "Aktif",
          summary.total - summary.completed
        )}
        {renderFilterButton("completed", "Tamam", summary.completed)}
        {renderFilterButton("overdue", "Geciken", summary.overdue)}
      </View>

      {/* Goals List */}
      <View style={styles.goalsContainer}>
        <FlatList
          data={getFilteredGoals()}
          renderItem={renderGoalItem}
          keyExtractor={(item) => item.id}
          style={[styles.goalsList, { marginBottom: insets.bottom }]}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.goalsListContent}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <FontAwesome
                name="bullseye"
                size={64}
                color={Colors.textTertiary}
              />
              <Text style={styles.emptyText}>
                {filterType === "all"
                  ? "Henüz hedef eklenmemiş"
                  : filterType === "active"
                  ? "Aktif hedef bulunamadı"
                  : filterType === "completed"
                  ? "Tamamlanan hedef bulunamadı"
                  : "Geciken hedef bulunamadı"}
              </Text>
              <Text style={styles.emptySubText}>
                {filterType === "all"
                  ? "İlk hedefini ekleyerek başla!"
                  : "Farklı bir filtre deneyin"}
              </Text>
            </View>
          }
        />
      </View>

      {/* Add Goal FAB */}
      <TouchableOpacity
        style={[styles.fab, { bottom: insets.bottom + 64 }]}
        onPress={handleOpenAddGoal}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel="Yeni hedef oluştur"
      >
        <FontAwesome name="plus" size={24} color={Colors.white} />
      </TouchableOpacity>

      {/* Add Goal Bottom Sheet */}
      <AddGoalBottomSheet
        ref={addGoalBottomSheetRef}
        onClose={handleCloseAddGoal}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  motivationalHeader: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.primaryLight,
    marginHorizontal: SPACING.xl,
    marginBottom: SPACING.lg,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    gap: SPACING.sm,
  },
  motivationalText: {
    flex: 1,
    fontSize: FONT_SIZES.md,
    color: Colors.primary,
    fontStyle: "italic",
    textAlign: "center",
    lineHeight: 20,
  },
  summaryContainer: {
    flexDirection: "row",
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.md,
    marginBottom: SPACING.lg,
    gap: SPACING.md,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    alignItems: "center",
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  summaryNumber: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: "bold",
    color: Colors.textPrimary,
    marginTop: SPACING.sm,
    marginBottom: SPACING.xs,
  },
  summaryLabel: {
    fontSize: FONT_SIZES.sm,
    color: Colors.textSecondary,
    textAlign: "center",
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
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: SPACING.xs,
  },
  activeFilterButton: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterButtonText: {
    fontSize: FONT_SIZES.sm,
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
    fontWeight: "600",
    color: Colors.textSecondary,
  },
  activeFilterBadgeText: {
    color: Colors.primary,
  },
  goalsContainer: {
    flex: 1,
    paddingHorizontal: SPACING.xl,
  },
  goalsList: {
    flex: 1,
  },
  goalsListContent: {
    paddingBottom: 100, // Space for FAB
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 80,
  },
  emptyText: {
    fontSize: FONT_SIZES.xl,
    fontWeight: "600",
    color: Colors.textPrimary,
    marginTop: SPACING.lg,
    marginBottom: SPACING.sm,
    textAlign: "center",
  },
  emptySubText: {
    fontSize: FONT_SIZES.md,
    color: Colors.textSecondary,
    textAlign: "center",
  },
  fab: {
    position: "absolute",
    right: SPACING.xxl,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 8,
  },
});
