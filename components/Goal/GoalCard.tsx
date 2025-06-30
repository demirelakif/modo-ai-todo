"use client"

import { BORDER_RADIUS, FONT_SIZES, SPACING } from "@/constants/AppConstants"
import { Colors } from "@/constants/Colors"
import type { Goal } from "@/types/goal"
import FontAwesome from "@expo/vector-icons/FontAwesome"
import { useRouter } from "expo-router"
import type React from "react"
import { Alert, StyleSheet, Text, TouchableOpacity, View } from "react-native"

interface GoalCardProps {
  goal: Goal
  onPress: () => void
  onToggle: () => void
  onDelete: () => void
}

const GoalCard: React.FC<GoalCardProps> = ({ goal, onPress, onToggle, onDelete }) => {
  const router = useRouter()
  const isOverdue = goal.dueDate && goal.dueDate < new Date() && !goal.completed

  const getProgressColor = () => {
    if (goal.completed) return Colors.success
    if (goal.progress >= 75) return Colors.primary
    if (goal.progress >= 50) return Colors.warning
    return Colors.error
  }

  const formatDueDate = (date: Date) => {
    const now = new Date()
    const diffTime = date.getTime() - now.getTime()
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

    if (diffDays < 0) return "Süresi geçti"
    if (diffDays === 0) return "Bugün"
    if (diffDays === 1) return "Yarın"
    if (diffDays <= 7) return `${diffDays} gün kaldı`
    return date.toLocaleDateString("tr-TR")
  }

  const handleDelete = () => {
    Alert.alert("Hedef Sil", "Bu hedefi silmek istediğinizden emin misiniz?", [
      { text: "İptal", style: "cancel" },
      {
        text: "Sil",
        style: "destructive",
        onPress: onDelete,
      },
    ])
  }

  const handlePress = () => {
    router.push(`/goal_detail/${goal.id}`)
  }

  return (
    <TouchableOpacity
      style={[styles.container, goal.completed && styles.completedContainer]}
      onPress={handlePress}
      activeOpacity={0.8}
    >
      <View style={styles.header}>
        <View style={styles.titleContainer}>
          <TouchableOpacity onPress={onToggle} style={styles.checkbox} activeOpacity={0.8}>
            {goal.completed ? (
              <FontAwesome name="check-circle" size={24} color={Colors.success} />
            ) : (
              <FontAwesome name="circle-o" size={24} color={Colors.textSecondary} />
            )}
          </TouchableOpacity>
          <View style={styles.titleContent}>
            <Text style={[styles.title, goal.completed && styles.completedText]}>{goal.title}</Text>
            {goal.motivation && (
              <Text style={[styles.motivation, goal.completed && styles.completedText]} numberOfLines={2}>
                💭 {goal.motivation}
              </Text>
            )}
          </View>
        </View>
        <TouchableOpacity onPress={handleDelete} style={styles.deleteButton} activeOpacity={0.8}>
          <FontAwesome name="trash-o" size={16} color={Colors.error} />
        </TouchableOpacity>
      </View>

      {/* Progress Bar */}
      <View style={styles.progressContainer}>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${goal.progress}%`, backgroundColor: getProgressColor() }]} />
        </View>
        <Text style={styles.progressText}>{goal.progress}%</Text>
      </View>

      {/* Footer */}
      <View style={styles.footer}>
        <View style={styles.badges}>
          {goal.reminderEnabled && (
            <View style={styles.badge}>
              <FontAwesome name="bell" size={12} color={Colors.primary} />
              <Text style={styles.badgeText}>Hatırlatma</Text>
            </View>
          )}
          {isOverdue && (
            <View style={[styles.badge, styles.overdueBadge]}>
              <FontAwesome name="exclamation-triangle" size={12} color={Colors.white} />
              <Text style={[styles.badgeText, styles.overdueBadgeText]}>Gecikti</Text>
            </View>
          )}
        </View>
        {goal.dueDate && (
          <Text style={[styles.dueDate, isOverdue && styles.overdueDueDate]}>{formatDueDate(goal.dueDate)}</Text>
        )}
      </View>
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.surface,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: Colors.surfaceSecondary,
  },
  completedContainer: {
    opacity: 0.7,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: SPACING.md,
  },
  titleContainer: {
    flexDirection: "row",
    alignItems: "flex-start",
    flex: 1,
    gap: SPACING.md,
  },
  checkbox: {
    paddingTop: SPACING.xs,
  },
  titleContent: {
    flex: 1,
  },
  title: {
    fontSize: FONT_SIZES.lg,
    fontFamily: "lato-regular",
    fontWeight: "600",
    color: Colors.textPrimary,
    marginBottom: SPACING.xs,
    lineHeight: 22,
  },
  completedText: {
    textDecorationLine: "line-through",
    color: Colors.textTertiary,
  },
  motivation: {
    fontSize: FONT_SIZES.sm,
    fontFamily: "lato-regular",
    color: Colors.textSecondary,
    lineHeight: 18,
    fontStyle: "italic",
  },
  deleteButton: {
    padding: SPACING.xs,
    borderRadius: BORDER_RADIUS.sm,
    backgroundColor: Colors.background,
  },
  progressContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: SPACING.md,
    gap: SPACING.md,
  },
  progressBar: {
    flex: 1,
    height: 8,
    backgroundColor: Colors.background,
    borderRadius: BORDER_RADIUS.sm,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: BORDER_RADIUS.sm,
  },
  progressText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: "lato-regular",
    fontWeight: "600",
    color: Colors.textSecondary,
    minWidth: 35,
    textAlign: "right",
  },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  badges: {
    flexDirection: "row",
    gap: SPACING.sm,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.md,
    gap: SPACING.xs,
  },
  overdueBadge: {
    backgroundColor: Colors.error,
  },
  badgeText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: "lato-regular",
    fontWeight: "500",
    color: Colors.primary,
  },
  overdueBadgeText: {
    color: Colors.white,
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
})

export default GoalCard
