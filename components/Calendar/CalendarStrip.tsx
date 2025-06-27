import { Colors } from '@/constants/Colors'
import FontAwesome from '@expo/vector-icons/FontAwesome'
import React, { useEffect, useRef } from 'react'
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'

interface CalendarStripProps {
  selectedDate: Date
  onDateSelect: (date: Date) => void
}

const CalendarStrip: React.FC<CalendarStripProps> = ({ selectedDate, onDateSelect }) => {
  const scrollViewRef = useRef<ScrollView>(null)
  const today = new Date()
  
  const generateDates = () => {
    const dates = []
    for (let i = -7; i < 23; i++) {
      const date = new Date(today)
      date.setDate(today.getDate() + i)
      dates.push(date)
    }
    return dates
  }

  const dates = generateDates()

  // Scroll to today's date on mount
  useEffect(() => {
    const todayIndex = dates.findIndex(date => 
      date.toDateString() === today.toDateString()
    )
    
    if (todayIndex !== -1 && scrollViewRef.current) {
      // Delay to ensure the component is fully rendered
      setTimeout(() => {
        scrollViewRef.current?.scrollTo({
          x: (todayIndex - 2) * 68, // 60 width + 8 margin
          animated: true
        })
      }, 100)
    }
  }, [])

  // Scroll to selected date when it changes
  useEffect(() => {
    const selectedIndex = dates.findIndex(date => 
      date.toDateString() === selectedDate.toDateString()
    )
    
    if (selectedIndex !== -1 && scrollViewRef.current) {
      scrollViewRef.current.scrollTo({
        x: (selectedIndex - 2) * 68,
        animated: true
      })
    }
  }, [selectedDate])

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
        
        <TouchableOpacity onPress={goToToday} activeOpacity={0.7}>
          <Text style={styles.monthYear}>
            {selectedDate.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' })}
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity onPress={goToNextWeek} style={styles.navButton}>
          <FontAwesome name="chevron-right" size={16} color={Colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <ScrollView 
        ref={scrollViewRef}
        horizontal 
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.datesContainer}
        decelerationRate="fast"
        snapToInterval={68}
        snapToAlignment="start"
      >
        {dates.map((date, index) => (
          <TouchableOpacity
            key={index}
            style={[
              styles.dateItem,
              isSelected(date) && styles.selectedDateItem,
              isToday(date) && !isSelected(date) && styles.todayDateItem,
            ]}
            onPress={() => onDateSelect(date)}
            activeOpacity={0.7}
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
            {isToday(date) && !isSelected(date) && <View style={styles.todayDot} />}
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.surface,
    paddingVertical: 16,
    marginHorizontal: 20,
    marginVertical: 16,
    borderRadius: 16,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  navButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: Colors.background,
  },
  monthYear: {
    fontSize: 18,
    fontFamily: 'lato-regular',
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  datesContainer: {
    paddingHorizontal: 10,
  },
  dateItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    marginHorizontal: 4,
    borderRadius: 16,
    width: 60,
    position: 'relative',
  },
  selectedDateItem: {
    backgroundColor: Colors.primary,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  todayDateItem: {
    backgroundColor: Colors.primaryLight,
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  dayText: {
    fontSize: 12,
    fontFamily: 'lato-regular',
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
    fontSize: 16,
    fontFamily: 'lato-regular',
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
})

export default CalendarStrip