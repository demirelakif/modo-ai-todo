import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
    Alert,
    Animated,
    Dimensions,
    KeyboardAvoidingView,
    Modal,
    PanResponder,
    Platform,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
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

const { width: screenWidth } = Dimensions.get('window');
const SWIPE_THRESHOLD = screenWidth * 0.3;
const STORAGE_KEY = '@todos_data';

const DEFAULT_CATEGORIES: TodoCategory[] = [
  { id: 'work', name: 'İş', color: '#3182CE', icon: 'briefcase' },
  { id: 'personal', name: 'Kişisel', color: '#38A169', icon: 'person' },
  { id: 'shopping', name: 'Alışveriş', color: '#D69E2E', icon: 'basket' },
  { id: 'health', name: 'Sağlık', color: '#E53E3E', icon: 'fitness' },
  { id: 'study', name: 'Eğitim', color: '#805AD5', icon: 'school' },
  { id: 'home', name: 'Ev', color: '#DD6B20', icon: 'home' },
];

export default function TodoScreen() {
  const [todos, setTodos] = useState<TodoItem[]>([]);
  const [categories] = useState<TodoCategory[]>(DEFAULT_CATEGORIES);
  const [newTodo, setNewTodo] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [draggedItem, setDraggedItem] = useState<string | null>(null);
  const [showDatePicker, setShowDatePicker] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const addTodoInputRef = useRef<TextInput>(null);

  // AsyncStorage'dan veri yükleme
  useEffect(() => {
    loadTodos();
  }, []);

  // Todos değiştiğinde kaydetme
  useEffect(() => {
    if (todos.length > 0) {
      saveTodos();
    }
  }, [todos]);

  const loadTodos = async () => {
    try {
      const storedTodos = await AsyncStorage.getItem(STORAGE_KEY);
      if (storedTodos) {
        const parsedTodos = JSON.parse(storedTodos);
        setTodos(parsedTodos);
      } else {
        // İlk kullanım için örnek veriler
        const initialTodos: TodoItem[] = [
          { 
            id: '1', 
            text: 'Proje sunumunu hazırla', 
            completed: false, 
            order: 1, 
            categoryId: 'work',
            dueDate: new Date(Date.now() + 86400000).toISOString().split('T')[0], // Yarın
            createdAt: new Date().toISOString()
          },
          { 
            id: '2', 
            text: 'Kitap oku', 
            completed: true, 
            order: 2, 
            categoryId: 'personal',
            createdAt: new Date().toISOString()
          },
          { 
            id: '3', 
            text: 'Market alışverişi', 
            completed: false, 
            order: 3, 
            categoryId: 'shopping',
            createdAt: new Date().toISOString()
          },
        ];
        setTodos(initialTodos);
      }
    } catch (error) {
      console.error('Todo yükleme hatası:', error);
    }
  };

  const saveTodos = async () => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
    } catch (error) {
      console.error('Todo kaydetme hatası:', error);
    }
  };

  // Filtrelenmiş ve sıralanmış todo'lar
  const filteredTodos = useMemo(() => {
    return todos
      .filter(todo => {
        const matchesCategory = filterCategory === 'all' || todo.categoryId === filterCategory;
        return matchesCategory;
      })
      .sort((a, b) => {
        // Önce tamamlanmamışlar, sonra tamamlananlar
        if (a.completed !== b.completed) {
          return a.completed ? 1 : -1;
        }
        // Sonra due date'e göre (yakın olanlar önce)
        if (a.dueDate && b.dueDate) {
          return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
        }
        if (a.dueDate && !b.dueDate) return -1;
        if (!a.dueDate && b.dueDate) return 1;
        // Son olarak order'a göre
        return a.order - b.order;
      });
  }, [todos, filterCategory]);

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

  const toggleTodo = (id: string) => {
    setTodos(todos.map(todo => 
      todo.id === id ? { ...todo, completed: !todo.completed } : todo
    ));
  };

  const updateTodoText = (id: string, text: string) => {
    setTodos(todos.map(todo => 
      todo.id === id ? { ...todo, text } : todo
    ));
  };

  const addTodo = () => {
    if (newTodo.trim()) {
      const maxOrder = Math.max(...todos.map(t => t.order), 0);
      const newId = Date.now().toString();
      const newTodoItem: TodoItem = { 
        id: newId, 
        text: newTodo, 
        completed: false, 
        order: maxOrder + 1,
        categoryId: selectedCategory || undefined,
        dueDate: selectedDate || undefined,
        createdAt: new Date().toISOString()
      };
      setTodos([...todos, newTodoItem]);
      setNewTodo('');
      setSelectedCategory('');
      setSelectedDate('');
      addTodoInputRef.current?.blur();
    }
  };

  const deleteTodo = (id: string) => {
    Alert.alert(
      'Todo Sil',
      'Bu todo\'yu silmek istediğinizden emin misiniz?',
      [
        { text: 'İptal', style: 'cancel' },
        { 
          text: 'Sil', 
          style: 'destructive',
          onPress: () => setTodos(todos.filter(todo => todo.id !== id))
        }
      ]
    );
  };

  const updateTodoDueDate = (id: string, dueDate: string) => {
    setTodos(todos.map(todo => 
      todo.id === id ? { ...todo, dueDate } : todo
    ));
    setShowDatePicker(null);
  };

  const removeDueDate = (id: string) => {
    setTodos(todos.map(todo => 
      todo.id === id ? { ...todo, dueDate: undefined } : todo
    ));
  };

  const reorderTodos = (fromIndex: number, toIndex: number) => {
    const sortedTodos = [...filteredTodos];
    const [movedItem] = sortedTodos.splice(fromIndex, 1);
    sortedTodos.splice(toIndex, 0, movedItem);
    
    const updatedTodos = sortedTodos.map((todo, index) => ({
      ...todo,
      order: index + 1
    }));
    
    setTodos(prevTodos => {
      const otherTodos = prevTodos.filter(t => !filteredTodos.find(ft => ft.id === t.id));
      return [...otherTodos, ...updatedTodos];
    });
  };

  const DatePickerModal: React.FC<{ todoId: string }> = ({ todoId }) => {
    const [tempDate, setTempDate] = useState('');

    const generateDateOptions = () => {
      const dates = [];
      const today = new Date();
      
      for (let i = 0; i < 7; i++) {
        const date = new Date(today);
        date.setDate(today.getDate() + i);
        dates.push({
          value: date.toISOString().split('T')[0],
          label: i === 0 ? 'Bugün' : i === 1 ? 'Yarın' : date.toLocaleDateString('tr-TR', { 
            weekday: 'long', 
            day: 'numeric', 
            month: 'short' 
          })
        });
      }
      return dates;
    };

    return (
      <Modal
        visible={showDatePicker === todoId}
        transparent
        animationType="slide"
        onRequestClose={() => setShowDatePicker(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Bitiş Tarihi Seç</Text>
            
            <ScrollView style={styles.dateOptions}>
              {generateDateOptions().map((date) => (
                <TouchableOpacity
                  key={date.value}
                  style={[
                    styles.dateOption,
                    tempDate === date.value && styles.selectedDateOption
                  ]}
                  onPress={() => setTempDate(date.value)}
                >
                  <Text style={[
                    styles.dateOptionText,
                    tempDate === date.value && styles.selectedDateOptionText
                  ]}>
                    {date.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setShowDatePicker(null)}
              >
                <Text style={styles.cancelButtonText}>İptal</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.modalButton, styles.removeButton]}
                onPress={() => {
                  removeDueDate(todoId);
                  setShowDatePicker(null);
                }}
              >
                <Text style={styles.removeButtonText}>Tarihi Kaldır</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.modalButton, styles.confirmButton]}
                onPress={() => {
                  if (tempDate) {
                    updateTodoDueDate(todoId, tempDate);
                  }
                }}
                disabled={!tempDate}
              >
                <Text style={styles.confirmButtonText}>Tamam</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    );
  };

  const SwipeableRow: React.FC<{ item: TodoItem; index: number }> = ({ item, index }) => {
    const translateX = useRef(new Animated.Value(0)).current;
    const rowOpacity = useRef(new Animated.Value(1)).current;
    const category = getCategoryById(item.categoryId);

    const panResponder = PanResponder.create({
      onMoveShouldSetPanResponder: (_, gestureState) => {
        return Math.abs(gestureState.dx) > 10 && Math.abs(gestureState.dy) < 50;
      },
      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dx < 0) {
          translateX.setValue(gestureState.dx);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dx < -SWIPE_THRESHOLD) {
          Animated.parallel([
            Animated.timing(translateX, {
              toValue: -screenWidth,
              duration: 300,
              useNativeDriver: true,
            }),
            Animated.timing(rowOpacity, {
              toValue: 0,
              duration: 300,
              useNativeDriver: true,
            })
          ]).start(() => {
            deleteTodo(item.id);
          });
        } else {
          Animated.spring(translateX, {
            toValue: 0,
            useNativeDriver: true,
          }).start();
        }
      },
    });

    return (
      <Animated.View 
        style={[
          styles.swipeContainer,
          {
            transform: [{ translateX }],
            opacity: rowOpacity,
          }
        ]}
      >
        <View style={styles.deleteBackground}>
          <Ionicons name="trash" size={24} color="#fff" />
          <Text style={styles.deleteText}>Sil</Text>
        </View>
        
        <Animated.View 
          style={[
            styles.todoItem,
            draggedItem === item.id && styles.draggedItem
          ]}
          {...panResponder.panHandlers}
        >
          <TouchableOpacity 
            style={[styles.checkbox, item.completed && styles.checkboxCompleted]}
            onPress={() => toggleTodo(item.id)}
            activeOpacity={0.7}
          >
            {item.completed && (
              <Ionicons name="checkmark" size={14} color="#4A5568" />
            )}
          </TouchableOpacity>
          
          <View style={styles.todoContent}>
            <View style={styles.todoHeader}>
              <TextInput
                style={[
                  styles.todoText,
                  item.completed && styles.todoTextCompleted
                ]}
                value={item.text}
                onChangeText={(text) => updateTodoText(item.id, text)}
                placeholder="Yapılacak ekle..."
                placeholderTextColor="#718096"
                multiline={false}
                autoCorrect={false}
                blurOnSubmit={true}
                returnKeyType="done"
              />
              
              {category && (
                <View style={[styles.categoryBadge, { backgroundColor: category.color }]}>
                  <Ionicons name={category.icon as any} size={12} color="#fff" />
                  <Text style={styles.categoryText}>{category.name}</Text>
                </View>
              )}
            </View>
            
            {item.dueDate && (
              <TouchableOpacity 
                style={[
                  styles.dueDateBadge,
                  isOverdue(item.dueDate) && styles.overdueBadge,
                  isDueToday(item.dueDate) && styles.todayBadge
                ]}
                onPress={() => setShowDatePicker(item.id)}
              >
                <Ionicons 
                  name="calendar" 
                  size={12} 
                  color={isOverdue(item.dueDate) ? "#fff" : "#718096"} 
                />
                <Text style={[
                  styles.dueDateText,
                  isOverdue(item.dueDate) && styles.overdueText,
                  isDueToday(item.dueDate) && styles.todayText
                ]}>
                  {formatDate(item.dueDate)}
                </Text>
              </TouchableOpacity>
            )}
          </View>
          
          <View style={styles.todoActions}>
            {!item.dueDate && (
              <TouchableOpacity 
                style={styles.actionButton}
                onPress={() => setShowDatePicker(item.id)}
              >
                <Ionicons name="calendar-outline" size={16} color="#718096" />
              </TouchableOpacity>
            )}
            
            <TouchableOpacity 
              style={styles.dragHandle}
              activeOpacity={0.7}
            >
              <Ionicons name="reorder-three" size={20} color="#718096" />
            </TouchableOpacity>
          </View>
        </Animated.View>

        <DatePickerModal todoId={item.id} />
      </Animated.View>
    );
  };

  const completedCount = todos.filter(todo => todo.completed).length;
  const totalCount = todos.length;

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView 
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        {/* Header */}
        <View style={styles.screenHeader}>
          <View style={styles.headerLeft}>
            <Ionicons name="checkmark-circle" size={28} color="#38A169" />
            <View style={styles.headerText}>
              <Text style={styles.screenTitle}>Yapılacaklar</Text>
              <Text style={styles.screenSubtitle}>
                {completedCount}/{totalCount} tamamlandı
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.todoContainer}>
          {/* Category Filter */}
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            style={styles.categoryFilter}
            contentContainerStyle={styles.categoryFilterContent}
          >
            <TouchableOpacity
              style={[
                styles.categoryFilterItem,
                filterCategory === 'all' && styles.activeCategoryFilter
              ]}
              onPress={() => setFilterCategory('all')}
            >
              <Text style={[
                styles.categoryFilterText,
                filterCategory === 'all' && styles.activeCategoryFilterText
              ]}>
                Tümü
              </Text>
            </TouchableOpacity>
            
            {categories.map((category) => (
              <TouchableOpacity
                key={category.id}
                style={[
                  styles.categoryFilterItem,
                  filterCategory === category.id && styles.activeCategoryFilter,
                  { borderColor: category.color }
                ]}
                onPress={() => setFilterCategory(category.id)}
              >
                <Ionicons name={category.icon as any} size={14} color={category.color} />
                <Text style={[
                  styles.categoryFilterText,
                  filterCategory === category.id && styles.activeCategoryFilterText
                ]}>
                  {category.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Todo List */}
          <ScrollView 
            style={styles.todoList}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="always"
            nestedScrollEnabled={true}
          >
            {filteredTodos.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Ionicons name="clipboard-outline" size={48} color="#718096" />
                <Text style={styles.emptyText}>
                  {filterCategory !== 'all' 
                    ? 'Bu kategoride todo bulunamadı' 
                    : 'Henüz todo eklenmemiş'}
                </Text>
              </View>
            ) : (
              filteredTodos.map((item, index) => (
                <SwipeableRow key={item.id} item={item} index={index} />
              ))
            )}
          </ScrollView>
          
          {/* Add Todo */}
          <View style={styles.addTodoContainer}>
            {/* Category Selection */}
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false}
              style={styles.categorySelection}
            >
              {categories.map((category) => (
                <TouchableOpacity
                  key={category.id}
                  style={[
                    styles.categoryOption,
                    selectedCategory === category.id && { backgroundColor: category.color }
                  ]}
                  onPress={() => setSelectedCategory(
                    selectedCategory === category.id ? '' : category.id
                  )}
                >
                  <Ionicons 
                    name={category.icon as any} 
                    size={16} 
                    color={selectedCategory === category.id ? "#fff" : category.color} 
                  />
                </TouchableOpacity>
              ))}
            </ScrollView>

            <View style={styles.addInputContainer}>
              <TextInput
                ref={addTodoInputRef}
                style={styles.addTodoInput}
                value={newTodo}
                onChangeText={setNewTodo}
                placeholder="Yeni yapılacak ekle..."
                placeholderTextColor="#718096"
                onSubmitEditing={addTodo}
                returnKeyType="done"
                autoCorrect={false}
                blurOnSubmit={true}
              />
              
              <TouchableOpacity 
                style={styles.dateButton}
                onPress={() => {
                  const today = new Date().toISOString().split('T')[0];
                  setSelectedDate(selectedDate ? '' : today);
                }}
              >
                <Ionicons 
                  name={selectedDate ? "calendar" : "calendar-outline"} 
                  size={16} 
                  color={selectedDate ? "#3182CE" : "#718096"} 
                />
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.addButton, !newTodo.trim() && styles.addButtonDisabled]} 
                onPress={addTodo}
                disabled={!newTodo.trim()}
                activeOpacity={0.7}
              >
                <Ionicons name="add" size={20} color={!newTodo.trim() ? "#718096" : "#4A5568"} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Instructions */}
          <View style={styles.instructionsContainer}>
            <Text style={styles.instructionText}>
              💡 Sola kaydır: Sil • Takvim: Tarih ekle • Renkli: Kategori
            </Text>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#1A202C',
  },
  container: {
    flex: 1,
  },
  screenHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#1A202C',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerText: {
    marginLeft: 12,
  },
  screenTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#E2E8F0',
  },
  screenSubtitle: {
    fontSize: 14,
    color: '#A0AEC0',
    marginTop: 2,
  },
  todoContainer: {
    flex: 1,
    backgroundColor: '#4A5568',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
  },
  categoryFilter: {
    marginBottom: 16,
  },
  categoryFilterContent: {
    paddingRight: 16,
  },
  categoryFilterItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#718096',
    backgroundColor: 'transparent',
  },
  activeCategoryFilter: {
    backgroundColor: '#2D3748',
    borderColor: '#E2E8F0',
  },
  categoryFilterText: {
    fontSize: 12,
    color: '#A0AEC0',
    marginLeft: 4,
  },
  activeCategoryFilterText: {
    color: '#E2E8F0',
  },
  todoList: {
    flex: 1,
  },
  swipeContainer: {
    marginBottom: 12,
  },
  deleteBackground: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: '#E53E3E',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    borderRadius: 8,
    width: 80,
  },
  deleteText: {
    color: '#fff',
    fontSize: 12,
    marginTop: 4,
  },
  todoItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#4A5568',
    borderBottomWidth: 1,
    borderBottomColor: '#718096',
    paddingBottom: 12,
    paddingRight: 8,
  },
  draggedItem: {
    backgroundColor: '#2D3748',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderWidth: 2,
    borderColor: '#718096',
    borderRadius: 3,
    marginRight: 12,
    marginTop: 8,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  checkboxCompleted: {
    backgroundColor: '#A0AEC0',
    borderColor: '#A0AEC0',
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
    color: '#E2E8F0',
    paddingVertical: 8,
    paddingHorizontal: 4,
    minHeight: 32,
  },
  todoTextCompleted: {
    textDecorationLine: 'line-through',
    color: '#A0AEC0',
  },
  categoryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginLeft: 8,
  },
  categoryText: {
    fontSize: 10,
    color: '#fff',
    marginLeft: 4,
    fontWeight: '600',
  },
  dueDateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: '#2D3748',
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
    color: '#718096',
    marginLeft: 4,
  },
  overdueText: {
    color: '#fff',
  },
  todayText: {
    color: '#fff',
  },
  todoActions: {
    flexDirection: 'column',
    alignItems: 'center',
  },
  actionButton: {
    padding: 8,
    marginBottom: 4,
  },
  dragHandle: {
    padding: 8,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    color: '#718096',
    fontSize: 14,
    marginTop: 12,
    textAlign: 'center',
  },
  addTodoContainer: {
    marginTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#718096',
    paddingTop: 16,
  },
  categorySelection: {
    marginBottom: 12,
  },
  categoryOption: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
    backgroundColor: '#2D3748',
  },
  addInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  addTodoInput: {
    flex: 1,
    fontSize: 14,
    color: '#E2E8F0',
    borderBottomWidth: 1,
    borderBottomColor: '#718096',
    paddingVertical: 8,
    paddingHorizontal: 4,
    marginRight: 8,
    minHeight: 36,
  },
  dateButton: {
    padding: 8,
    marginRight: 8,
  },
  addButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#718096',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addButtonDisabled: {
    backgroundColor: '#2D3748',
  },
  instructionsContainer: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#718096',
  },
  instructionText: {
    fontSize: 12,
    color: '#A0AEC0',
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#2D3748',
    borderRadius: 12,
    padding: 20,
    width: '80%',
    maxHeight: '60%',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#E2E8F0',
    textAlign: 'center',
    marginBottom: 16,
  },
  dateOptions: {
    maxHeight: 200,
  },
  dateOption: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    backgroundColor: '#4A5568',
  },
  selectedDateOption: {
    backgroundColor: '#3182CE',
  },
  dateOptionText: {
    color: '#E2E8F0',
    textAlign: 'center',
  },
  selectedDateOptionText: {
    color: '#fff',
    fontWeight: '600',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  modalButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    marginHorizontal: 4,
  },
  cancelButton: {
    backgroundColor: '#718096',
  },
  removeButton: {
    backgroundColor: '#E53E3E',
  },
  confirmButton: {
    backgroundColor: '#38A169',
  },
  cancelButtonText: {
    color: '#fff',
    textAlign: 'center',
  },
  removeButtonText: {
    color: '#fff',
    textAlign: 'center',
  },
  confirmButtonText: {
    color: '#fff',
    textAlign: 'center',
    fontWeight: '600',
  },
});