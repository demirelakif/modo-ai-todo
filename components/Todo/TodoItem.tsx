import { BORDER_RADIUS, FONT_SIZES, SPACING } from '@/constants/AppConstants'
import { Colors } from '@/constants/Colors'
import { Todo } from '@/types/todo'
import FontAwesome from '@expo/vector-icons/FontAwesome'
import React from 'react'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'

interface TodoItemProps {
  item: Todo
  onToggle: (id: string) => void
  onDelete: (id: string) => void
}

const TodoItem: React.FC<TodoItemProps> = ({ item, onToggle, onDelete }) => {
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return Colors.highPriority
      case 'medium':
        return Colors.mediumPriority
      case 'low':
        return Colors.lowPriority
      default:
        return Colors.textSecondary
    }
  }

  return (
    <View style={[styles.container, item.completed && styles.completed]}>
      <TouchableOpacity 
        style={styles.content} 
        onPress={() => onToggle(item.id)}
        activeOpacity={0.7}
      >
        <View style={styles.header}>
          <View style={styles.info}>
            <Text style={[styles.title, item.completed && styles.completedText]}>
              {item.title}
            </Text>
            <View style={styles.meta}>
              <View style={[styles.priorityBadge, { backgroundColor: getPriorityColor(item.priority) }]}>
                <Text style={styles.priorityText}>{item.priority.toUpperCase()}</Text>
              </View>
              <Text style={styles.categoryText}>{item.category}</Text>
            </View>
          </View>
          <View style={[styles.checkbox, item.completed && styles.checkedBox]}>
            {item.completed && (
              <FontAwesome name="check" size={14} color={Colors.white} />
            )}
          </View>
        </View>
        {item.description && (
          <Text style={[styles.description, item.completed && styles.completedText]}>
            {item.description}
          </Text>
        )}
      </TouchableOpacity>
      <TouchableOpacity 
        style={styles.deleteButton} 
        onPress={() => onDelete(item.id)}
        activeOpacity={0.7}
      >
        <FontAwesome name="trash-o" size={18} color={Colors.error} />
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.surface,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.md,
    padding: SPACING.lg,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: Colors.surfaceSecondary,
  },
  completed: {
    opacity: 0.6,
  },
  content: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  info: {
    flex: 1,
  },
  title: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'lato-regular',
    fontWeight: '600',
    color: Colors.textPrimary,
    marginBottom: SPACING.sm,
    lineHeight: 22,
  },
  completedText: {
    textDecorationLine: 'line-through',
    color: Colors.textTertiary,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  priorityBadge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.md,
  },
  priorityText: {
    color: Colors.white,
    fontSize: FONT_SIZES.xs,
    fontFamily: 'lato-regular',
    fontWeight: 'bold',
  },
  categoryText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'lato-regular',
    color: Colors.textSecondary,
    fontStyle: 'italic',
  },
  description: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'lato-regular',
    color: Colors.textSecondary,
    marginTop: SPACING.sm,
    lineHeight: 20,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 2,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: SPACING.md,
  },
  checkedBox: {
    backgroundColor: Colors.primary,
  },
  deleteButton: {
    padding: SPACING.sm,
    marginLeft: SPACING.sm,
  },
})

export default TodoItem