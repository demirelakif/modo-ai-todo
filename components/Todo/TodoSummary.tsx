"use client"

import { BORDER_RADIUS, FONT_SIZES, SPACING } from "@/constants/AppConstants"
import { Colors } from "@/constants/Colors"
import { useTodoStore } from "@/stores/todoStore"
import FontAwesome from "@expo/vector-icons/FontAwesome"
import type React from "react"
import { useEffect } from "react"
import { StyleSheet, Text, TouchableOpacity, View } from "react-native"

interface TodoSummaryWidgetProps {
  onPress: () => void
}

export const TodoSummaryWidget: React.FC<TodoSummaryWidgetProps> = ({ onPress }) => {
  const { loading, initialized, initializeTodos, getTodoSummary } = useTodoStore()

  useEffect(() => {
    if (!initialized) {
      initializeTodos()
    }
  }, [initialized, initializeTodos])

  const summary = getTodoSummary()

  const getMotivationalMessage = () => {
    if (summary.total === 0) {
      return "Bugün için yeni hedefler belirle! 🎯"
    }
    if (summary.completed === summary.total) {
      return "Harika! Bugünkü tüm görevleri tamamladın! 🎉"
    }
    if (summary.pending > 0) {
      return `${summary.pending} görev daha! Sen yaparsın! 💪`
    }
    return "Devam et, harika gidiyorsun! ⭐"
  }

  const completionPercentage = summary.total > 0 ? (summary.completed / summary.total) * 100 : 0

  if (loading && !initialized) {
    return (
      <TouchableOpacity style={styles.container} onPress={onPress} activeOpacity={0.8}>
        <View style={styles.header}>
          <View style={styles.titleContainer}>
            <View style={styles.iconContainer}>
              <FontAwesome name="check-circle-o" size={20} color={Colors.primary} />
            </View>
            <Text style={styles.title}>Bugünkü Görevler</Text>
          </View>
          <FontAwesome name="chevron-right" size={16} color={Colors.textTertiary} />
        </View>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Yükleniyor...</Text>
        </View>
      </TouchableOpacity>
    )
  }

  return (
    <TouchableOpacity style={styles.container} onPress={onPress} activeOpacity={0.8}>
      <View style={styles.header}>
        <View style={styles.titleContainer}>
          <View style={styles.iconContainer}>
            <FontAwesome name="check-circle-o" size={20} color={Colors.primary} />
          </View>
          <Text style={styles.title}>Bugünkü Görevler</Text>
        </View>
        <FontAwesome name="chevron-right" size={16} color={Colors.textTertiary} />
      </View>

      <Text style={styles.motivationalText}>{getMotivationalMessage()}</Text>

      <View style={styles.statsContainer}>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{summary.total}</Text>
          <Text style={styles.statLabel}>Toplam</Text>
        </View>

        <View style={styles.statItem}>
          <Text style={[styles.statNumber, { color: Colors.success }]}>{summary.completed}</Text>
          <Text style={styles.statLabel}>Tamamlanan</Text>
        </View>

        <View style={styles.statItem}>
          <Text style={[styles.statNumber, { color: Colors.warning }]}>{summary.pending}</Text>
          <Text style={styles.statLabel}>Bekleyen</Text>
        </View>

        <View style={styles.statItem}>
          <Text style={[styles.statNumber, { color: Colors.error }]}>{summary.highPriority}</Text>
          <Text style={styles.statLabel}>Acil</Text>
        </View>
      </View>

      <View style={styles.progressContainer}>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${completionPercentage}%` }]} />
        </View>
        <Text style={styles.progressText}>{Math.round(completionPercentage)}% Tamamlandı</Text>
      </View>
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.surface,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.xl,
    marginHorizontal: SPACING.xl,
    marginBottom: SPACING.lg,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: Colors.surfaceSecondary,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: SPACING.md,
  },
  titleContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: BORDER_RADIUS.xl,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: FONT_SIZES.xl,
    fontFamily: "lato-regular",
    fontWeight: "600",
    color: Colors.textPrimary,
  },
  loadingContainer: {
    alignItems: "center",
    paddingVertical: SPACING.xl,
  },
  loadingText: {
    fontSize: FONT_SIZES.md,
    fontFamily: "lato-regular",
    color: Colors.textSecondary,
  },
  motivationalText: {
    fontSize: FONT_SIZES.md,
    fontFamily: "lato-regular",
    color: Colors.textSecondary,
    marginBottom: SPACING.xl,
    fontStyle: "italic",
    lineHeight: 20,
  },
  statsContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginBottom: SPACING.xl,
  },
  statItem: {
    alignItems: "center",
  },
  statNumber: {
    fontSize: FONT_SIZES.xxxl,
    fontFamily: "lato-regular",
    fontWeight: "bold",
    color: Colors.textPrimary,
  },
  statLabel: {
    fontSize: FONT_SIZES.sm,
    fontFamily: "lato-regular",
    color: Colors.textSecondary,
    marginTop: SPACING.xs,
  },
  progressContainer: {
    alignItems: "center",
  },
  progressBar: {
    width: "100%",
    height: 8,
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
  progressText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: "lato-regular",
    color: Colors.textSecondary,
    fontWeight: "500",
  },
})
