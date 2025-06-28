"use client"

import { BORDER_RADIUS, FONT_SIZES, SPACING } from "@/constants/AppConstants"
import { Colors } from "@/constants/Colors"
import { generateMotivationalMessage } from "@/services/goalAiService"
import { useGoalStore } from "@/stores/goalStore"
import FontAwesome from "@expo/vector-icons/FontAwesome"
import type React from "react"
import { useEffect, useState } from "react"
import { StyleSheet, Text, TouchableOpacity, View } from "react-native"

interface GoalSummaryWidgetProps {
  onPress: () => void
}

export const GoalSummaryWidget: React.FC<GoalSummaryWidgetProps> = ({ onPress }) => {
  const { loading, initialized, initializeGoals, getGoalSummary, getActiveGoals } = useGoalStore()
  const [motivationalMessage, setMotivationalMessage] = useState("")

  useEffect(() => {
    if (!initialized) {
      initializeGoals()
    }
  }, [initialized, initializeGoals])

  useEffect(() => {
    const activeGoals = getActiveGoals()
    if (activeGoals.length > 0) {
      const randomGoal = activeGoals[Math.floor(Math.random() * activeGoals.length)]
      generateMotivationalMessage(randomGoal.title, randomGoal.progress).then(setMotivationalMessage)
    } else {
      setMotivationalMessage("İlk hedefini belirle ve başarıya ulaş! 🎯")
    }
  }, [getActiveGoals])

  const summary = getGoalSummary()
  const activeGoals = getActiveGoals()

  const getAverageProgress = () => {
    if (activeGoals.length === 0) return 0
    const totalProgress = activeGoals.reduce((sum, goal) => sum + goal.progress, 0)
    return Math.round(totalProgress / activeGoals.length)
  }

  const getTopGoal = () => {
    if (activeGoals.length === 0) return null
    return activeGoals.reduce((top, goal) => (goal.progress > top.progress ? goal : top))
  }

  const topGoal = getTopGoal()

  if (loading && !initialized) {
    return (
      <TouchableOpacity style={styles.container} onPress={onPress} activeOpacity={0.8}>
        <View style={styles.loadingContainer}>
          <FontAwesome name="bullseye" size={32} color={Colors.primary} />
          <Text style={styles.loadingText}>Hedefler yükleniyor...</Text>
        </View>
      </TouchableOpacity>
    )
  }

  return (
    <TouchableOpacity style={styles.container} onPress={onPress} activeOpacity={0.8}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.titleContainer}>
          <View style={styles.iconContainer}>
            <FontAwesome name="bullseye" size={24} color={Colors.white} />
          </View>
          <View>
            <Text style={styles.title}>Hedeflerim</Text>
            <Text style={styles.subtitle}>
              {summary.total} hedef • {summary.completed} tamamlandı
            </Text>
          </View>
        </View>
        <FontAwesome name="chevron-right" size={16} color={Colors.textTertiary} />
      </View>

      {/* Motivational Message */}
      <View style={styles.motivationalContainer}>
        <FontAwesome name="quote-left" size={12} color={Colors.primary} />
        <Text style={styles.motivationalText}>{motivationalMessage}</Text>
        <FontAwesome name="quote-right" size={12} color={Colors.primary} />
      </View>

      {/* Progress Section */}
      {topGoal ? (
        <View style={styles.progressSection}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressTitle}>En İyi Performans</Text>
            <Text style={styles.progressPercentage}>{topGoal.progress}%</Text>
          </View>
          <Text style={styles.goalTitle} numberOfLines={1}>
            🎯 {topGoal.title}
          </Text>
          <View style={styles.progressBarContainer}>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${topGoal.progress}%` }]} />
            </View>
          </View>
        </View>
      ) : (
        <View style={styles.emptyProgressSection}>
          <FontAwesome name="plus-circle" size={32} color={Colors.textTertiary} />
          <Text style={styles.emptyProgressText}>İlk hedefini ekle</Text>
        </View>
      )}

      {/* Stats Row */}
      <View style={styles.statsRow}>
        <View style={styles.statItem}>
          <FontAwesome name="rocket" size={16} color={Colors.success} />
          <Text style={styles.statValue}>{summary.inProgress}</Text>
          <Text style={styles.statLabel}>Aktif</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <FontAwesome name="trophy" size={16} color={Colors.warning} />
          <Text style={styles.statValue}>{summary.completed}</Text>
          <Text style={styles.statLabel}>Başarılı</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <FontAwesome name="clock-o" size={16} color={Colors.error} />
          <Text style={styles.statValue}>{summary.overdue}</Text>
          <Text style={styles.statLabel}>Geciken</Text>
        </View>
      </View>
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.surface,
    borderRadius: BORDER_RADIUS.lg,
    marginHorizontal: SPACING.xl,
    marginBottom: SPACING.lg,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: Colors.surfaceSecondary,
    overflow: "hidden",
  },
  loadingContainer: {
    alignItems: "center",
    paddingVertical: SPACING.xxl,
    gap: SPACING.md,
  },
  loadingText: {
    fontSize: FONT_SIZES.md,
    fontFamily: "lato-regular",
    color: Colors.textSecondary,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: SPACING.lg,
    backgroundColor: Colors.primaryLight,
  },
  titleContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: BORDER_RADIUS.xl,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: FONT_SIZES.xl,
    fontFamily: "lato-regular",
    fontWeight: "bold",
    color: Colors.textPrimary,
  },
  subtitle: {
    fontSize: FONT_SIZES.sm,
    fontFamily: "lato-regular",
    color: Colors.textSecondary,
    marginTop: 2,
  },
  motivationalContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.background,
    margin: SPACING.lg,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    gap: SPACING.sm,
  },
  motivationalText: {
    flex: 1,
    fontSize: FONT_SIZES.sm,
    fontFamily: "lato-regular",
    color: Colors.primary,
    fontStyle: "italic",
    textAlign: "center",
    lineHeight: 18,
  },
  progressSection: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.md,
  },
  progressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: SPACING.xs,
  },
  progressTitle: {
    fontSize: FONT_SIZES.sm,
    fontFamily: "lato-regular",
    fontWeight: "600",
    color: Colors.textSecondary,
  },
  progressPercentage: {
    fontSize: FONT_SIZES.lg,
    fontFamily: "lato-regular",
    fontWeight: "bold",
    color: Colors.primary,
  },
  goalTitle: {
    fontSize: FONT_SIZES.md,
    fontFamily: "lato-regular",
    fontWeight: "600",
    color: Colors.textPrimary,
    marginBottom: SPACING.sm,
  },
  progressBarContainer: {
    marginBottom: SPACING.md,
  },
  progressBar: {
    height: 8,
    backgroundColor: Colors.background,
    borderRadius: BORDER_RADIUS.sm,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: Colors.primary,
    borderRadius: BORDER_RADIUS.sm,
  },
  emptyProgressSection: {
    alignItems: "center",
    paddingVertical: SPACING.xl,
    gap: SPACING.sm,
  },
  emptyProgressText: {
    fontSize: FONT_SIZES.md,
    fontFamily: "lato-regular",
    color: Colors.textSecondary,
  },
  statsRow: {
    flexDirection: "row",
    backgroundColor: Colors.background,
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.lg,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.sm,
  },
  statItem: {
    flex: 1,
    alignItems: "center",
    gap: 4,
  },
  statDivider: {
    width: 1,
    backgroundColor: Colors.surfaceSecondary,
    marginHorizontal: SPACING.sm,
  },
  statValue: {
    fontSize: FONT_SIZES.lg,
    fontFamily: "lato-regular",
    fontWeight: "bold",
    color: Colors.textPrimary,
  },
  statLabel: {
    fontSize: FONT_SIZES.xs,
    fontFamily: "lato-regular",
    color: Colors.textSecondary,
  },
})
