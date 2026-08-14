import { BORDER_RADIUS, FONT_SIZES, SPACING } from "@/constants/AppConstants"
import { Colors } from "@/constants/Colors"
import type { Todo } from "@/types/todo"
import FontAwesome from "@expo/vector-icons/FontAwesome"
import * as Haptics from "expo-haptics"
import type React from "react"
import { Alert, StyleSheet, Text, TouchableOpacity, View } from "react-native"

interface SwipeableTodoItemProps {
  item: Todo
  onToggle: (id: string) => void
  onDelete: (id: string) => void
  onEdit: (todo: Todo) => void
  onToggleSubtask?: (todoId: string, subtaskId: string) => void
  onSnooze?: (todoId: string) => void
}

const priorityLabels = { high: "Yüksek", medium: "Orta", low: "Düşük" }
const recurrenceLabels = {
  none: "",
  daily: "Her gün",
  weekdays: "Hafta içi",
  weekly: "Her hafta",
  monthly: "Her ay",
}

const SwipeableTodoItem: React.FC<SwipeableTodoItemProps> = ({
  item,
  onToggle,
  onDelete,
  onEdit,
  onToggleSubtask,
  onSnooze,
}) => {
  const priorityColor = {
    high: Colors.highPriority,
    medium: Colors.mediumPriority,
    low: Colors.lowPriority,
  }[item.priority]

  const toggle = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft)
    onToggle(item.id)
  }

  const confirmDelete = () => {
    Alert.alert("Görevi sil", `“${item.title}” silinsin mi?`, [
      { text: "İptal", style: "cancel" },
      { text: "Sil", style: "destructive", onPress: () => onDelete(item.id) },
    ])
  }

  return (
    <View style={[styles.card, item.completed && styles.completedCard]}>
      <TouchableOpacity
        style={styles.main}
        onPress={toggle}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: item.completed }}
        accessibilityLabel={`${item.title}. ${item.completed ? "Tamamlandı" : "Tamamlanmadı"}`}
        accessibilityHint="Tamamlandı durumunu değiştirmek için dokunun"
      >
        <View style={[styles.checkbox, item.completed && styles.checkedBox]}>
          {item.completed && <FontAwesome name="check" size={13} color={Colors.white} />}
        </View>
        <View style={styles.content}>
          <Text style={[styles.title, item.completed && styles.completedText]}>
            {item.title}
          </Text>
          {item.description ? (
            <Text style={[styles.description, item.completed && styles.completedText]}>
              {item.description}
            </Text>
          ) : null}
          <View style={styles.metaRow}>
            <View style={[styles.priorityBadge, { backgroundColor: priorityColor }]}>
              <Text style={styles.priorityText}>{priorityLabels[item.priority]}</Text>
            </View>
            <Text style={styles.metaText}>{item.category}</Text>
            {item.durationMinutes ? <Text style={styles.metaText}>{item.durationMinutes} dk</Text> : null}
            {item.recurrence !== "none" ? (
              <Text style={styles.metaText}>↻ {recurrenceLabels[item.recurrence]}</Text>
            ) : null}
          </View>
        </View>
      </TouchableOpacity>

      {item.subtasks.length > 0 && (
        <View style={styles.subtasks}>
          {item.subtasks.map((subtask) => (
            <TouchableOpacity
              key={subtask.id}
              style={styles.subtaskRow}
              onPress={() => onToggleSubtask?.(item.id, subtask.id)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: subtask.completed }}
              accessibilityLabel={subtask.title}
            >
              <FontAwesome
                name={subtask.completed ? "check-square-o" : "square-o"}
                size={16}
                color={subtask.completed ? Colors.success : Colors.textSecondary}
              />
              <Text style={[styles.subtaskText, subtask.completed && styles.completedText]}>
                {subtask.title}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      <View style={styles.actions}>
        {!item.completed && onSnooze && (
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => onSnooze(item.id)}
            accessibilityRole="button"
            accessibilityLabel={`${item.title} görevini yarına ertele`}
          >
            <FontAwesome name="clock-o" size={15} color={Colors.primary} />
            <Text style={styles.actionText}>Yarın</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => onEdit(item)}
          accessibilityRole="button"
          accessibilityLabel={`${item.title} görevini düzenle`}
        >
          <FontAwesome name="pencil" size={15} color={Colors.primary} />
          <Text style={styles.actionText}>Düzenle</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={confirmDelete}
          accessibilityRole="button"
          accessibilityLabel={`${item.title} görevini sil`}
        >
          <FontAwesome name="trash" size={15} color={Colors.error} />
          <Text style={[styles.actionText, styles.deleteText]}>Sil</Text>
        </TouchableOpacity>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderColor: Colors.surfaceSecondary,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    marginBottom: SPACING.md,
    overflow: "hidden",
  },
  completedCard: { opacity: 0.72 },
  main: { flexDirection: "row", gap: SPACING.md, padding: SPACING.lg },
  checkbox: {
    alignItems: "center",
    borderColor: Colors.textTertiary,
    borderRadius: 7,
    borderWidth: 2,
    height: 24,
    justifyContent: "center",
    marginTop: 1,
    width: 24,
  },
  checkedBox: { backgroundColor: Colors.success, borderColor: Colors.success },
  content: { flex: 1 },
  title: { color: Colors.textPrimary, fontSize: FONT_SIZES.lg, fontWeight: "700" },
  description: { color: Colors.textSecondary, fontSize: FONT_SIZES.md, lineHeight: 20, marginTop: SPACING.xs },
  completedText: { textDecorationLine: "line-through", color: Colors.textTertiary },
  metaRow: { alignItems: "center", flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm, marginTop: SPACING.md },
  priorityBadge: { borderRadius: BORDER_RADIUS.sm, paddingHorizontal: SPACING.sm, paddingVertical: 3 },
  priorityText: { color: Colors.white, fontSize: FONT_SIZES.xs, fontWeight: "700" },
  metaText: { color: Colors.textSecondary, fontSize: FONT_SIZES.sm },
  subtasks: { borderTopColor: Colors.surfaceSecondary, borderTopWidth: StyleSheet.hairlineWidth, gap: SPACING.sm, padding: SPACING.lg, paddingTop: SPACING.md },
  subtaskRow: { alignItems: "center", flexDirection: "row", gap: SPACING.sm, minHeight: 32 },
  subtaskText: { color: Colors.textSecondary, flex: 1, fontSize: FONT_SIZES.sm },
  actions: { borderTopColor: Colors.surfaceSecondary, borderTopWidth: StyleSheet.hairlineWidth, flexDirection: "row", justifyContent: "flex-end", padding: SPACING.sm },
  actionButton: { alignItems: "center", flexDirection: "row", gap: SPACING.xs, minHeight: 38, paddingHorizontal: SPACING.md },
  actionText: { color: Colors.primary, fontSize: FONT_SIZES.sm, fontWeight: "600" },
  deleteText: { color: Colors.error },
})

export default SwipeableTodoItem
