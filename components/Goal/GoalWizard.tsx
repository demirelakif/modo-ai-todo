"use client"

import CalendarPicker from "@/components/Calendar/CalendarPicker"
import { BORDER_RADIUS, FONT_SIZES, SPACING } from "@/constants/AppConstants"
import { Colors } from "@/constants/Colors"
import { generateGoalTodosWithTimeline, type GoalGenerationResult } from "@/services/goalAiService"
import { useGoalStore } from "@/stores/goalStore"
import { useScheduleStore } from "@/stores/scheduleStore"
import { useTodoStore } from "@/stores/todoStore"
import type { Goal, Milestone } from "@/types/goal"
import type { Todo } from "@/types/todo"
import { parseLocalDate } from "@/utils/dateUtils"
import { dateAtMinute, getFreeSlots } from "@/utils/planningEngine"
import FontAwesome from "@expo/vector-icons/FontAwesome"
import { BottomSheetScrollView, BottomSheetTextInput } from "@gorhom/bottom-sheet"
import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react"
import { Alert, Keyboard, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native"

const SheetTextInput = Platform.OS === "web" ? TextInput : BottomSheetTextInput
const TOTAL_STEPS = 5
const DAY_NAMES = ["Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"]

export interface GoalWizardState {
  currentStep: number
  totalSteps: number
  canGoNext: boolean
  canGoBack: boolean
  isLoading: boolean
  isLastStep: boolean
}

interface GoalWizardProps {
  onClose: () => void
  onStateChange?: (state: GoalWizardState) => void
}

export interface GoalWizardRef {
  handleNext: () => void
  handlePrevious: () => void
  handleFinish: () => void
}

const milestonesFor = (count: number): Milestone[] => {
  const values = count >= 8 ? [25, 50, 75, 100] : count >= 4 ? [25, 50, 100] : [50, 100]
  return values.map((percentage) => ({
    percentage,
    title: percentage === 100 ? "Hedef tamamlandı" : `%${percentage} ilerleme`,
    description: percentage === 100 ? "Planın tüm adımlarını tamamladın." : "Planında önemli bir eşiği geçtin.",
    icon: percentage === 100 ? "trophy" : percentage >= 75 ? "rocket" : "star",
  }))
}

const GoalWizard = forwardRef<GoalWizardRef, GoalWizardProps>(({ onClose, onStateChange }, ref) => {
  const [currentStep, setCurrentStep] = useState(1)
  const [goalTitle, setGoalTitle] = useState("")
  const [motivation, setMotivation] = useState("")
  const [dueDate, setDueDate] = useState<Date | null>(null)
  const [restDays, setRestDays] = useState<number[]>([])
  const [dailyMinutes, setDailyMinutes] = useState(45)
  const [maxTasksPerDay, setMaxTasksPerDay] = useState(2)
  const [reminderEnabled, setReminderEnabled] = useState(false)
  const [planResult, setPlanResult] = useState<GoalGenerationResult>()
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const scrollRef = useRef<React.ElementRef<typeof BottomSheetScrollView>>(null)

  const addGoal = useGoalStore((state) => state.addGoal)
  const todos = useTodoStore((state) => state.todos)
  const addTodos = useTodoStore((state) => state.addTodos)
  const availability = useScheduleStore((state) => state.availability)
  const commitments = useScheduleStore((state) => state.commitments)
  const preferences = useScheduleStore((state) => state.preferences)
  const schedule = useMemo(() => ({ availability, commitments, preferences }), [availability, commitments, preferences])

  const suggestedTodos = useMemo(() => planResult?.tasks ?? [], [planResult])
  const canGoNext = useMemo(() => {
    if (loading || submitting) return false
    if (currentStep === 1) return goalTitle.trim().length >= 3 && motivation.trim().length >= 3
    if (currentStep === 2) return Boolean(dueDate)
    if (currentStep === 4) return suggestedTodos.length > 0
    return true
  }, [currentStep, dueDate, goalTitle, loading, motivation, submitting, suggestedTodos.length])

  const dismissKeyboard = () => {
    if (Platform.OS !== "web") Keyboard.dismiss()
  }

  const generatePlan = useCallback(async () => {
    if (!dueDate) return
    setCurrentStep(4)
    requestAnimationFrame(() => scrollRef.current?.scrollTo({ y: 0, animated: false }))
    setLoading(true)
    try {
      const result = await generateGoalTodosWithTimeline(goalTitle.trim(), motivation.trim(), dueDate, restDays, dailyMinutes, maxTasksPerDay)
      setPlanResult(result)
    } finally {
      setLoading(false)
    }
  }, [dailyMinutes, dueDate, goalTitle, maxTasksPerDay, motivation, restDays])

  const handleNext = useCallback(() => {
    if (!canGoNext) {
      if (currentStep === 1) Alert.alert("Eksik bilgi", "Hedefi ve nedenini kısaca yazmalısın.")
      if (currentStep === 2) Alert.alert("Tarih gerekli", "Hedef için bir bitiş tarihi seçmelisin.")
      return
    }
    dismissKeyboard()
    if (currentStep === 3) {
      void generatePlan()
      return
    }
    if (currentStep < TOTAL_STEPS) setCurrentStep((step) => step + 1)
  }, [canGoNext, currentStep, generatePlan])

  const handlePrevious = useCallback(() => {
    if (!loading && !submitting && currentStep > 1) {
      dismissKeyboard()
      setCurrentStep((step) => step - 1)
    }
  }, [currentStep, loading, submitting])

  const removeSuggestedTodo = (index: number) => {
    if (!planResult) return
    setPlanResult({ ...planResult, tasks: planResult.tasks.filter((_, itemIndex) => itemIndex !== index) })
  }

  const handleFinish = useCallback(async () => {
    if (!dueDate || suggestedTodos.length === 0 || submitting) return
    setSubmitting(true)
    try {
      const goalId = `${Date.now()}-${Math.random().toString(36).slice(2)}`
      const newGoal: Goal = {
        id: goalId,
        title: goalTitle.trim(),
        motivation: motivation.trim(),
        dueDate,
        completed: false,
        createdAt: new Date(),
        progress: 0,
        reminderEnabled,
        reminderTime: reminderEnabled ? "09:00" : undefined,
        category: "personal",
        milestones: milestonesFor(suggestedTodos.length),
        totalTodos: suggestedTodos.length,
        completedTodos: 0,
        restDays,
      }
      const createdAt = new Date()
      const draftTodos: Todo[] = suggestedTodos.map((item, index) => ({
        id: `${Date.now()}-${index}-${Math.random().toString(36).slice(2)}`,
        title: item.title,
        description: item.description,
        priority: item.priority,
        category: item.category,
        completed: false,
        createdAt,
        deadlineAt: new Date(`${item.scheduledDate}T23:59:59`),
        durationMinutes: item.durationMinutes ?? Math.min(45, dailyMinutes),
        scheduleType: "flexible",
        planningStatus: "inbox",
        locked: false,
        recurrence: item.recurrence,
        reminderOffsetsMinutes: item.reminderOffsetsMinutes,
        subtasks: item.subtasks.map((subtask, subtaskIndex) => ({ id: `${Date.now()}-${index}-${subtaskIndex}`, title: subtask.title, completed: false })),
        goalId,
      }))
      const simulated = [...todos]
      let placedCount = 0
      const todosToAdd = draftTodos.map((todo, index) => {
        const targetDate = parseLocalDate(suggestedTodos[index].scheduledDate)
        if (!targetDate) return todo
        const duration = todo.durationMinutes ?? 30
        const slot = getFreeSlots(targetDate, schedule, simulated, todo.id).find((item) => item.endMinute - item.startMinute >= duration)
        if (!slot) {
          simulated.push(todo)
          return todo
        }
        const start = dateAtMinute(targetDate, slot.startMinute)
        const planned = { ...todo, dueDate: start, scheduledStartAt: start, planningStatus: "planned" as const }
        simulated.push(planned)
        placedCount += 1
        return planned
      })
      await addGoal(newGoal)
      await addTodos(todosToAdd)
      Alert.alert("Hedef hazır 🎯", `${suggestedTodos.length} görev oluşturuldu; ${placedCount} görev önerilen günlerde boş saatlerine yerleştirildi.`)
      onClose()
    } catch (error) {
      console.error("Hedef oluşturma hatası:", error)
      Alert.alert("Hedef oluşturulamadı", "Bilgilerin korundu. Bağlantını kontrol edip tekrar deneyebilirsin.")
    } finally {
      setSubmitting(false)
    }
  }, [addGoal, addTodos, dailyMinutes, dueDate, goalTitle, motivation, onClose, reminderEnabled, restDays, schedule, submitting, suggestedTodos, todos])

  useEffect(() => {
    onStateChange?.({ currentStep, totalSteps: TOTAL_STEPS, canGoNext, canGoBack: currentStep > 1 && !loading && !submitting, isLoading: loading || submitting, isLastStep: currentStep === TOTAL_STEPS })
  }, [canGoNext, currentStep, loading, onStateChange, submitting])

  useImperativeHandle(ref, () => ({ handleNext, handlePrevious, handleFinish }), [handleFinish, handleNext, handlePrevious])

  return (
    <View style={styles.container}>
      <View style={styles.progressHeader}>
        <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${(currentStep / TOTAL_STEPS) * 100}%` }]} /></View>
        <Text style={styles.progressText}>{currentStep}/{TOTAL_STEPS}</Text>
      </View>
      <BottomSheetScrollView ref={scrollRef} style={styles.scroll} contentContainerStyle={[styles.scrollContent, { flexGrow: 1, paddingBottom: 220 }]} showsVerticalScrollIndicator keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" nestedScrollEnabled>
        {currentStep === 1 && (
          <Step icon="bullseye" title="Hedefini netleştir" description="Ne yapmak istediğini ve bunun senin için neden önemli olduğunu yaz.">
            <Field label="Hedef"><SheetTextInput style={styles.input} value={goalTitle} onChangeText={setGoalTitle} placeholder="Örnek: B2 seviyesinde İngilizceye ulaş" placeholderTextColor={Colors.textTertiary} returnKeyType="next" /></Field>
            <Field label="Neden önemli?"><SheetTextInput style={[styles.input, styles.multiline]} value={motivation} onChangeText={setMotivation} placeholder="Bu hedefin hayatında neyi değiştirmesini istiyorsun?" placeholderTextColor={Colors.textTertiary} multiline textAlignVertical="top" /></Field>
          </Step>
        )}
        {currentStep === 2 && <Step icon="calendar" title="Gerçekçi bir son gün seç" description="Plan bu tarihe kadar boş günlerine dağıtılacak."><CalendarPicker selectedDate={dueDate} onDateSelect={setDueDate} minDate={new Date(Date.now() + 86_400_000)} maxDate={new Date(Date.now() + 365 * 86_400_000)} /></Step>}
        {currentStep === 3 && (
          <Step icon="sliders" title="Temponu ayarla" description="Modo görev sayısını kapasiten ve dinlenme günlerine göre sınırlasın.">
            <Text style={styles.label}>Dinlenme günleri</Text>
            <View style={styles.dayRow}>{DAY_NAMES.map((day, index) => <Choice key={day} label={day} selected={restDays.includes(index)} onPress={() => setRestDays((days) => days.includes(index) ? days.filter((value) => value !== index) : [...days, index])} compact />)}</View>
            <Text style={styles.label}>Günlük süre</Text><View style={styles.choiceRow}>{[30, 45, 60, 90].map((minutes) => <Choice key={minutes} label={`${minutes} dk`} selected={dailyMinutes === minutes} onPress={() => setDailyMinutes(minutes)} />)}</View>
            <Text style={styles.label}>Günde en fazla görev</Text><View style={styles.choiceRow}>{[1, 2, 3].map((count) => <Choice key={count} label={`${count} görev`} selected={maxTasksPerDay === count} onPress={() => setMaxTasksPerDay(count)} />)}</View>
            <View style={styles.infoCard}><FontAwesome name="magic" size={16} color={Colors.primary} /><Text style={styles.infoText}>Bir sonraki adımda AI planı hazırlayacak; kaydetmeden önce görevleri inceleyebilirsin.</Text></View>
          </Step>
        )}
        {currentStep === 4 && (
          <Step icon="magic" title={loading ? "Plan hazırlanıyor" : "Planını incele"} description={loading ? "Hedef, süre ve dinlenme günlerin birlikte değerlendiriliyor." : "Gereksiz gördüğün görevleri plandan çıkarabilirsin."}>
            {loading ? <LoadingCard /> : <>
              <View style={styles.planSummary}><View><Text style={styles.planCount}>{suggestedTodos.length} görev</Text><Text style={styles.planMeta}>{suggestedTodos.reduce((sum, todo) => sum + (todo.durationMinutes ?? 30), 0)} dakika toplam</Text></View><View style={[styles.sourceBadge, planResult?.source === "local" && styles.localBadge]}><Text style={styles.sourceText}>{planResult?.source === "gateway" ? "AI planı" : "Cihaz planı"}</Text></View></View>
              {planResult?.source === "local" && <View style={styles.warningCard}><FontAwesome name="exclamation-circle" size={15} color={Colors.warning} /><Text style={styles.warningText}>AI gateway’e ulaşılamadı. Bu plan cihazdaki temel kurallarla hazırlandı.</Text></View>}
              <View style={styles.taskList}>{suggestedTodos.map((todo, index) => <View key={`${todo.title}-${index}`} style={styles.taskCard}><View style={styles.taskIndex}><Text style={styles.taskIndexText}>{index + 1}</Text></View><View style={styles.taskCopy}><Text style={styles.taskTitle}>{todo.title}</Text><Text style={styles.taskDescription} numberOfLines={2}>{todo.description || `${todo.durationMinutes ?? 30} dakikalık odak bloğu`}</Text><Text style={styles.taskMeta}>{new Date(`${todo.scheduledDate}T12:00:00`).toLocaleDateString("tr-TR", { day: "numeric", month: "short" })} · {todo.durationMinutes ?? 30} dk · {todo.phase}</Text></View><TouchableOpacity onPress={() => removeSuggestedTodo(index)} accessibilityLabel={`${todo.title} görevini çıkar`}><FontAwesome name="times" size={15} color={Colors.textTertiary} /></TouchableOpacity></View>)}</View>
              <TouchableOpacity style={styles.regenerateButton} onPress={() => void generatePlan()}><FontAwesome name="refresh" size={14} color={Colors.primary} /><Text style={styles.regenerateText}>Planı yeniden oluştur</Text></TouchableOpacity>
            </>}
          </Step>
        )}
        {currentStep === 5 && (
          <Step icon="check-circle" title="Son kontrol" description="Planın hazır. İstersen hedef için günlük bir hatırlatma aç.">
            <View style={styles.goalSummaryCard}><Text style={styles.goalSummaryTitle}>{goalTitle}</Text><Text style={styles.goalSummaryMeta}>{suggestedTodos.length} görev · {dueDate?.toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" })}</Text></View>
            <Text style={styles.label}>Günlük hatırlatma</Text><View style={styles.reminderRow}><Choice label="09:00'da hatırlat" selected={reminderEnabled} onPress={() => setReminderEnabled(true)} /><Choice label="Hatırlatma yok" selected={!reminderEnabled} onPress={() => setReminderEnabled(false)} /></View>
          </Step>
        )}
      </BottomSheetScrollView>
    </View>
  )
})

GoalWizard.displayName = "GoalWizard"

function Step({ icon, title, description, children }: { icon: React.ComponentProps<typeof FontAwesome>["name"]; title: string; description: string; children: React.ReactNode }) {
  return <View style={styles.step}><View style={styles.stepHeading}><View style={styles.iconBox}><FontAwesome name={icon} size={18} color={Colors.primary} /></View><View style={styles.headingCopy}><Text style={styles.stepTitle}>{title}</Text><Text style={styles.stepDescription}>{description}</Text></View></View>{children}</View>
}
function Field({ label, children }: { label: string; children: React.ReactNode }) { return <View style={styles.field}><Text style={styles.label}>{label}</Text>{children}</View> }
function Choice({ label, selected, onPress, compact = false }: { label: string; selected: boolean; onPress: () => void; compact?: boolean }) { return <TouchableOpacity style={[styles.choice, compact && styles.compactChoice, selected && styles.selectedChoice]} onPress={onPress} accessibilityRole="radio" accessibilityState={{ selected }}><Text style={[styles.choiceText, selected && styles.selectedChoiceText]}>{label}</Text></TouchableOpacity> }
function LoadingCard() { return <View style={styles.loadingCard}><View style={styles.magicCircle}><FontAwesome name="magic" size={24} color={Colors.primary} /></View><Text style={styles.loadingTitle}>Uygulanabilir adımlar oluşturuluyor</Text><Text style={styles.loadingSubtitle}>Bu genellikle birkaç saniye sürer.</Text></View> }

const styles = StyleSheet.create({
  container: { flex: 1 }, progressHeader: { flexDirection: "row", alignItems: "center", gap: SPACING.md, paddingHorizontal: SPACING.xl, paddingVertical: SPACING.md }, progressTrack: { flex: 1, height: 5, borderRadius: 3, overflow: "hidden", backgroundColor: Colors.surfaceSecondary }, progressFill: { height: "100%", borderRadius: 3, backgroundColor: Colors.primary }, progressText: { minWidth: 30, color: Colors.textSecondary, fontSize: FONT_SIZES.xs, fontWeight: "700" }, scroll: { flex: 1 }, scrollContent: { paddingHorizontal: SPACING.xl, paddingBottom: 120 }, step: { paddingTop: SPACING.sm }, stepHeading: { flexDirection: "row", alignItems: "flex-start", gap: SPACING.md, marginBottom: SPACING.xl }, iconBox: { width: 40, height: 40, alignItems: "center", justifyContent: "center", borderRadius: BORDER_RADIUS.lg, backgroundColor: Colors.primaryLight }, headingCopy: { flex: 1 }, stepTitle: { color: Colors.textPrimary, fontSize: FONT_SIZES.xxl, fontWeight: "800" }, stepDescription: { color: Colors.textSecondary, fontSize: FONT_SIZES.sm, lineHeight: 19, marginTop: 4 }, field: { marginBottom: SPACING.lg }, label: { color: Colors.textPrimary, fontSize: FONT_SIZES.sm, fontWeight: "700", marginBottom: SPACING.sm, marginTop: SPACING.sm }, input: { minHeight: 52, borderWidth: 1, borderColor: Colors.border, borderRadius: BORDER_RADIUS.md, backgroundColor: Colors.background, paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md, color: Colors.textPrimary, fontSize: FONT_SIZES.md }, multiline: { minHeight: 116, textAlignVertical: "top" }, dayRow: { flexDirection: "row", gap: 5, marginBottom: SPACING.lg }, choiceRow: { flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm, marginBottom: SPACING.lg }, reminderRow: { flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm }, choice: { flexGrow: 1, minHeight: 42, alignItems: "center", justifyContent: "center", paddingHorizontal: SPACING.md, borderRadius: BORDER_RADIUS.md, backgroundColor: Colors.background, borderWidth: 1, borderColor: Colors.border }, compactChoice: { flex: 1, minWidth: 38, paddingHorizontal: 3 }, selectedChoice: { backgroundColor: Colors.primary, borderColor: Colors.primary }, choiceText: { color: Colors.textSecondary, fontSize: FONT_SIZES.sm, fontWeight: "700" }, selectedChoiceText: { color: Colors.white }, infoCard: { flexDirection: "row", alignItems: "flex-start", gap: SPACING.sm, padding: SPACING.md, borderRadius: BORDER_RADIUS.md, backgroundColor: Colors.primaryLight }, infoText: { flex: 1, color: Colors.primary, fontSize: FONT_SIZES.sm, lineHeight: 19 }, loadingCard: { alignItems: "center", paddingVertical: 48, paddingHorizontal: SPACING.xl, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: BORDER_RADIUS.lg }, magicCircle: { width: 56, height: 56, alignItems: "center", justifyContent: "center", borderRadius: 28, backgroundColor: Colors.primaryLight, marginBottom: SPACING.lg }, loadingTitle: { color: Colors.textPrimary, fontSize: FONT_SIZES.lg, fontWeight: "800", textAlign: "center" }, loadingSubtitle: { color: Colors.textSecondary, fontSize: FONT_SIZES.sm, marginTop: SPACING.sm }, planSummary: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: SPACING.md }, planCount: { color: Colors.textPrimary, fontSize: FONT_SIZES.lg, fontWeight: "800" }, planMeta: { color: Colors.textSecondary, fontSize: FONT_SIZES.xs, marginTop: 3 }, sourceBadge: { paddingHorizontal: SPACING.sm, paddingVertical: 6, borderRadius: BORDER_RADIUS.sm, backgroundColor: Colors.primaryLight }, localBadge: { backgroundColor: "#FFF4D6" }, sourceText: { color: Colors.primary, fontSize: FONT_SIZES.xs, fontWeight: "800" }, warningCard: { flexDirection: "row", alignItems: "flex-start", gap: SPACING.sm, padding: SPACING.md, borderRadius: BORDER_RADIUS.md, backgroundColor: "#FFF8E8", marginBottom: SPACING.md }, warningText: { flex: 1, color: Colors.textSecondary, fontSize: FONT_SIZES.xs, lineHeight: 18 }, taskList: { gap: SPACING.sm }, taskCard: { flexDirection: "row", alignItems: "flex-start", gap: SPACING.sm, padding: SPACING.md, borderRadius: BORDER_RADIUS.md, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border }, taskIndex: { width: 26, height: 26, alignItems: "center", justifyContent: "center", borderRadius: 13, backgroundColor: Colors.primaryLight }, taskIndexText: { color: Colors.primary, fontSize: FONT_SIZES.xs, fontWeight: "800" }, taskCopy: { flex: 1, minWidth: 0 }, taskTitle: { color: Colors.textPrimary, fontSize: FONT_SIZES.sm, fontWeight: "800" }, taskDescription: { color: Colors.textSecondary, fontSize: FONT_SIZES.xs, lineHeight: 18, marginTop: 3 }, taskMeta: { color: Colors.primary, fontSize: FONT_SIZES.xs, fontWeight: "700", marginTop: 5 }, regenerateButton: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: SPACING.sm, minHeight: 42, marginTop: SPACING.lg, borderRadius: BORDER_RADIUS.md, backgroundColor: Colors.primaryLight }, regenerateText: { color: Colors.primary, fontSize: FONT_SIZES.sm, fontWeight: "800" }, goalSummaryCard: { padding: SPACING.lg, borderRadius: BORDER_RADIUS.lg, backgroundColor: Colors.primaryLight, marginBottom: SPACING.lg }, goalSummaryTitle: { color: Colors.textPrimary, fontSize: FONT_SIZES.lg, fontWeight: "800" }, goalSummaryMeta: { color: Colors.primary, fontSize: FONT_SIZES.sm, marginTop: 5 },
})

export default GoalWizard
