import { Colors } from '@/constants/Colors'
import { CALENDAR_CONFIG, SPACING } from '@/constants/AppConstants'
import FontAwesome from '@expo/vector-icons/FontAwesome'
import type { CalendarDayStatus } from '@/types/calendar'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'

interface CalendarStripProps {
  selectedDate: Date
  onDateSelect: (date: Date) => void
  getDayStatus?: (date: Date) => CalendarDayStatus
  onOpenMonth?: () => void
}

const CalendarStrip: React.FC<CalendarStripProps> = ({ selectedDate, onDateSelect, getDayStatus, onOpenMonth }) => {
  const scrollViewRef = useRef<ScrollView>(null)
  const [today] = useState(() => new Date())
  
  const dates = useMemo(() => {
    const dates = []
    for (let i = -7; i < 23; i++) {
      const date = new Date(today)
      date.setDate(today.getDate() + i)
      dates.push(date)
    }
    return dates
  }, [today])

  // Scroll to today's date on mount
  useEffect(() => {
    const todayIndex = dates.findIndex(date => 
      date.toDateString() === today.toDateString()
    )
    
    if (todayIndex !== -1 && scrollViewRef.current) {
      // Delay to ensure the component is fully rendered
      setTimeout(() => {
        scrollViewRef.current?.scrollTo({
          x: Math.max(0, (todayIndex - 3) * CALENDAR_CONFIG.SNAP_INTERVAL),
          animated: true
        })
      }, 100)
    }
  }, [dates, today])

  // Scroll to selected date when it changes
  useEffect(() => {
    const selectedIndex = dates.findIndex(date => 
      date.toDateString() === selectedDate.toDateString()
    )
    
    if (selectedIndex !== -1 && scrollViewRef.current) {
      scrollViewRef.current.scrollTo({
        x: Math.max(0, (selectedIndex - 3) * CALENDAR_CONFIG.SNAP_INTERVAL),
        animated: true
      })
    }
  }, [dates, selectedDate])

  const formatDay = (date: Date) => {
    return date.toLocaleDateString('tr-TR', { weekday: 'short' })
  }

  const formatDate = (date: Date) => {
    return date.getDate().toString()
  }

  const isToday = (date: Date) => {
    return date.toDateString() === today.toDateString()
  }

  const isSelected = (date: Date) => {
    return date.toDateString() === selectedDate.toDateString()
  }

  const goToPreviousWeek = () => {
    const newDate = new Date(selectedDate)
    newDate.setDate(selectedDate.getDate() - 7)
    onDateSelect(newDate)
  }

  const goToNextWeek = () => {
    const newDate = new Date(selectedDate)
    newDate.setDate(selectedDate.getDate() + 7)
    onDateSelect(newDate)
  }

  const goToToday = () => {
    onDateSelect(new Date())
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={goToPreviousWeek} style={styles.navButton}>
          <FontAwesome name="chevron-left" size={16} color={Colors.textSecondary} />
        </TouchableOpacity>
        
        <TouchableOpacity onPress={onOpenMonth ?? goToToday} activeOpacity={0.7} style={styles.monthButton}>
          <Text style={styles.monthYear}>
            {selectedDate.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' })}
          </Text>
          <FontAwesome name="calendar" size={13} color={Colors.primary} />
        </TouchableOpacity>

        <View style={styles.headerActions}>
          {!isToday(selectedDate) && (
            <TouchableOpacity onPress={goToToday} style={styles.todayButton} accessibilityLabel="Bugüne dön">
              <Text style={styles.todayButtonText}>Bugün</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity onPress={goToNextWeek} style={styles.navButton}>
            <FontAwesome name="chevron-right" size={16} color={Colors.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView 
        ref={scrollViewRef}
        horizontal 
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.datesContainer}
        decelerationRate="fast"
        snapToInterval={CALENDAR_CONFIG.SNAP_INTERVAL}
        snapToAlignment="start"
      >
        {dates.map((date, index) => {
          const status = getDayStatus?.(date)
          return (
          <TouchableOpacity
            key={index}
            style={[
              styles.dateItem,
              isSelected(date) && styles.selectedDateItem,
              isToday(date) && !isSelected(date) && styles.todayDateItem,
            ]}
            onPress={() => onDateSelect(date)}
            activeOpacity={0.7}
            accessibilityLabel={`${date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' })}${status?.total ? `, ${status.total} görev` : ''}`}
          >
            <Text style={[
              styles.dayText,
              isSelected(date) && styles.selectedDayText,
              isToday(date) && !isSelected(date) && styles.todayDayText,
            ]}>
              {formatDay(date)}
            </Text>
            <Text style={[
              styles.dateText,
              isSelected(date) && styles.selectedDateText,
              isToday(date) && !isSelected(date) && styles.todayDateText,
            ]}>
              {formatDate(date)}
            </Text>
            {!!status?.total ? (
              <View style={[
                styles.taskDot,
                { width: Math.min(20, 8 + status.total * 3) },
                status.overdue > 0
                  ? styles.overdueTaskDot
                  : status.hasConflict
                    ? styles.conflictTaskDot
                    : status.pending === 0
                      ? styles.completedTaskDot
                      : undefined,
                isSelected(date) && styles.selectedTaskDot,
              ]} />
            ) : (
              isToday(date) && !isSelected(date) && <View style={styles.todayDot} />
            )}
          </TouchableOpacity>
        )})}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.surface,
    paddingVertical: SPACING.md,
    marginHorizontal: SPACING.xl,
    marginTop: SPACING.sm,
    marginBottom: SPACING.md,
    borderRadius: 18,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  navButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: Colors.surfaceSecondary,
  },
  monthYear: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  monthButton: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  todayButton: { paddingHorizontal: SPACING.sm, height: 32, justifyContent: 'center', borderRadius: 10, backgroundColor: Colors.primaryLight },
  todayButtonText: { color: Colors.primary, fontSize: 11, fontWeight: '700' },
  datesContainer: {
    paddingHorizontal: SPACING.sm,
  },
  dateItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    paddingHorizontal: 4,
    marginHorizontal: 2,
    borderRadius: 14,
    width: CALENDAR_CONFIG.ITEM_WIDTH,
    position: 'relative',
  },
  selectedDateItem: {
    backgroundColor: Colors.primary,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  todayDateItem: {
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  dayText: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  selectedDayText: {
    color: Colors.white,
    fontWeight: '600',
  },
  todayDayText: {
    color: Colors.primary,
    fontWeight: '600',
  },
  dateText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  selectedDateText: {
    color: Colors.white,
  },
  todayDateText: {
    color: Colors.primary,
  },
  todayDot: {
    position: 'absolute',
    bottom: 4,
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.primary,
  },
  taskDot: {
    position: 'absolute',
    bottom: 3,
    width: 12,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.primary,
  },
  selectedTaskDot: {
    backgroundColor: Colors.white,
  },
  completedTaskDot: { backgroundColor: Colors.success },
  overdueTaskDot: { backgroundColor: Colors.error },
  conflictTaskDot: { backgroundColor: Colors.warning },
})

export default CalendarStrip
