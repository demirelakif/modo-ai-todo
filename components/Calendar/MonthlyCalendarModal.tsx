import { BORDER_RADIUS, FONT_SIZES, SPACING } from "@/constants/AppConstants"
import { Colors } from "@/constants/Colors"
import type { CalendarDayStatus } from "@/types/calendar"
import type { Todo } from "@/types/todo"
import { getTodoScheduledStart } from "@/types/todo"
import FontAwesome from "@expo/vector-icons/FontAwesome"
import { useEffect, useState } from "react"
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import CalendarPicker from "./CalendarPicker"

interface MonthlyCalendarModalProps {
  visible: boolean
  selectedDate: Date
  onClose: () => void
  onGoToDate: (date: Date) => void
  getDayStatus: (date: Date) => CalendarDayStatus
  getTodosByDate: (date: Date) => Todo[]
  onPressTodo: (todo: Todo) => void
}

const formatTime = (todo: Todo) => {
  const start = getTodoScheduledStart(todo)
  return start
    ? start.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })
    : "Plansız"
}

export default function MonthlyCalendarModal({
  visible,
  selectedDate,
  onClose,
  onGoToDate,
  getDayStatus,
  getTodosByDate,
  onPressTodo,
}: MonthlyCalendarModalProps) {
  const insets = useSafeAreaInsets()
  const [focusedDate, setFocusedDate] = useState(selectedDate)

  useEffect(() => {
    if (visible) setFocusedDate(selectedDate)
  }, [selectedDate, visible])

  const dayTodos = getTodosByDate(focusedDate)

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <View style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>AYLIK PLAN</Text>
            <Text style={styles.title}>Takvim</Text>
          </View>
          <TouchableOpacity style={styles.closeButton} onPress={onClose} accessibilityLabel="Aylık takvimi kapat">
            <FontAwesome name="times" size={18} color={Colors.textPrimary} />
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <CalendarPicker
            selectedDate={focusedDate}
            onDateSelect={setFocusedDate}
            getDayStatus={getDayStatus}
          />

          <View style={styles.legend}>
            <Legend color={Colors.primary} label="Bekleyen" />
            <Legend color={Colors.success} label="Tamam" />
            <Legend color={Colors.error} label="Geciken" />
            <Legend color={Colors.warning} label="Çakışma" />
          </View>

          <View style={styles.agendaHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.agendaTitle}>
                {focusedDate.toLocaleDateString("tr-TR", { weekday: "long", day: "numeric", month: "long" })}
              </Text>
              <Text style={styles.agendaSubtitle}>{dayTodos.length ? `${dayTodos.length} görev` : "Bu gün boş"}</Text>
            </View>
            <TouchableOpacity
              style={styles.goButton}
              onPress={() => onGoToDate(focusedDate)}
              accessibilityLabel="Seçili güne git"
            >
              <Text style={styles.goButtonText}>Güne git</Text>
              <FontAwesome name="arrow-right" size={13} color={Colors.white} />
            </TouchableOpacity>
          </View>

          <View style={styles.agendaList}>
            {dayTodos.length === 0 ? (
              <View style={styles.emptyState}>
                <FontAwesome name="calendar-o" size={24} color={Colors.textTertiary} />
                <Text style={styles.emptyText}>Planlanmış görev yok</Text>
              </View>
            ) : (
              dayTodos.map((todo) => (
                <TouchableOpacity key={todo.id} style={styles.todoRow} onPress={() => onPressTodo(todo)} activeOpacity={0.75} accessibilityLabel={`${todo.title} görevini düzenle`}>
                  <View style={[styles.todoIndicator, { backgroundColor: todo.completed ? Colors.success : Colors.primary }]} />
                  <View style={styles.todoCopy}>
                    <Text style={[styles.todoTitle, todo.completed && styles.completed]} numberOfLines={1}>{todo.title}</Text>
                    <Text style={styles.todoMeta}>{formatTime(todo)} · {todo.durationMinutes ?? 30} dk</Text>
                  </View>
                  {todo.completed && <FontAwesome name="check-circle" size={17} color={Colors.success} />}
                  {!todo.completed && <FontAwesome name="chevron-right" size={14} color={Colors.textTertiary} />}
                </TouchableOpacity>
              ))
            )}
          </View>
        </ScrollView>
      </View>
    </Modal>
  )
}

function Legend({ color, label }: { color: string; label: string }) {
  return <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: color }]} /><Text style={styles.legendText}>{label}</Text></View>
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: SPACING.xl, paddingVertical: SPACING.lg },
  eyebrow: { color: Colors.primary, fontSize: FONT_SIZES.xs, fontWeight: "800", letterSpacing: 1 },
  title: { color: Colors.textPrimary, fontSize: FONT_SIZES.xxxl, fontWeight: "800", marginTop: 2 },
  closeButton: { width: 40, height: 40, alignItems: "center", justifyContent: "center", borderRadius: BORDER_RADIUS.lg, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
  content: { paddingHorizontal: SPACING.xl, paddingBottom: SPACING.xxxl },
  legend: { flexDirection: "row", flexWrap: "wrap", gap: SPACING.md, paddingVertical: SPACING.md },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 5 },
  legendDot: { width: 7, height: 7, borderRadius: 4 },
  legendText: { color: Colors.textSecondary, fontSize: FONT_SIZES.xs },
  agendaHeader: { flexDirection: "row", alignItems: "center", gap: SPACING.md, marginTop: SPACING.sm, marginBottom: SPACING.md },
  agendaTitle: { color: Colors.textPrimary, fontSize: FONT_SIZES.lg, fontWeight: "800", textTransform: "capitalize" },
  agendaSubtitle: { color: Colors.textSecondary, fontSize: FONT_SIZES.sm, marginTop: 3 },
  goButton: { flexDirection: "row", alignItems: "center", gap: SPACING.sm, backgroundColor: Colors.primary, paddingHorizontal: SPACING.md, minHeight: 38, borderRadius: BORDER_RADIUS.md },
  goButtonText: { color: Colors.white, fontSize: FONT_SIZES.sm, fontWeight: "700" },
  agendaList: { gap: SPACING.sm },
  todoRow: { flexDirection: "row", alignItems: "center", backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: BORDER_RADIUS.md, padding: SPACING.md, gap: SPACING.md },
  todoIndicator: { width: 4, alignSelf: "stretch", borderRadius: 2 },
  todoCopy: { flex: 1, minWidth: 0 },
  todoTitle: { color: Colors.textPrimary, fontSize: FONT_SIZES.md, fontWeight: "700" },
  todoMeta: { color: Colors.textSecondary, fontSize: FONT_SIZES.xs, marginTop: 3 },
  completed: { textDecorationLine: "line-through", color: Colors.textTertiary },
  emptyState: { alignItems: "center", paddingVertical: SPACING.xxxl, borderRadius: BORDER_RADIUS.lg, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
  emptyText: { color: Colors.textSecondary, fontSize: FONT_SIZES.sm, marginTop: SPACING.sm },
})
