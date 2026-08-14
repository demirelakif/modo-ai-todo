import Header from "@/components/Header/Header"
import { BORDER_RADIUS, FONT_SIZES, SPACING } from "@/constants/AppConstants"
import { Colors } from "@/constants/Colors"
import { parseScheduleText } from "@/services/ai/gatewayClient"
import { useScheduleStore } from "@/stores/scheduleStore"
import type { AvailabilityWindow, PlanningIntensity } from "@/types/schedule"
import FontAwesome from "@expo/vector-icons/FontAwesome"
import { router } from "expo-router"
import { useEffect, useState } from "react"
import { Alert, ScrollView, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View } from "react-native"

const DAY_LABELS = ["Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"]
const formatMinute = (minute: number) =>
  `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`

const templates: Record<string, AvailabilityWindow[]> = {
  Çalışan: [
    ...[1, 2, 3, 4, 5].map((weekday) => ({ id: `worker-${weekday}`, weekday, startMinute: 18 * 60, endMinute: 22 * 60 })),
    ...[0, 6].map((weekday) => ({ id: `worker-${weekday}`, weekday, startMinute: 10 * 60, endMinute: 18 * 60 })),
  ],
  Öğrenci: [
    ...[1, 2, 3, 4, 5].map((weekday) => ({ id: `student-${weekday}`, weekday, startMinute: 16 * 60, endMinute: 22 * 60 })),
    ...[0, 6].map((weekday) => ({ id: `student-${weekday}`, weekday, startMinute: 10 * 60, endMinute: 19 * 60 })),
  ],
  Esnek: Array.from({ length: 7 }, (_, weekday) => ({ id: `flex-${weekday}`, weekday, startMinute: 8 * 60, endMinute: 22 * 60 })),
}

export default function ScheduleScreen() {
  const {
    availability,
    commitments,
    preferences,
    initializeSchedule,
    setAvailability,
    addCommitments,
    deleteCommitment,
    setIntensity,
    setCheckIns,
    completeSetup,
  } = useScheduleStore()
  const [routineText, setRoutineText] = useState("")

  useEffect(() => {
    initializeSchedule()
  }, [initializeSchedule])

  const windowFor = (weekday: number) => availability.find((item) => item.weekday === weekday)
  const changeWindow = (weekday: number, field: "startMinute" | "endMinute", delta: number) => {
    const existing = windowFor(weekday)
    if (!existing) return
    const nextValue = Math.max(
      field === "startMinute" ? 0 : existing.startMinute + 60,
      Math.min(field === "endMinute" ? 24 * 60 : existing.endMinute - 60, existing[field] + delta)
    )
    void setAvailability(
      availability.map((item) => (item.weekday === weekday ? { ...item, [field]: nextValue } : item))
    )
  }

  const toggleDay = (weekday: number) => {
    const existing = windowFor(weekday)
    void setAvailability(
      existing
        ? availability.filter((item) => item.weekday !== weekday)
        : [...availability, { id: `custom-${weekday}`, weekday, startMinute: 8 * 60, endMinute: 22 * 60 }]
    )
  }

  const parseRoutine = async () => {
    const result = await parseScheduleText(routineText)
    if (result.commitments.length === 0 && result.unavailableWeekdays.length === 0) {
      Alert.alert("Anlaşılamadı", "Gün ve saat aralığını belirtmeyi dene. Örnek: Hafta içi 9-18 çalışıyorum.")
      return
    }
    await addCommitments(
      result.commitments.map((item, index) => ({
        ...item,
        id: `${Date.now()}-${index}-${Math.random().toString(36).slice(2)}`,
        createdAt: new Date(),
      }))
    )
    if (result.unavailableWeekdays.length > 0) {
      await setAvailability(
        availability.filter((item) => !result.unavailableWeekdays.includes(item.weekday))
      )
    }
    setRoutineText("")
    Alert.alert("Programa eklendi", `${result.commitments.length} meşguliyet oluşturuldu.`)
  }

  const save = async () => {
    await completeSetup()
    router.back()
  }

  return (
    <View style={styles.container}>
      <Header title="Programım" />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.lead}>Modo görevleri yalnızca belirlediğin uygun saatlerde ve meşguliyetlerinin dışında planlar.</Text>

        <Text style={styles.title}>Hızlı başlangıç</Text>
        <View style={styles.rowWrap}>
          {Object.entries(templates).map(([name, value]) => (
            <TouchableOpacity key={name} style={styles.chip} onPress={() => void setAvailability(value)}>
              <Text style={styles.chipText}>{name}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.title}>Planlanabilir saatler</Text>
        <View style={styles.card}>
          {DAY_LABELS.map((label, weekday) => {
            const item = windowFor(weekday)
            return (
              <View key={label} style={styles.dayRow}>
                <TouchableOpacity style={[styles.dayBadge, item && styles.dayBadgeActive]} onPress={() => toggleDay(weekday)}>
                  <Text style={[styles.dayText, item && styles.dayTextActive]}>{label}</Text>
                </TouchableOpacity>
                {item ? (
                  <View style={styles.timeEditor}>
                    <TouchableOpacity onPress={() => changeWindow(weekday, "startMinute", -60)}><Text style={styles.step}>−</Text></TouchableOpacity>
                    <Text style={styles.time}>{formatMinute(item.startMinute)}</Text>
                    <TouchableOpacity onPress={() => changeWindow(weekday, "startMinute", 60)}><Text style={styles.step}>+</Text></TouchableOpacity>
                    <Text style={styles.dash}>–</Text>
                    <TouchableOpacity onPress={() => changeWindow(weekday, "endMinute", -60)}><Text style={styles.step}>−</Text></TouchableOpacity>
                    <Text style={styles.time}>{formatMinute(item.endMinute)}</Text>
                    <TouchableOpacity onPress={() => changeWindow(weekday, "endMinute", 60)}><Text style={styles.step}>+</Text></TouchableOpacity>
                  </View>
                ) : <Text style={styles.closed}>Plan yok</Text>}
              </View>
            )
          })}
        </View>

        <Text style={styles.title}>Rutinlerini kısaca yaz</Text>
        <TextInput
          style={styles.input}
          value={routineText}
          onChangeText={setRoutineText}
          placeholder="Hafta içi 9-18 çalışıyorum. Pazartesi ve çarşamba 19-20 spor yapıyorum."
          placeholderTextColor={Colors.textTertiary}
          multiline
        />
        <TouchableOpacity style={styles.secondaryButton} onPress={() => void parseRoutine()}>
          <FontAwesome name="magic" size={16} color={Colors.primary} />
          <Text style={styles.secondaryButtonText}>Programı yorumla</Text>
        </TouchableOpacity>

        {commitments.length > 0 && (
          <View style={styles.card}>
            {commitments.map((item) => (
              <View key={item.id} style={styles.commitmentRow}>
                <View style={styles.commitmentText}>
                  <Text style={styles.commitmentTitle}>{item.title}</Text>
                  <Text style={styles.muted}>{formatMinute(item.startMinute)}–{formatMinute(item.endMinute)} · {item.recurrence === "none" ? item.dateKey : item.recurrence === "daily" ? "Her gün" : item.weekdays.map((day) => DAY_LABELS[day]).join(", ")}</Text>
                </View>
                <TouchableOpacity onPress={() => void deleteCommitment(item.id)} accessibilityLabel={`${item.title} meşguliyetini sil`}>
                  <FontAwesome name="trash-o" size={20} color={Colors.error} />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        <Text style={styles.title}>Plan yoğunluğu</Text>
        <View style={styles.rowWrap}>
          {(["relaxed", "balanced", "intense"] as PlanningIntensity[]).map((value) => (
            <TouchableOpacity key={value} style={[styles.chip, preferences.intensity === value && styles.chipActive]} onPress={() => void setIntensity(value)}>
              <Text style={[styles.chipText, preferences.intensity === value && styles.chipTextActive]}>
                {{ relaxed: "Rahat · %60", balanced: "Dengeli · %75", intense: "Yoğun · %90" }[value]}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.switchRow}>
          <View style={styles.switchCopy}><Text style={styles.commitmentTitle}>Sabah kontrolü</Text><Text style={styles.muted}>Günün planında değişiklik olup olmadığını sorar.</Text></View>
          <Switch style={styles.nativeSwitch} value={preferences.morningCheckIn} onValueChange={(value) => void setCheckIns(value, preferences.eveningCheckIn)} />
        </View>
        <View style={styles.switchRow}>
          <View style={styles.switchCopy}><Text style={styles.commitmentTitle}>Akşam kontrolü</Text><Text style={styles.muted}>Yalnızca tamamlanmamış görev varsa gösterir.</Text></View>
          <Switch style={styles.nativeSwitch} value={preferences.eveningCheckIn} onValueChange={(value) => void setCheckIns(preferences.morningCheckIn, value)} />
        </View>

        <TouchableOpacity style={styles.saveButton} onPress={() => void save()}>
          <Text style={styles.saveText}>Programı kaydet</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: SPACING.xl, paddingBottom: 64, gap: SPACING.md },
  lead: { color: Colors.textSecondary, fontSize: FONT_SIZES.md, lineHeight: 21 },
  title: { color: Colors.textPrimary, fontSize: FONT_SIZES.lg, fontWeight: "700", marginTop: SPACING.md },
  rowWrap: { flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm },
  chip: { borderWidth: 1, borderColor: Colors.surfaceSecondary, backgroundColor: Colors.surface, paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, borderRadius: BORDER_RADIUS.xl },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { color: Colors.textSecondary, fontWeight: "600" },
  chipTextActive: { color: Colors.white },
  card: { backgroundColor: Colors.surface, borderRadius: BORDER_RADIUS.lg, padding: SPACING.md, gap: SPACING.sm, borderWidth: 1, borderColor: Colors.border },
  dayRow: { minHeight: 46, flexDirection: "row", alignItems: "center", borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: Colors.border },
  dayBadge: { width: 42, paddingVertical: SPACING.sm, alignItems: "center", borderRadius: BORDER_RADIUS.md, backgroundColor: Colors.surfaceSecondary },
  dayBadgeActive: { backgroundColor: Colors.primary },
  dayText: { color: Colors.textSecondary, fontWeight: "700" },
  dayTextActive: { color: Colors.white },
  timeEditor: { flex: 1, flexDirection: "row", justifyContent: "flex-end", alignItems: "center", gap: 6 },
  step: { color: Colors.primary, fontSize: FONT_SIZES.xl, fontWeight: "700", padding: 6 },
  time: { color: Colors.textPrimary, fontVariant: ["tabular-nums"], minWidth: 40, textAlign: "center" },
  dash: { color: Colors.textTertiary },
  closed: { color: Colors.textTertiary, marginLeft: "auto" },
  input: { minHeight: 96, backgroundColor: Colors.surface, color: Colors.textPrimary, borderRadius: BORDER_RADIUS.lg, padding: SPACING.lg, textAlignVertical: "top", borderWidth: 1, borderColor: Colors.border },
  secondaryButton: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: SPACING.sm, padding: SPACING.md, borderRadius: BORDER_RADIUS.md, backgroundColor: Colors.primaryLight },
  secondaryButtonText: { color: Colors.primary, fontWeight: "700" },
  commitmentRow: { flexDirection: "row", alignItems: "center", gap: SPACING.md, paddingVertical: SPACING.sm },
  commitmentText: { flex: 1 },
  commitmentTitle: { color: Colors.textPrimary, fontWeight: "700" },
  muted: { color: Colors.textSecondary, fontSize: FONT_SIZES.sm, marginTop: 3 },
  switchRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: SPACING.md, backgroundColor: Colors.surface, padding: SPACING.lg, borderRadius: BORDER_RADIUS.lg, borderWidth: 1, borderColor: Colors.border },
  switchCopy: { flex: 1, minWidth: 0 },
  nativeSwitch: { flexShrink: 0 },
  saveButton: { backgroundColor: Colors.primary, borderRadius: BORDER_RADIUS.lg, padding: SPACING.lg, alignItems: "center", marginTop: SPACING.lg },
  saveText: { color: Colors.white, fontWeight: "800", fontSize: FONT_SIZES.lg },
})
