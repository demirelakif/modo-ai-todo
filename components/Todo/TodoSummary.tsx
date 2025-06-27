import { Colors } from '@/constants/Colors'
import { loadTodos } from '@/services/storageService'
import { TodoSummary } from '@/types/todo'
import FontAwesome from '@expo/vector-icons/FontAwesome'
import React, { useEffect, useState } from 'react'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'

interface TodoSummaryWidgetProps {
  onPress: () => void
}

export const TodoSummaryWidget: React.FC<TodoSummaryWidgetProps> = ({ onPress }) => {
  const [summary, setSummary] = useState<TodoSummary>({
    total: 0,
    completed: 0,
    pending: 0,
    highPriority: 0,
  })

  useEffect(() => {
    loadTodoSummary()
  }, [])

  const loadTodoSummary = async () => {
    try {
      const todos = await loadTodos()
      const today = new Date()
      
      const todayTodos = todos.filter(todo => {
        const todoDate = todo.dueDate || todo.createdAt
        return todoDate.toDateString() === today.toDateString()
      })

      const total = todayTodos.length
      const completed = todayTodos.filter(todo => todo.completed).length
      const pending = total - completed
      const highPriority = todayTodos.filter(todo => todo.priority === 'high' && !todo.completed).length

      setSummary({ total, completed, pending, highPriority })
    } catch (error) {
      console.error('Error loading todo summary:', error)
    }
  }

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

  return (
    <TouchableOpacity 
      style={styles.container} 
      onPress={onPress}
      activeOpacity={0.8}
    >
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
          <View 
            style={[
              styles.progressFill, 
              { width: `${completionPercentage}%` }
            ]} 
          />
        </View>
        <Text style={styles.progressText}>
          {Math.round(completionPercentage)}% Tamamlandı
        </Text>
      </View>
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 20,
    marginHorizontal: 20,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: Colors.surfaceSecondary,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 18,
    fontFamily: 'lato-regular',
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  motivationalText: {
    fontSize: 14,
    fontFamily: 'lato-regular',
    color: Colors.textSecondary,
    marginBottom: 20,
    fontStyle: 'italic',
    lineHeight: 20,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 20,
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontFamily: 'lato-regular',
    fontWeight: 'bold',
    color: Colors.textPrimary,
  },
  statLabel: {
    fontSize: 12,
    fontFamily: 'lato-regular',
    color: Colors.textSecondary,
    marginTop: 4,
  },
  progressContainer: {
    alignItems: 'center',
  },
  progressBar: {
    width: '100%',
    height: 8,
    backgroundColor: Colors.background,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 4,
  },
  progressText: {
    fontSize: 12,
    fontFamily: 'lato-regular',
    color: Colors.textSecondary,
    fontWeight: '500',
  },
})