"use client"

import {
  BORDER_RADIUS,
  FONT_SIZES,
  SPACING,
  TODO_CATEGORY_OPTIONS,
  TODO_CATEGORY_LABELS,
  TODO_PRIORITY_OPTIONS,
  TODO_PRIORITY_LABELS,
} from "@/constants/AppConstants"
import { Colors } from "@/constants/Colors"
import CalendarPicker from "@/components/Calendar/CalendarPicker"
import { useTodoStore } from "@/stores/todoStore"
import { TODO_RECURRENCES } from "@/types/todo"
import { BottomSheetTextInput } from "@gorhom/bottom-sheet"
import type React from "react"
import { Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native"

// Gorhom's web input still calls a removed React Native Web focus API.
const SheetTextInput = Platform.OS === "web" ? TextInput : BottomSheetTextInput

interface AddTodoFormProps {
  mode: "ai" | "manual"
  aiAvailable: boolean
  manualScheduleEnabled?: boolean
  manualDate?: Date
  manualStartMinute?: number
  onManualScheduleEnabledChange?: (enabled: boolean) => void
  onManualDateChange?: (date: Date) => void
  onManualStartMinuteChange?: (minute: number) => void
}

const AddTodoForm: React.FC<AddTodoFormProps> = ({
  mode,
  aiAvailable,
  manualScheduleEnabled = false,
  manualDate = new Date(),
  manualStartMinute = 9 * 60,
  onManualScheduleEnabledChange,
  onManualDateChange,
  onManualStartMinuteChange,
}) => {

    const inputText = useTodoStore(state => state.inputText);
  const setInputText = useTodoStore(state => state.setInputText);

  const title = useTodoStore(state => state.title);
  const setTitle = useTodoStore(state => state.setTitle);

  const description = useTodoStore(state => state.description);
  const setDescription = useTodoStore(state => state.setDescription);

  const priority = useTodoStore(state => state.priority);
  const setPriority = useTodoStore(state => state.setPriority);

  const category = useTodoStore(state => state.category);
  const setCategory = useTodoStore(state => state.setCategory);
  const durationMinutes = useTodoStore(state => state.durationMinutes);
  const setDurationMinutes = useTodoStore(state => state.setDurationMinutes);
  const recurrence = useTodoStore(state => state.recurrence);
  const setRecurrence = useTodoStore(state => state.setRecurrence);
  const reminderEnabled = useTodoStore(state => state.reminderEnabled);
  const setReminderEnabled = useTodoStore(state => state.setReminderEnabled);
  const subtasksText = useTodoStore(state => state.subtasksText);
  const setSubtasksText = useTodoStore(state => state.setSubtasksText);
  const getPriorityColor = (priorityLevel: string) => {
    switch (priorityLevel) {
      case "high":
        return Colors.highPriority
      case "medium":
        return Colors.mediumPriority
      case "low":
        return Colors.lowPriority
      default:
        return Colors.textSecondary
    }
  }

  if (mode === "ai") {
    return (
      <View style={styles.container}>
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Aklındakini yaz</Text>
          <SheetTextInput
            style={[styles.textInput, styles.aiInput]}
            placeholder="Örnek: Yarın sabah 9'da doktora git, akşam market alışverişi yap..."
            value={inputText}
            onChangeText={setInputText}
            multiline
            numberOfLines={4}
            placeholderTextColor={Colors.textTertiary}
            textAlignVertical="top"
            autoCorrect={false}
            accessibilityLabel="Doğal dille görev girişi"
          />
          <Text style={styles.helperText}>💡 Tarih, saat, tekrar ve birden fazla görevi tek cümlede yazabilirsin.</Text>
          <View style={[styles.aiStatus, aiAvailable ? styles.aiStatusReady : styles.aiStatusOffline]}>
            <View style={[styles.aiStatusDot, { backgroundColor: aiAvailable ? Colors.success : Colors.warning }]} />
            <Text style={styles.aiStatusText}>
              {aiAvailable
                ? "AI gateway yapılandırıldı. Oluşan görevleri kaydetmeden önce göreceksin."
                : "AI gateway bağlı değil. Temel ayrıştırma kullanılacak ve eklemeden önce uyarılacaksın."}
            </Text>
          </View>
        </View>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Başlık *</Text>
        <SheetTextInput
          style={styles.textInput}
          placeholder="Todo başlığını girin..."
          value={title}
          onChangeText={setTitle}
          placeholderTextColor={Colors.textTertiary}
        />
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Açıklama</Text>
        <SheetTextInput
          style={[styles.textInput, styles.multilineInput]}
          placeholder="Detaylı açıklama (opsiyonel)..."
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={3}
          placeholderTextColor={Colors.textTertiary}
          textAlignVertical="top"
        />
      </View>

      <View style={styles.selectorsRow}>
        <View style={styles.selectorGroup}>
          <Text style={styles.inputLabel}>Öncelik</Text>
          <View style={styles.prioritySelector}>
            {TODO_PRIORITY_OPTIONS.map((priorityOption) => (
              <TouchableOpacity
                key={priorityOption}
                style={[
                  styles.priorityOption,
                  priority === priorityOption && styles.selectedPriorityOption,
                  {
                    backgroundColor: priority === priorityOption ? getPriorityColor(priorityOption) : Colors.background,
                  },
                ]}
                onPress={() =>setPriority(priorityOption)}
                activeOpacity={0.8}
              >
                <Text
                  style={[styles.priorityOptionText, priority === priorityOption && styles.selectedPriorityOptionText]}
                >
                  {TODO_PRIORITY_LABELS[priorityOption]}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.selectorGroup}>
          <Text style={styles.inputLabel}>Kategori</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryScrollContainer}
            style={styles.categoryScrollView}
          >
            {TODO_CATEGORY_OPTIONS.map((categoryOption) => (
              <TouchableOpacity
                key={categoryOption}
                style={[styles.categoryOption, category === categoryOption && styles.selectedCategoryOption]}
                onPress={() => setCategory(categoryOption)}
                activeOpacity={0.8}
              >
                <Text
                  style={[styles.categoryOptionText, category === categoryOption && styles.selectedCategoryOptionText]}
                >
                  {TODO_CATEGORY_LABELS[categoryOption]}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Alt görevler</Text>
        <SheetTextInput
          style={[styles.textInput, styles.multilineInput]}
          placeholder="Her satıra bir alt görev"
          value={subtasksText}
          onChangeText={setSubtasksText}
          multiline
          placeholderTextColor={Colors.textTertiary}
          accessibilityLabel="Alt görevler"
        />
      </View>

      <View style={styles.selectorGroup}>
        <Text style={styles.inputLabel}>Tahmini süre</Text>
        <View style={styles.prioritySelector}>
          {[15, 30, 45, 60].map((minutes) => (
            <TouchableOpacity
              key={minutes}
              style={[
                styles.priorityOption,
                durationMinutes === minutes && styles.selectedCategoryOption,
              ]}
              onPress={() => setDurationMinutes(minutes)}
              accessibilityRole="radio"
              accessibilityState={{ selected: durationMinutes === minutes }}
            >
              <Text
                style={[
                  styles.priorityOptionText,
                  durationMinutes === minutes && styles.selectedPriorityOptionText,
                ]}
              >
                {minutes} dk
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {manualScheduleEnabled && <View style={styles.selectorGroup}>
        <Text style={styles.inputLabel}>Tekrar</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {TODO_RECURRENCES.map((option) => (
            <TouchableOpacity
              key={option}
              style={[
                styles.categoryOption,
                recurrence === option && styles.selectedCategoryOption,
              ]}
              onPress={() => setRecurrence(option)}
              accessibilityRole="radio"
              accessibilityState={{ selected: recurrence === option }}
            >
              <Text
                style={[
                  styles.categoryOptionText,
                  recurrence === option && styles.selectedCategoryOptionText,
                ]}
              >
                {{ none: "Yok", daily: "Her gün", weekdays: "Hafta içi", weekly: "Her hafta", monthly: "Her ay" }[option]}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        {recurrence !== "none" && (
          <View style={styles.recurrenceInfo}>
            <Text style={styles.recurrenceInfoText}>Tekrarlar seçtiğin gün ve saatte takvime yerleştirilir. Seriyi Ayarlar → Tekrar Eden Görevler bölümünden duraklatabilir veya silebilirsin.</Text>
          </View>
        )}
      </View>}

      <View style={styles.selectorGroup}>
        <Text style={styles.inputLabel}>Tarih ve saat</Text>
        <TouchableOpacity style={[styles.scheduleToggle, manualScheduleEnabled && styles.selectedCategoryOption]} onPress={() => {
          const nextEnabled = !manualScheduleEnabled
          if (!nextEnabled) setRecurrence("none")
          onManualScheduleEnabledChange?.(nextEnabled)
        }} accessibilityRole="switch" accessibilityState={{ checked: manualScheduleEnabled }}>
          <Text style={[styles.categoryOptionText, manualScheduleEnabled && styles.selectedCategoryOptionText]}>{manualScheduleEnabled ? "📅 Tarih ve saat seçildi" : "✨ İlk uygun boşluğa otomatik yerleştir"}</Text>
        </TouchableOpacity>
        {manualScheduleEnabled && <>
          <CalendarPicker selectedDate={manualDate} onDateSelect={(date) => onManualDateChange?.(date)} minDate={new Date(new Date().setHours(0, 0, 0, 0))} />
          <View style={styles.timePicker}>
            <TouchableOpacity style={styles.timeStepButton} onPress={() => onManualStartMinuteChange?.(Math.max(0, manualStartMinute - 15))}><Text style={styles.timeStepText}>−15</Text></TouchableOpacity>
            <View style={styles.timeValue}><Text style={styles.timeValueText}>{String(Math.floor(manualStartMinute / 60)).padStart(2, "0")}:{String(manualStartMinute % 60).padStart(2, "0")}</Text><Text style={styles.timeCaption}>Başlangıç</Text></View>
            <TouchableOpacity style={styles.timeStepButton} onPress={() => onManualStartMinuteChange?.(Math.min(23 * 60 + 45, manualStartMinute + 15))}><Text style={styles.timeStepText}>+15</Text></TouchableOpacity>
          </View>
        </>}
      </View>

      <TouchableOpacity
        style={[
          styles.reminderToggle,
          reminderEnabled && styles.selectedCategoryOption,
        ]}
        onPress={() => setReminderEnabled(!reminderEnabled)}
        accessibilityRole="switch"
        accessibilityState={{ checked: reminderEnabled }}
      >
        <Text
          style={[
            styles.categoryOptionText,
            reminderEnabled && styles.selectedCategoryOptionText,
          ]}
        >
          {reminderEnabled ? "🔔 Saatinde hatırlat" : "🔕 Hatırlatma kapalı"}
        </Text>
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  inputGroup: {
    marginBottom: SPACING.lg,
  },
  inputLabel: {
    fontSize: FONT_SIZES.md,
    fontWeight: "600",
    color: Colors.textPrimary,
    marginBottom: SPACING.sm,
  },
  textInput: {
    borderWidth: 1,
    borderColor: Colors.surfaceSecondary,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    fontSize: FONT_SIZES.md,
    color: Colors.textPrimary,
    backgroundColor: Colors.background,
    minHeight: 50,
  },
  multilineInput: {
    minHeight: 88,
    textAlignVertical: "top",
  },
  aiInput: {
    minHeight: 132,
    textAlignVertical: "top",
    lineHeight: 22,
  },
  helperText: {
    fontSize: FONT_SIZES.sm,
    color: Colors.textTertiary,
    marginTop: SPACING.sm,
    fontStyle: "italic",
  },
  aiStatus: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: SPACING.sm,
    marginTop: SPACING.md,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
  },
  aiStatusReady: {
    backgroundColor: "#EDF9F1",
    borderColor: "#CDEBD7",
  },
  aiStatusOffline: {
    backgroundColor: "#FFF8E8",
    borderColor: "#F2DFAB",
  },
  aiStatusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 5,
  },
  aiStatusText: {
    flex: 1,
    color: Colors.textSecondary,
    fontSize: FONT_SIZES.sm,
    lineHeight: 19,
  },
  selectorsRow: {
    gap: SPACING.xl,
  },
  selectorGroup: {
    marginBottom: SPACING.md,
  },
  prioritySelector: {
    flexDirection: "row",
    gap: SPACING.sm,
  },
  priorityOption: {
    flex: 1,
    minHeight: 42,
    justifyContent: "center",
    paddingHorizontal: SPACING.md,
    borderRadius: BORDER_RADIUS.sm,
    alignItems: "center",
  },
  selectedPriorityOption: {
    // backgroundColor set dynamically
  },
  priorityOptionText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: "bold",
    color: Colors.textSecondary,
  },
  selectedPriorityOptionText: {
    color: Colors.white,
  },
  categoryScrollView: {
    flexGrow: 0,
  },
  categoryScrollContainer: {
    paddingRight: SPACING.xl,
  },
  categoryOption: {
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.surfaceSecondary,
    marginRight: SPACING.sm,
  },
  selectedCategoryOption: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  categoryOptionText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: "500",
    color: Colors.textSecondary,
  },
  selectedCategoryOptionText: {
    color: Colors.white,
  },
  reminderToggle: {
    alignItems: "center",
    borderColor: Colors.surfaceSecondary,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    marginBottom: SPACING.xl,
    padding: SPACING.lg,
  },
  scheduleToggle: { alignItems: "center", borderColor: Colors.surfaceSecondary, borderRadius: BORDER_RADIUS.md, borderWidth: 1, padding: SPACING.lg, marginBottom: SPACING.md },
  timePicker: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: SPACING.md, marginTop: SPACING.md },
  timeStepButton: { minWidth: 64, minHeight: 44, alignItems: "center", justifyContent: "center", borderRadius: BORDER_RADIUS.md, backgroundColor: Colors.primaryLight },
  timeStepText: { color: Colors.primary, fontSize: FONT_SIZES.md, fontWeight: "800" },
  timeValue: { minWidth: 104, alignItems: "center", paddingVertical: SPACING.sm, borderRadius: BORDER_RADIUS.md, backgroundColor: Colors.background, borderWidth: 1, borderColor: Colors.border },
  timeValueText: { color: Colors.textPrimary, fontSize: FONT_SIZES.xl, fontWeight: "800", fontVariant: ["tabular-nums"] },
  timeCaption: { color: Colors.textSecondary, fontSize: FONT_SIZES.xs, marginTop: 2 },
  recurrenceInfo: { marginTop: SPACING.sm, padding: SPACING.md, borderRadius: BORDER_RADIUS.md, backgroundColor: Colors.primaryLight },
  recurrenceInfoText: { color: Colors.primary, fontSize: FONT_SIZES.sm, lineHeight: 19 },
})

export default AddTodoForm
