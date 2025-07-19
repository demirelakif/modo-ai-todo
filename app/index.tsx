"use client";

import AddGoalBottomSheet from "@/components/BottomSheets/AddGoalBottomSheet";
import LargeMainButton from "@/components/Buttons/LargeMainButton";
import { GoalSummaryWidget } from "@/components/Goal/GoalSummaryWidget";
import Header from "@/components/Header/Header";
import { TodoSummaryWidget } from "@/components/Todo/TodoSummary";
import MotivationalQuote from "@/components/Views/MotivationalQuote/MotivationalQuote";
import { BORDER_RADIUS, FONT_SIZES, SPACING } from "@/constants/AppConstants";
import { Colors } from "@/constants/Colors";
import { requestNotificationPermissions } from "@/services/notificationService";
import { useGoalStore } from "@/stores/goalStore";
import { useTodoStore } from "@/stores/todoStore";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useRef } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

export default function HomeScreen() {
  const router = useRouter();

  useEffect(() => {
    requestNotificationPermissions();
  }, []);

  const addGoalBottomSheetRef = useRef<BottomSheetModal>(null);

  const { getGoalSummary, getActiveGoals } = useGoalStore();
  const { getTodoSummary } = useTodoStore();

  const goalSummary = getGoalSummary();
  const todoSummary = getTodoSummary();
  const activeGoals = getActiveGoals();

  const currentHour = new Date().getHours();
  const getGreeting = () => {
    if (currentHour < 12) return "Günaydın! ☀️";
    if (currentHour < 18) return "İyi günler! 🌤️";
    return "İyi akşamlar! 🌙";
  };

  const getCurrentDate = () => {
    return new Date().toLocaleDateString("tr-TR", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const handleOpenAddGoal = useCallback(() => {
    addGoalBottomSheetRef.current?.present();
  }, []);

  const handleCloseAddGoal = useCallback(() => {
    addGoalBottomSheetRef.current?.dismiss();
  }, []);

  // Calculate streak (consecutive days with completed todos)
  const getStreak = () => {
    // This is a simplified calculation - you might want to implement proper streak logic
    return Math.min(todoSummary.completed, 7);
  };

  // Calculate total achievements (completed goals + completed todos)
  const getTotalAchievements = () => {
    return goalSummary.completed + Math.floor(todoSummary.completed / 5); // 5 todos = 1 achievement
  };

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <Header showBackButton={false} />

        {/* Welcome Section */}
        <View style={styles.welcomeSection}>
          <Text style={styles.greetingText}>{getGreeting()}</Text>
          <Text style={styles.dateText}>{getCurrentDate()}</Text>
        </View>

        {/* Today's Todo Summary */}
        <View style={styles.section}>
          <TodoSummaryWidget onPress={() => router.push("/todo")} />
        </View>

        {/* Goals Summary */}
        <View style={styles.section}>
          <GoalSummaryWidget onPress={() => router.push("/goals")} />
        </View>

        {/* Motivational Quote */}
        <View style={styles.section}>
          <MotivationalQuote />
        </View>

        {/* Quick Actions */}
        <View style={styles.quickActionsSection}>
          <Text style={styles.sectionTitle}>Hızlı İşlemler</Text>
          <View style={styles.actionButtonsRow}>
            <LargeMainButton
              onPress={() => router.push("/todo")}
              iconName="list-ul"
              title="Todo Listesi"
              variant="primary"
            />
            <LargeMainButton
              onPress={handleOpenAddGoal}
              iconName="bullseye"
              title="Hedef Ekle"
              variant="secondary"
            />
          </View>
        </View>

        {/* Quick Stats */}
        <View style={styles.quickStatsSection}>
          <Text style={styles.sectionTitle}>Hızlı Bakış</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <View style={styles.statIconContainer}>
                <FontAwesome name="calendar" size={20} color={Colors.primary} />
              </View>
              <Text style={styles.statNumber}>{todoSummary.total}</Text>
              <Text style={styles.statLabel}>Bu Hafta</Text>
            </View>

            <View style={styles.statCard}>
              <View style={styles.statIconContainer}>
                <FontAwesome name="fire" size={20} color={Colors.secondary} />
              </View>
              <Text style={styles.statNumber}>{getStreak()}</Text>
              <Text style={styles.statLabel}>Seri</Text>
            </View>

            <View style={styles.statCard}>
              <View style={styles.statIconContainer}>
                <FontAwesome name="trophy" size={20} color={Colors.warning} />
              </View>
              <Text style={styles.statNumber}>{getTotalAchievements()}</Text>
              <Text style={styles.statLabel}>Başarı</Text>
            </View>
          </View>
        </View>

        {/* Active Goals Preview */}
        {activeGoals.length > 0 && (
          <View style={styles.activeGoalsSection}>
            <Text style={styles.sectionTitle}>Aktif Hedefler</Text>
            <View style={styles.goalsPreview}>
              {activeGoals.slice(0, 2).map((goal) => (
                <View key={goal.id} style={styles.goalPreviewCard}>
                  <View style={styles.goalPreviewHeader}>
                    <Text style={styles.goalPreviewTitle} numberOfLines={1}>
                      {goal.title}
                    </Text>
                    <Text style={styles.goalPreviewProgress}>
                      {goal.progress}%
                    </Text>
                  </View>
                  <View style={styles.goalPreviewProgressBar}>
                    <View
                      style={[
                        styles.goalPreviewProgressFill,
                        { width: `${goal.progress}%` },
                      ]}
                    />
                  </View>
                </View>
              ))}
              {activeGoals.length > 2 && (
                <Text style={styles.moreGoalsText}>
                  +{activeGoals.length - 2} hedef daha
                </Text>
              )}
            </View>
          </View>
        )}
      </ScrollView>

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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: SPACING.huge,
  },
  welcomeSection: {
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.lg,
    backgroundColor: Colors.surface,
    marginHorizontal: SPACING.xl,
    marginBottom: SPACING.xxl,
    borderRadius: BORDER_RADIUS.lg,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  greetingText: {
    fontSize: FONT_SIZES.xxxl,
    fontFamily: "lato-regular",
    fontWeight: "bold",
    color: Colors.textPrimary,
    marginBottom: SPACING.xs,
  },
  dateText: {
    fontSize: FONT_SIZES.md,
    fontFamily: "lato-regular",
    color: Colors.textSecondary,
  },
  quickActionsSection: {
    marginBottom: SPACING.xxl,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.xl,
    fontFamily: "lato-regular",
    fontWeight: "600",
    color: Colors.textPrimary,
    marginBottom: SPACING.lg,
    paddingHorizontal: SPACING.xl,
  },
  actionButtonsRow: {
    flexDirection: "row",
    paddingHorizontal: SPACING.xl,
    gap: SPACING.lg,
  },
  section: {
    marginBottom: SPACING.xxl,
  },
  quickStatsSection: {
    marginBottom: SPACING.xxl,
  },
  statsGrid: {
    flexDirection: "row",
    paddingHorizontal: SPACING.xl,
    gap: SPACING.md,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    alignItems: "center",
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: Colors.surfaceSecondary,
  },
  statIconContainer: {
    width: SPACING.huge,
    height: SPACING.huge,
    borderRadius: SPACING.xl,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: SPACING.sm,
  },
  statNumber: {
    fontSize: FONT_SIZES.xl,
    fontFamily: "lato-regular",
    fontWeight: "bold",
    color: Colors.textPrimary,
    marginBottom: SPACING.xs,
  },
  statLabel: {
    fontSize: FONT_SIZES.sm,
    fontFamily: "lato-regular",
    color: Colors.textSecondary,
  },
  activeGoalsSection: {
    marginBottom: SPACING.xxl,
  },
  goalsPreview: {
    paddingHorizontal: SPACING.xl,
  },
  goalPreviewCard: {
    backgroundColor: Colors.surface,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: Colors.surfaceSecondary,
  },
  goalPreviewHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: SPACING.sm,
  },
  goalPreviewTitle: {
    fontSize: FONT_SIZES.md,
    fontFamily: "lato-regular",
    fontWeight: "600",
    color: Colors.textPrimary,
    flex: 1,
  },
  goalPreviewProgress: {
    fontSize: FONT_SIZES.sm,
    fontFamily: "lato-regular",
    fontWeight: "600",
    color: Colors.primary,
  },
  goalPreviewProgressBar: {
    height: 4,
    backgroundColor: Colors.background,
    borderRadius: BORDER_RADIUS.sm,
    overflow: "hidden",
  },
  goalPreviewProgressFill: {
    height: "100%",
    backgroundColor: Colors.primary,
    borderRadius: BORDER_RADIUS.sm,
  },
  moreGoalsText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: "lato-regular",
    color: Colors.textSecondary,
    textAlign: "center",
    fontStyle: "italic",
    marginTop: SPACING.sm,
  },
});
