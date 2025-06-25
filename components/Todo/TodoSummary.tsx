import { Colors } from '@/constants/Colors';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

interface TodoCategory {
  id: string;
  name: string;
  color: string;
  icon: string;
}

interface TodoItem {
  id: string;
  text: string;
  completed: boolean;
  order: number;
  categoryId?: string;
  dueDate?: string;
  createdAt: string;
}

const DEFAULT_CATEGORIES: TodoCategory[] = [
  { id: 'work', name: 'İş', color: '#2D3748', icon: 'briefcase' },
  { id: 'personal', name: 'Kişisel', color: '#38A169', icon: 'person' },
  { id: 'shopping', name: 'Alışveriş', color: '#D69E2E', icon: 'basket' },
  { id: 'health', name: 'Sağlık', color: '#E53E3E', icon: 'fitness' },
  { id: 'study', name: 'Eğitim', color: '#805AD5', icon: 'school' },
  { id: 'home', name: 'Ev', color: '#DD6B20', icon: 'home' },
];

const STORAGE_KEY = '@todos_data';

const TodoSummary: React.FC = () => {
  const [todos, setTodos] = useState<TodoItem[]>([]);
  const [categories] = useState<TodoCategory[]>(DEFAULT_CATEGORIES);
  const router = useRouter();

  useEffect(() => {
    loadTodos();
  }, []);

  const loadTodos = async () => {
    try {
      const storedTodos = await AsyncStorage.getItem(STORAGE_KEY);
      if (storedTodos) {
        const parsedTodos = JSON.parse(storedTodos);
        setTodos(parsedTodos);
      }
    } catch (error) {
      console.error('Todo yükleme hatası:', error);
    }
  };

  const getCategoryById = (id?: string) => {
    return categories.find(cat => cat.id === id);
  };

  const isOverdue = (dueDate?: string) => {
    if (!dueDate) return false;
    return new Date(dueDate) < new Date(new Date().toDateString());
  };

  const isDueToday = (dueDate?: string) => {
    if (!dueDate) return false;
    return new Date(dueDate).toDateString() === new Date().toDateString();
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (date.toDateString() === today.toDateString()) {
      return 'Bugün';
    } else if (date.toDateString() === tomorrow.toDateString()) {
      return 'Yarın';
    } else {
      return date.toLocaleDateString('tr-TR', { 
        day: 'numeric', 
        month: 'short' 
      });
    }
  };

  const toggleTodo = async (id: string) => {
    const updatedTodos = todos.map(todo => 
      todo.id === id ? { ...todo, completed: !todo.completed } : todo
    );
    setTodos(updatedTodos);
    
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updatedTodos));
    } catch (error) {
      console.error('Todo kaydetme hatası:', error);
    }
  };

  // Sadece tamamlanmamış todo'ları göster, en fazla 4 tane
  const activeTodos = todos
    .filter(todo => !todo.completed)
    .sort((a, b) => {
      // Önce due date'e göre (yakın olanlar önce)
      if (a.dueDate && b.dueDate) {
        return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      }
      if (a.dueDate && !b.dueDate) return -1;
      if (!a.dueDate && b.dueDate) return 1;
      return a.order - b.order;
    })
    .slice(0, 4);

  const completedCount = todos.filter(todo => todo.completed).length;
  const totalCount = todos.length;
  const progressPercentage = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Ionicons name="checkmark-circle" size={24} color="#2D3748" />
          <Text style={styles.title}>Yapılacaklar</Text>
        </View>
        <TouchableOpacity 
          style={styles.viewAllButton}
          onPress={() => router.push('/todos')}
        >
          <Text style={styles.viewAllText}>Tümünü Gör</Text>
          <Ionicons name="chevron-forward" size={16} color="#2D3748" />
        </TouchableOpacity>
      </View>

      {/* Progress */}
      <View style={styles.progressContainer}>
        <View style={styles.progressInfo}>
          <Text style={styles.progressText}>
            {completedCount}/{totalCount} tamamlandı
          </Text>
          <Text style={styles.progressPercentage}>
            %{Math.round(progressPercentage)}
          </Text>
        </View>
        <View style={styles.progressBar}>
          <View 
            style={[
              styles.progressFill, 
              { width: `${progressPercentage}%` }
            ]} 
          />
        </View>
      </View>

      {/* Todo List */}
      <View style={styles.todoList}>
        {activeTodos.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="checkmark-done-circle" size={32} color="#2D3748" />
            <Text style={styles.emptyText}>
              {totalCount === 0 ? 'Henüz todo eklenmemiş' : 'Tüm todo\'lar tamamlandı! 🎉'}
            </Text>
          </View>
        ) : (
          activeTodos.map((todo) => {
            const category = getCategoryById(todo.categoryId);
            return (
              <View key={todo.id} style={styles.todoItem}>
                <TouchableOpacity 
                  style={styles.checkbox}
                  onPress={() => toggleTodo(todo.id)}
                  activeOpacity={0.7}
                >
                  <Ionicons name="ellipse-outline" size={16} color="#4A5568" />
                </TouchableOpacity>
                
                <View style={styles.todoContent}>
                  <View style={styles.todoHeader}>
                    <Text style={styles.todoText} numberOfLines={1}>
                      {todo.text}
                    </Text>
                    {category && (
                      <View style={[styles.categoryDot, { backgroundColor: category.color }]} />
                    )}
                  </View>
                  
                  {todo.dueDate && (
                    <View style={[
                      styles.dueDateBadge,
                      isOverdue(todo.dueDate) && styles.overdueBadge,
                      isDueToday(todo.dueDate) && styles.todayBadge
                    ]}>
                      <Ionicons 
                        name="time" 
                        size={10} 
                        color={isOverdue(todo.dueDate) ? "#fff" : "#4A5568"} 
                      />
                      <Text style={[
                        styles.dueDateText,
                        isOverdue(todo.dueDate) && styles.overdueText,
                        isDueToday(todo.dueDate) && styles.todayText
                      ]}>
                        {formatDate(todo.dueDate)}
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            );
          })
        )}
      </View>

      {/* Quick Add Button */}
      <TouchableOpacity 
        style={styles.quickAddButton}
        onPress={() => router.push('/todos')}
      >
        <Ionicons name="add" size={20} color="#fff" />
        <Text style={styles.quickAddText}>Hızlı Ekle</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.dark,
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.text,
    marginLeft: 8,
  },
  viewAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(45, 55, 72, 0.1)',
  },
  viewAllText: {
    fontSize: 14,
    color: '#2D3748',
    marginRight: 4,
    fontWeight: '500',
  },
  progressContainer: {
    marginBottom: 16,
  },
  progressInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  progressText: {
    fontSize: 14,
    color: '#4A5568',
  },
  progressPercentage: {
    fontSize: 14,
    fontWeight: '600',
    color: '#38A169',
  },
  progressBar: {
    height: 8,
    backgroundColor: 'rgba(74, 85, 104, 0.2)',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#38A169',
    borderRadius: 4,
  },
  todoList: {
    marginBottom: 16,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  emptyText: {
    color: '#4A5568',
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
  todoItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(74, 85, 104, 0.2)',
  },
  checkbox: {
    marginRight: 12,
    marginTop: 2,
  },
  todoContent: {
    flex: 1,
  },
  todoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  todoText: {
    flex: 1,
    fontSize: 14,
    color: '#2D3748',
    fontWeight: '500',
  },
  categoryDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginLeft: 8,
  },
  dueDateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(74, 85, 104, 0.1)',
    alignSelf: 'flex-start',
  },
  overdueBadge: {
    backgroundColor: '#E53E3E',
  },
  todayBadge: {
    backgroundColor: '#D69E2E',
  },
  dueDateText: {
    fontSize: 10,
    color: '#4A5568',
    marginLeft: 4,
    fontWeight: '500',
  },
  overdueText: {
    color: '#fff',
  },
  todayText: {
    color: '#fff',
  },
  quickAddButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2D3748',
    paddingVertical: 12,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  quickAddText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
});

export default TodoSummary;