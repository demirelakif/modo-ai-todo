"use client"

import { BORDER_RADIUS, FONT_SIZES, SPACING } from "@/constants/AppConstants"
import { Colors } from "@/constants/Colors"
import FontAwesome from "@expo/vector-icons/FontAwesome"
import type { CalendarDayStatus } from "@/types/calendar"
import type React from "react"
import { useState } from "react"
import { StyleSheet, Text, TouchableOpacity, View } from "react-native"

interface CalendarPickerProps {
  selectedDate: Date | null
  onDateSelect: (date: Date) => void
  minDate?: Date
  maxDate?: Date
  getDayStatus?: (date: Date) => CalendarDayStatus
}

const CalendarPicker: React.FC<CalendarPickerProps> = ({ selectedDate, onDateSelect, minDate, maxDate, getDayStatus }) => {
  const [currentMonth, setCurrentMonth] = useState(selectedDate || new Date())

  const today = new Date()
  const daysInMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0).getDate()
  const firstDayOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1).getDay()
  const adjustedFirstDay = firstDayOfMonth === 0 ? 6 : firstDayOfMonth - 1 // Monday = 0

  const monthNames = [
    "Ocak",
    "Şubat",
    "Mart",
    "Nisan",
    "Mayıs",
    "Haziran",
    "Temmuz",
    "Ağustos",
    "Eylül",
    "Ekim",
    "Kasım",
    "Aralık",
  ]

  const dayNames = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"]

  const goToPreviousMonth = () => {
    const newMonth = new Date(currentMonth)
    newMonth.setMonth(currentMonth.getMonth() - 1)
    setCurrentMonth(newMonth)
  }

  const goToNextMonth = () => {
    const newMonth = new Date(currentMonth)
    newMonth.setMonth(currentMonth.getMonth() + 1)
    setCurrentMonth(newMonth)
  }

  const isDateDisabled = (date: Date) => {
    if (minDate && date < minDate) return true
    if (maxDate && date > maxDate) return true
    return false
  }

  const isDateSelected = (date: Date) => {
    return selectedDate && date.toDateString() === selectedDate.toDateString()
  }

  const isToday = (date: Date) => {
    return date.toDateString() === today.toDateString()
  }

  const renderCalendarDays = () => {
    const days = []

    // Empty cells for days before the first day of the month
    for (let i = 0; i < adjustedFirstDay; i++) {
      days.push(<View key={`empty-${i}`} style={styles.emptyDay} />)
    }

    // Days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day)
      const disabled = isDateDisabled(date)
      const selected = isDateSelected(date)
      const todayDate = isToday(date)
      const status = getDayStatus?.(date)

      days.push(
        <View key={day} style={styles.dayCell}>
          <TouchableOpacity
            style={[
              styles.dayButton,
              selected && styles.selectedDay,
              todayDate && !selected && styles.todayDay,
              disabled && styles.disabledDay,
            ]}
            onPress={() => !disabled && onDateSelect(date)}
            disabled={disabled}
            activeOpacity={0.7}
            accessibilityLabel={`${date.toLocaleDateString("tr-TR", { day: "numeric", month: "long", weekday: "long" })}${status?.total ? `, ${status.total} görev` : ""}`}
          >
            <Text
              style={[
                styles.dayText,
                selected && styles.selectedDayText,
                todayDate && !selected && styles.todayDayText,
                disabled && styles.disabledDayText,
              ]}
            >
              {day}
            </Text>
            {!!status?.total && (
              <View
                style={[
                  styles.statusMarker,
                  status.overdue > 0
                    ? styles.overdueMarker
                    : status.hasConflict
                      ? styles.conflictMarker
                      : status.pending === 0
                        ? styles.completedMarker
                        : styles.pendingMarker,
                  selected && styles.selectedMarker,
                ]}
              />
            )}
          </TouchableOpacity>
        </View>,
      )
    }

    return days
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={goToPreviousMonth} style={styles.navButton} activeOpacity={0.7}>
          <FontAwesome name="chevron-left" size={18} color={Colors.primary} />
        </TouchableOpacity>

        <Text style={styles.monthYear}>
          {monthNames[currentMonth.getMonth()]} {currentMonth.getFullYear()}
        </Text>

        <TouchableOpacity onPress={goToNextMonth} style={styles.navButton} activeOpacity={0.7}>
          <FontAwesome name="chevron-right" size={18} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      {/* Day names */}
      <View style={styles.dayNamesContainer}>
        {dayNames.map((dayName) => (
          <Text key={dayName} style={styles.dayNameText}>
            {dayName}
          </Text>
        ))}
      </View>

      {/* Calendar grid */}
      <View style={styles.calendarGrid}>{renderCalendarDays()}</View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.background,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: Colors.surfaceSecondary,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: SPACING.lg,
  },
  navButton: {
    padding: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: Colors.primaryLight,
  },
  monthYear: {
    fontSize: FONT_SIZES.xl,
    fontWeight: "bold",
    color: Colors.textPrimary,
  },
  dayNamesContainer: {
    flexDirection: "row",
    marginBottom: SPACING.md,
  },
  dayNameText: {
    flex: 1,
    textAlign: "center",
    fontSize: FONT_SIZES.sm,
    fontWeight: "600",
    color: Colors.textSecondary,
    paddingVertical: SPACING.sm,
  },
  calendarGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  emptyDay: {
    width: `${100 / 7}%`,
    aspectRatio: 1,
  },
  dayCell: {
    width: `${100 / 7}%`,
    aspectRatio: 1,
    padding: 1,
  },
  dayButton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: BORDER_RADIUS.md,
  },
  selectedDay: {
    backgroundColor: Colors.primary,
  },
  todayDay: {
    backgroundColor: Colors.primaryLight,
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  disabledDay: {
    opacity: 0.3,
  },
  dayText: {
    fontSize: FONT_SIZES.md,
    fontWeight: "500",
    color: Colors.textPrimary,
  },
  selectedDayText: {
    color: Colors.white,
    fontWeight: "bold",
  },
  todayDayText: {
    color: Colors.primary,
    fontWeight: "bold",
  },
  disabledDayText: {
    color: Colors.textTertiary,
  },
  statusMarker: {
    position: "absolute",
    bottom: 3,
    left: "50%",
    marginLeft: -6,
    height: 4,
    width: 12,
    borderRadius: 2,
  },
  pendingMarker: { backgroundColor: Colors.primary },
  completedMarker: { backgroundColor: Colors.success },
  overdueMarker: { backgroundColor: Colors.error },
  conflictMarker: { backgroundColor: Colors.warning },
  selectedMarker: { backgroundColor: Colors.white },
})

export default CalendarPicker
