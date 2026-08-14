import Header from "@/components/Header/Header"
import { BORDER_RADIUS, FONT_SIZES, SPACING } from "@/constants/AppConstants"
import { Colors } from "@/constants/Colors"
import { requestNotificationPermissions } from "@/services/notificationService"
import { clearSchedule, clearTodos, normalizeSchedulePayload, normalizeTodosPayload } from "@/services/storageService"
import { normalizeGoalsPayload, useGoalStore } from "@/stores/goalStore"
import { useScheduleStore } from "@/stores/scheduleStore"
import { useTodoStore } from "@/stores/todoStore"
import FontAwesome from "@expo/vector-icons/FontAwesome"
import AsyncStorage from "@react-native-async-storage/async-storage"
import * as Clipboard from "expo-clipboard"
import { router } from "expo-router"
import React, { useMemo } from "react"
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native"
import { TODO_RECURRENCES } from "@/types/todo"

const RECURRENCE_LABELS: Record<(typeof TODO_RECURRENCES)[number], string> = {
  none: "Tekrarsız",
  daily: "Her gün",
  weekdays: "Hafta içi",
  weekly: "Her hafta",
  monthly: "Her ay",
}

const SettingRow = ({
  icon,
  title,
  subtitle,
  onPress,
  destructive = false,
}: {
  icon: React.ComponentProps<typeof FontAwesome>["name"]
  title: string
  subtitle: string
  onPress: () => void
  destructive?: boolean
}) => (
  <TouchableOpacity
    style={styles.row}
    onPress={onPress}
    accessibilityRole="button"
    accessibilityLabel={`${title}. ${subtitle}`}
  >
    <FontAwesome
      name={icon}
      size={20}
      color={destructive ? Colors.error : Colors.primary}
    />
    <View style={styles.rowText}>
      <Text style={[styles.rowTitle, destructive && styles.destructive]}>{title}</Text>
      <Text style={styles.rowSubtitle}>{subtitle}</Text>
    </View>
    <FontAwesome name="chevron-right" size={14} color={Colors.textTertiary} />
  </TouchableOpacity>
)

export default function SettingsScreen() {
  const todos = useTodoStore((state) => state.todos)
  const goals = useGoalStore((state) => state.goals)
  const replaceTodos = useTodoStore((state) => state.replaceTodos)
  const updateTodo = useTodoStore((state) => state.updateTodo)
  const deleteTodo = useTodoStore((state) => state.deleteTodo)
  const replaceGoals = useGoalStore((state) => state.replaceGoals)
  const availability = useScheduleStore((state) => state.availability)
  const commitments = useScheduleStore((state) => state.commitments)
  const preferences = useScheduleStore((state) => state.preferences)
  const schedule = useMemo(
    () => ({ availability, commitments, preferences }),
    [availability, commitments, preferences]
  )
  const replaceSchedule = useScheduleStore((state) => state.replaceSchedule)
  const resetSchedule = useScheduleStore((state) => state.resetSchedule)
  const recurringTodos = useMemo(
    () => todos.filter((todo) => todo.recurrence !== "none" && !todo.recurrenceParentId),
    [todos]
  )

  const deleteSeries = (todoId: string, title: string) => {
    Alert.alert("Tekrar serisini sil", `“${title}” ve bu seriden oluşturulan görevler silinsin mi?`, [
      { text: "İptal", style: "cancel" },
      { text: "Seriyi sil", style: "destructive", onPress: async () => {
        const allTodos = useTodoStore.getState().todos
        const ids = new Set([todoId])
        let foundChild = true
        while (foundChild) {
          foundChild = false
          allTodos.forEach((todo) => {
            if (todo.recurrenceParentId && ids.has(todo.recurrenceParentId) && !ids.has(todo.id)) {
              ids.add(todo.id)
              foundChild = true
            }
          })
        }
        for (const id of ids) await deleteTodo(id)
      } },
    ])
  }

  const copyBackup = async () => {
    await Clipboard.setStringAsync(
      JSON.stringify({ version: 3, exportedAt: new Date().toISOString(), todos, goals, schedule })
    )
    Alert.alert("Yedek kopyalandı", "Görev ve hedeflerin panoya JSON olarak kopyalandı.")
  }

  const importBackup = async () => {
    try {
      const value = await Clipboard.getStringAsync()
      const payload = JSON.parse(value) as { todos?: unknown; goals?: unknown; schedule?: unknown }
      const importedTodos = normalizeTodosPayload(payload.todos)
      const importedGoals = normalizeGoalsPayload(payload.goals)
      const importedSchedule = normalizeSchedulePayload(payload.schedule)
      if (importedTodos.length === 0 && importedGoals.length === 0 && !importedSchedule) {
        throw new Error("empty")
      }
      Alert.alert(
        "Yedeği içe aktar",
        `${importedTodos.length} görev ve ${importedGoals.length} hedef mevcut verilerin yerini alacak.`,
        [
          { text: "İptal", style: "cancel" },
          {
            text: "İçe aktar",
            onPress: async () => {
              await Promise.all([
                replaceTodos(importedTodos),
                replaceGoals(importedGoals),
                ...(importedSchedule ? [replaceSchedule(importedSchedule)] : []),
              ])
              Alert.alert("Yedek yüklendi")
            },
          },
        ]
      )
    } catch {
      Alert.alert("Geçersiz yedek", "Panoda Modo tarafından oluşturulmuş geçerli bir JSON yedeği bulunamadı.")
    }
  }

  const deleteLocalData = () => {
    Alert.alert(
      "Yerel verileri sil",
      "Tüm görevler, hedefler ve ayarlar bu cihazdan kalıcı olarak silinecek.",
      [
        { text: "İptal", style: "cancel" },
        {
          text: "Sil",
          style: "destructive",
          onPress: async () => {
            await clearTodos()
            await clearSchedule()
            await AsyncStorage.multiRemove([
              "goals",
              "achievements",
              "goalNotificationIds:v2",
              "todoNotificationIds:v2",
            ])
            await Promise.all([replaceTodos([]), replaceGoals([]), resetSchedule()])
            Alert.alert("Veriler silindi")
          },
        },
      ]
    )
  }

  return (
    <View style={styles.container}>
      <Header title="Ayarlar" showBackButton={false} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.sectionTitle}>Uygulama</Text>
        <View style={styles.card}>
          <SettingRow
            icon="calendar"
            title="Programım"
            subtitle="Uygun saatlerini, rutinlerini ve plan yoğunluğunu düzenle"
            onPress={() => router.push("/schedule" as never)}
          />
          <SettingRow
            icon="bell-o"
            title="Bildirim izni"
            subtitle="İzni yalnızca hatırlatma kullanmak istediğinde aç"
            onPress={() => requestNotificationPermissions(true)}
          />
          <SettingRow
            icon="copy"
            title="Yerel yedeği kopyala"
            subtitle="Görev ve hedeflerini JSON olarak dışa aktar"
            onPress={copyBackup}
          />
          <SettingRow
            icon="paste"
            title="Panodan yedek yükle"
            subtitle="Daha önce dışa aktarılan Modo JSON yedeğini içe aktar"
            onPress={importBackup}
          />
        </View>

        <Text style={styles.sectionTitle}>Tekrar Eden Görevler</Text>
        <View style={styles.infoCard}>
          <FontAwesome name="repeat" size={20} color={Colors.primary} />
          <Text style={styles.infoText}>Tekrar eden bir görevin sonraki örneği mevcut görev tamamlandığında oluşur. Buradan seriyi duraklatabilir, yeniden açabilir veya tamamen silebilirsin.</Text>
        </View>
        <View style={styles.card}>
          {recurringTodos.length === 0 ? (
            <View style={styles.emptyRecurring}><Text style={styles.rowSubtitle}>Aktif bir tekrar serisi bulunmuyor.</Text></View>
          ) : recurringTodos.map((todo) => (
            <View key={todo.id} style={styles.recurringRow}>
              <View style={styles.rowText}>
                <Text style={styles.rowTitle} numberOfLines={1}>{todo.title}</Text>
                <Text style={styles.rowSubtitle}>{RECURRENCE_LABELS[todo.recurrence]} · {todo.recurrencePaused ? "Duraklatıldı" : "Aktif"}</Text>
              </View>
              <TouchableOpacity style={styles.seriesAction} onPress={() => void updateTodo(todo.id, { recurrencePaused: !todo.recurrencePaused })} accessibilityLabel={todo.recurrencePaused ? "Tekrarı aç" : "Tekrarı duraklat"}>
                <FontAwesome name={todo.recurrencePaused ? "play" : "pause"} size={15} color={Colors.primary} />
              </TouchableOpacity>
              <TouchableOpacity style={[styles.seriesAction, styles.deleteSeriesAction]} onPress={() => deleteSeries(todo.id, todo.title)} accessibilityLabel="Tekrar serisini sil">
                <FontAwesome name="trash-o" size={16} color={Colors.error} />
              </TouchableOpacity>
            </View>
          ))}
        </View>

        <Text style={styles.sectionTitle}>Gizlilik</Text>
        <View style={styles.infoCard}>
          <FontAwesome name="shield" size={20} color={Colors.success} />
          <Text style={styles.infoText}>
            Görev içerikleri analitik servisine gönderilmez. AI özelliği yalnızca
            yazdığın metni yapılandırmak için gateway üzerinden işler.
          </Text>
        </View>

        <View style={styles.card}>
          <SettingRow
            icon="trash"
            title="Yerel verileri sil"
            subtitle="Bu cihazdaki tüm Modo verilerini kaldır"
            onPress={deleteLocalData}
            destructive
          />
        </View>
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: SPACING.xl, gap: SPACING.lg, paddingBottom: SPACING.huge },
  sectionTitle: {
    color: Colors.textSecondary,
    fontSize: FONT_SIZES.sm,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginTop: SPACING.md,
  },
  card: { backgroundColor: Colors.surface, borderRadius: BORDER_RADIUS.lg, overflow: "hidden", borderWidth: 1, borderColor: Colors.border },
  row: {
    minHeight: 72,
    padding: SPACING.lg,
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    borderBottomColor: Colors.border,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowText: { flex: 1 },
  rowTitle: { color: Colors.textPrimary, fontSize: FONT_SIZES.lg, fontWeight: "600" },
  rowSubtitle: { color: Colors.textSecondary, fontSize: FONT_SIZES.sm, marginTop: SPACING.xs },
  destructive: { color: Colors.error },
  infoCard: { flexDirection: "row", gap: SPACING.md, padding: SPACING.lg, backgroundColor: Colors.surface, borderRadius: BORDER_RADIUS.lg, borderWidth: 1, borderColor: Colors.border },
  infoText: { flex: 1, color: Colors.textSecondary, fontSize: FONT_SIZES.md, lineHeight: 20 },
  recurringRow: { minHeight: 72, padding: SPACING.md, flexDirection: "row", alignItems: "center", gap: SPACING.sm, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: Colors.border },
  seriesAction: { width: 38, height: 38, alignItems: "center", justifyContent: "center", borderRadius: BORDER_RADIUS.md, backgroundColor: Colors.primaryLight },
  deleteSeriesAction: { backgroundColor: "#FDECEC" },
  emptyRecurring: { padding: SPACING.lg, alignItems: "center" },
})
