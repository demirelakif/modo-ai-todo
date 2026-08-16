"use client";

import AddTodoBottomSheet from "@/components/BottomSheets/AddTodoBottomSheet";
import EditTodoBottomSheet from "@/components/BottomSheets/EditTodoBottomSheet";
import FilterBottomSheet from "@/components/BottomSheets/FilterBottomSheet";
import CalendarStrip from "@/components/Calendar/CalendarStrip";
import MonthlyCalendarModal from "@/components/Calendar/MonthlyCalendarModal";
import Header from "@/components/Header/Header";
import DailyTimeline from "@/components/Timeline/DailyTimeline";
import QuickScheduleChangeModal from "@/components/Timeline/QuickScheduleChangeModal";
import { BORDER_RADIUS, FONT_SIZES, SPACING } from "@/constants/AppConstants";
import { Colors } from "@/constants/Colors";
import { parseNaturalLanguageToTodos } from "@/services/geminiService";
import {
  isAiGatewayConfigured,
  type TodoParseResult,
} from "@/services/ai/gatewayClient";
import { useTodoStore } from "@/stores/todoStore";
import { useScheduleStore } from "@/stores/scheduleStore";
import { useGoalStore } from "@/stores/goalStore";
import { getTodoScheduledStart, type Todo } from "@/types/todo";
import type { Commitment, ScheduleData } from "@/types/schedule";
import type { CalendarDayStatus } from "@/types/calendar";
import { addLocalDays, getNextOccurrence, isSameLocalDay } from "@/utils/dateUtils";
import {
  createPlanProposal,
  dateAtMinute,
  getDayCapacity,
  getPlacementConflict,
} from "@/utils/planningEngine";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { router } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  PanResponder,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function TodoScreen() {
  const {
    initializeTodos,
    addTodo,
    addTodos,
    updateTodo,
    deleteTodo,
    toggleTodo,
    applyPlanChanges,
    markTodoMissed,
    restoreDeletedTodo,
    clearDeletedTodo,
    lastDeletedTodo,
    todos,
    getTodosByDate,
    category,
    setCategory,
    description,
    setDescription,
    inputText,
    setInputText,
    title,
    setTitle,
    priority,
    setPriority,
    durationMinutes,
    setDurationMinutes,
    recurrence,
    setRecurrence,
    reminderEnabled,
    setReminderEnabled,
    subtasksText,
    setSubtasksText,
  } = useTodoStore();

  const availability = useScheduleStore((state) => state.availability);
  const goals = useGoalStore((state) => state.goals);
  const goalTitles = useMemo(() => new Map(goals.map((goal) => [goal.id, goal.title])), [goals]);
  const commitments = useScheduleStore((state) => state.commitments);
  const preferences = useScheduleStore((state) => state.preferences);
  const schedule = useMemo(
    () => ({ availability, commitments, preferences }),
    [availability, commitments, preferences]
  );
  const addCommitments = useScheduleStore((state) => state.addCommitments);
  const setAvailability = useScheduleStore((state) => state.setAvailability);

  const insets = useSafeAreaInsets();
  const [aiLoading, setAiLoading] = useState(false);
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [filterPriority, setFilterPriority] = useState<string>("all");
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [addMode, setAddMode] = useState<"ai" | "manual">("ai");
  const [editingTodo, setEditingTodo] = useState<Todo | null>(null);
  const [showDailyChange, setShowDailyChange] = useState(false);
  const [timelineExpanded, setTimelineExpanded] = useState(false);
  const [monthVisible, setMonthVisible] = useState(false);
  const [draftStartMinute, setDraftStartMinute] = useState<number>();
  const [manualScheduleEnabled, setManualScheduleEnabled] = useState(false);
  const [manualDate, setManualDate] = useState(new Date());
  const [manualStartMinute, setManualStartMinute] = useState(9 * 60);
  const [focusedTodoId, setFocusedTodoId] = useState<string>();
  const [focusEndsAt, setFocusEndsAt] = useState<number>();
  const [focusNow, setFocusNow] = useState(Date.now());

  // Bottom Sheet refs
  const addBottomSheetRef = useRef<BottomSheetModal>(null);
  const filterBottomSheetRef = useRef<BottomSheetModal>(null);
  const editBottomSheetRef = useRef<BottomSheetModal>(null);

  useEffect(() => {
    initializeTodos();
  }, [initializeTodos]);

  useEffect(() => {
    if (!focusEndsAt) return;
    const timer = setInterval(() => setFocusNow(Date.now()), 1_000);
    return () => clearInterval(timer);
  }, [focusEndsAt]);

  const handleOpenAddSheet = useCallback(() => {
    setDraftStartMinute(undefined);
    setManualScheduleEnabled(false);
    setManualDate(new Date(selectedDate));
    setManualStartMinute(9 * 60);
    setRecurrence("none");
    setAddMode("ai");
    addBottomSheetRef.current?.present();
  }, [selectedDate, setRecurrence]);

  const handleCloseAddSheet = useCallback(() => {
    addBottomSheetRef.current?.dismiss();
    setDraftStartMinute(undefined);
  }, []);

  const handleOpenFilterSheet = useCallback(() => {
    filterBottomSheetRef.current?.present();
  }, []);

  const handleCloseFilterSheet = useCallback(() => {
    filterBottomSheetRef.current?.dismiss();
  }, []);

  const handleOpenEditSheet = useCallback((todo: Todo) => {
    setEditingTodo(todo);
    requestAnimationFrame(() => {
      editBottomSheetRef.current?.present();
    });
  }, []);

  const handleCloseEditSheet = useCallback(() => {
    editBottomSheetRef.current?.dismiss();
    setEditingTodo(null);
  }, []);

  const handleOpenTaskFromExpanded = useCallback((todo: Todo) => {
    handleOpenEditSheet(todo);
  }, [handleOpenEditSheet]);

  const shiftSelectedDate = useCallback((days: number) => {
    setSelectedDate((current) => addLocalDays(current, days));
  }, []);

  const dateSwipeResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_event, gesture) =>
          Math.abs(gesture.dx) > 18 && Math.abs(gesture.dx) > Math.abs(gesture.dy),
        onPanResponderRelease: (_event, gesture) => {
          if (gesture.dx > 55) shiftSelectedDate(-1);
          if (gesture.dx < -55) shiftSelectedDate(1);
        },
      }),
    [shiftSelectedDate]
  );

  const handleOpenAddAtMinute = useCallback((startMinute: number) => {
    setDraftStartMinute(startMinute);
    setManualScheduleEnabled(true);
    setManualDate(new Date(selectedDate));
    setManualStartMinute(startMinute);
    setAddMode("manual");
    setDurationMinutes(30);
    setRecurrence("none");
    addBottomSheetRef.current?.present();
  }, [selectedDate, setDurationMinutes, setRecurrence]);

  const resetForm = () => {
    setInputText("");
    setTitle("");
    setDescription("");
    setPriority("medium");
    setCategory("personal");
    setDurationMinutes(30);
    setRecurrence("none");
    setReminderEnabled(false);
    setSubtasksText("");
  };

  const confirmParsedTodos = (result: TodoParseResult) =>
    new Promise<boolean>((resolve) => {
      const preview = result.todos
        .slice(0, 6)
        .map((todo, index) => {
          const details = [
            todo.durationMinutes ? `${todo.durationMinutes} dk` : undefined,
            todo.subtasks.length > 0 ? `${todo.subtasks.length} alt adım` : undefined,
            todo.timingIntent === "exact"
              ? "sabit saat"
              : todo.timingIntent === "deadline"
                ? "son tarih"
                : "boş zamana planlanacak",
          ].filter(Boolean);
          return `${index + 1}. ${todo.title}${details.length ? ` (${details.join(" · ")})` : ""}`;
        })
        .join("\n");
      const extra = result.todos.length > 6 ? `\n+${result.todos.length - 6} görev daha` : "";
      const fallbackMessage =
        result.source === "local"
          ? result.fallbackReason === "not_configured"
            ? "AI gateway bağlı değil. Aşağıdaki sonuç yalnızca cihazdaki temel kurallarla hazırlandı; AI tarafından bölünmedi."
            : "AI servisine ulaşılamadı. Aşağıdaki sonuç cihazdaki temel kurallarla hazırlandı."
          : "AI metni aşağıdaki görevlere dönüştürdü.";

      Alert.alert(
        result.source === "gateway" ? "AI görev önerisi" : "Temel ayrıştırma sonucu",
        `${fallbackMessage}\n\n${preview}${extra}`,
        [
          { text: "Vazgeç", style: "cancel", onPress: () => resolve(false) },
          {
            text: result.source === "gateway" ? "Görevleri ekle" : "Yine de ekle",
            onPress: () => resolve(true),
          },
        ],
        { cancelable: true, onDismiss: () => resolve(false) }
      );
    });

  const handleAddAITodos = async () => {
    if (!inputText.trim()) {
      Alert.alert("Uyarı", "Lütfen bir metin girin.");
      return;
    }

    setAiLoading(true);
    try {
      const parseResult = await parseNaturalLanguageToTodos(inputText);
      const parsedTodos = parseResult.todos;

      if (parsedTodos.length === 0) {
        Alert.alert(
          "Uyarı",
          "Todo oluşturulamadı. Lütfen daha açık bir metin yazın."
        );
        return;
      }

      if (!(await confirmParsedTodos(parseResult))) return;

      const newTodos: Todo[] = parsedTodos.map((parsed) => {
        const parsedDate = parsed.dueAt ? new Date(parsed.dueAt) : undefined;
        // A user-provided calendar day must remain on that day. A date-only
        // expression uses the parser's sensible default time and stays movable.
        const scheduledStartAt = parsed.timingIntent === "exact" || parsed.timingIntent === "deadline" ? parsedDate : undefined;
        const deadlineAt = parsed.timingIntent === "deadline" ? parsedDate : undefined;
        return {
          id: Date.now().toString() + Math.random().toString(),
          title: parsed.title,
          description: parsed.description,
          priority: parsed.priority,
          category: parsed.category,
          completed: false,
          createdAt: new Date(),
          dueDate: scheduledStartAt,
          scheduledStartAt,
          deadlineAt,
          durationMinutes: parsed.durationMinutes,
          scheduleType: "flexible",
          planningStatus: scheduledStartAt ? "planned" : "inbox",
          // Exact means "start here", not "the user may never move this".
          locked: false,
          recurrence: parsed.recurrence,
          reminderOffsetsMinutes: parsed.reminderOffsetsMinutes,
          subtasks: parsed.subtasks.map((subtask, index) => ({
            id: `${Date.now()}-${index}-${Math.random().toString(36).slice(2)}`,
            title: subtask.title,
            completed: false,
          })),
        };
      });

      const newTodoIds = new Set(newTodos.map((todo) => todo.id));
      const fixedContext = todos.filter(
        (todo) =>
          todo.completed ||
          todo.locked ||
          todo.scheduleType === "fixed" ||
          todo.planningStatus === "planned"
      );
      const autoPlan = createPlanProposal({
        todos: [...fixedContext, ...newTodos],
        schedule,
        startDate: new Date(),
        days: 14,
      });
      const newTaskPlanChanges = autoPlan.changes.filter((change) =>
        newTodoIds.has(change.todoId)
      );
      await addTodos(newTodos);
      if (newTaskPlanChanges.length > 0) {
        await applyPlanChanges(newTaskPlanChanges);
      }
      resetForm();
      handleCloseAddSheet();

      Alert.alert(
        "Başarılı! 🎉",
        parseResult.source === "gateway"
          ? `${newTodos.length} görev AI ile oluşturuldu; ${newTaskPlanChanges.length} tanesi boş zamanlarına yerleştirildi.`
          : `${newTodos.length} görev temel ayrıştırmayla eklendi; ${newTaskPlanChanges.length} tanesi boş zamanlarına yerleştirildi.`
      );
    } catch (error) {
      console.error("Todo ekleme hatası:", error);
      Alert.alert(
        "Hata",
        "Todo'lar eklenirken bir hata oluştu. İnternet bağlantınızı kontrol edin."
      );
    } finally {
      setAiLoading(false);
    }
  };

  const handleAddManualTodo = async () => {
    if (!title.trim()) {
      Alert.alert("Uyarı", "Lütfen todo başlığı girin.");
      return;
    }

    const manualDueAt = manualScheduleEnabled ? dateAtMinute(manualDate, manualStartMinute) : undefined;

    const newTodo: Todo = {
      id: Date.now().toString() + Math.random().toString(),
      title: title,
      description: description || undefined,
      priority: priority,
      category: category,
      completed: false,
      createdAt: new Date(),
      dueDate: manualDueAt,
      scheduledStartAt: manualDueAt,
      durationMinutes,
      scheduleType: "flexible",
      planningStatus: manualDueAt ? "planned" : "inbox",
      locked: false,
      recurrence,
      reminderOffsetsMinutes: reminderEnabled ? [0] : [],
      subtasks: subtasksText
        .split("\n")
        .map((item) => item.trim())
        .filter(Boolean)
        .slice(0, 10)
        .map((item, index) => ({
          id: `${Date.now()}-${index}-${Math.random().toString(36).slice(2)}`,
          title: item,
          completed: false,
        })),
      // Note: goalId is optional and not set for independent todos
    };

    const saveTodo = async () => {
      let createdCount = 1;
      if (manualDueAt && recurrence !== "none") {
        const seriesTodos: Todo[] = [newTodo];
        const horizon = addLocalDays(manualDueAt, 30);
        let occurrence = getNextOccurrence(manualDueAt, recurrence);
        while (occurrence && occurrence <= horizon) {
          seriesTodos.push({
            ...newTodo,
            id: `${Date.now()}-${seriesTodos.length}-${Math.random().toString(36).slice(2)}`,
            createdAt: new Date(),
            dueDate: occurrence,
            scheduledStartAt: occurrence,
            recurrenceParentId: newTodo.id,
            subtasks: newTodo.subtasks.map((subtask, index) => ({ ...subtask, id: `${Date.now()}-${seriesTodos.length}-${index}-${Math.random().toString(36).slice(2)}` })),
          });
          occurrence = getNextOccurrence(occurrence, recurrence);
        }
        await addTodos(seriesTodos);
        createdCount = seriesTodos.length;
      } else {
        await addTodo(newTodo);
      }
      let placed = Boolean(manualDueAt);
      if (!manualDueAt) {
        const fixedContext = todos.filter((todo) => todo.completed || todo.locked || todo.scheduleType === "fixed" || todo.planningStatus === "planned");
        const proposal = createPlanProposal({ todos: [...fixedContext, newTodo], schedule, startDate: new Date(), days: 30 });
        const change = proposal.changes.find((item) => item.todoId === newTodo.id);
        if (change) {
          await applyPlanChanges([change]);
          placed = true;
        }
      }
      resetForm();
      handleCloseAddSheet();
      Alert.alert(
        "Görev eklendi ✅",
        recurrence !== "none" && manualDueAt
          ? `${createdCount} tekrar aynı saatte takvime yerleştirildi. Seriyi Ayarlar’dan yönetebilirsin.`
          : placed
            ? "Görev programındaki uygun saate yerleştirildi."
            : "Uygun boşluk bulunamadı; görev planlanmamış olarak kaydedildi."
      );
    };

    if (manualDueAt) {
      const conflict = getPlacementConflict(newTodo, manualDate, manualStartMinute, schedule, todos);
      if (conflict) {
        Alert.alert("Seçilen saatte çakışma var", `${conflict.message}\n\nGörevi yine de bu saate ekleyebilirsin.`, [
          { text: "Saati değiştir", style: "cancel" },
          { text: "Yine de ekle", onPress: () => void saveTodo() },
        ]);
        return;
      }
    }
    await saveTodo();
  };

  const handleSubmit = () => {
    if (addMode === "ai") {
      handleAddAITodos();
    } else {
      handleAddManualTodo();
    }
  };

  const handleEditTodo = async (updatedTodo: Todo) => {
    await updateTodo(updatedTodo.id, updatedTodo);
    Alert.alert("Başarılı! ✅", "Todo başarıyla güncellendi.");
  };

  const getFilteredTodos = () => {
    const dateTodos = getTodosByDate(selectedDate);
    return dateTodos.filter((todo) => {
      const categoryMatch =
        filterCategory === "all" || todo.category === filterCategory;
      const priorityMatch =
        filterPriority === "all" || todo.priority === filterPriority;
      return categoryMatch && priorityMatch;
    });
  };

  const visibleTodos = getFilteredTodos();
  const timelineTodos = visibleTodos.filter((todo) => {
    const start = getTodoScheduledStart(todo);
    return start && isSameLocalDay(start, selectedDate);
  });
  const pendingCount = timelineTodos.filter((todo) => !todo.completed).length;
  const completedCount = timelineTodos.length - pendingCount;
  const nextTodo = [...timelineTodos]
    .filter((todo) => !todo.completed)
    .sort(
      (left, right) =>
        (getTodoScheduledStart(left)?.getTime() ?? Number.MAX_SAFE_INTEGER) -
        (getTodoScheduledStart(right)?.getTime() ?? Number.MAX_SAFE_INTEGER)
    )[0];
  const nextTodoStart = nextTodo ? getTodoScheduledStart(nextTodo) : undefined;
  const nextTodoDuration = nextTodo
    ? nextTodo.remainingMinutes ?? nextTodo.durationMinutes ?? 30
    : 0;
  const nextTodoEnd = nextTodoStart
    ? new Date(nextTodoStart.getTime() + nextTodoDuration * 60_000)
    : undefined;
  const nextTodoIsFocused = nextTodo?.id === focusedTodoId;
  const focusRemainingSeconds = focusEndsAt
    ? Math.max(0, Math.ceil((focusEndsAt - focusNow) / 1_000))
    : 0;
  const formatFocusCountdown = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const rest = seconds % 60;
    return `${String(minutes).padStart(2, "0")}:${String(rest).padStart(2, "0")}`;
  };
  const formatFocusTime = (date: Date) =>
    date.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
  const overdueCount = todos.filter(
    (todo) => {
      const start = getTodoScheduledStart(todo);
      const end = start
        ? new Date(start.getTime() + (todo.remainingMinutes ?? todo.durationMinutes ?? 30) * 60_000)
        : undefined;
      return !todo.completed && end && end < new Date();
    }
  ).length;
  const unplannedCount = todos.filter(
    (todo) =>
      !todo.completed &&
      (todo.planningStatus === "inbox" || todo.planningStatus === "missed")
  ).length;
  const capacity = getDayCapacity(selectedDate, schedule, timelineTodos);

  const getCalendarDayStatus = useCallback((date: Date): CalendarDayStatus => {
    const dayTodos = getTodosByDate(date);
    const active = dayTodos.filter((todo) => !todo.completed);
    const overdue = active.filter((todo) => {
      const start = getTodoScheduledStart(todo);
      if (!start) return false;
      return start.getTime() + (todo.remainingMinutes ?? todo.durationMinutes ?? 30) * 60_000 < Date.now();
    }).length;
    const intervals = active
      .flatMap((todo) => {
        const start = getTodoScheduledStart(todo);
        return start
          ? [{ start: start.getHours() * 60 + start.getMinutes(), end: start.getHours() * 60 + start.getMinutes() + (todo.remainingMinutes ?? todo.durationMinutes ?? 30) }]
          : [];
      })
      .sort((left, right) => left.start - right.start);
    const hasConflict = intervals.some((item, index) => index > 0 && item.start < intervals[index - 1].end);
    return {
      total: dayTodos.length,
      pending: active.length,
      completed: dayTodos.length - active.length,
      overdue,
      hasConflict,
    };
  }, [getTodosByDate]);

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    return hours > 0 ? `${hours}s${rest ? ` ${rest}dk` : ""}` : `${rest}dk`;
  };

  const proposePlan = (scheduleOverride?: ScheduleData) => {
    const activeSchedule = scheduleOverride ?? schedule;
    const proposal = createPlanProposal({ todos, schedule: activeSchedule, startDate: new Date(), days: 14 });
    if (proposal.changes.length === 0) {
      Alert.alert(
        "Plan değişmedi",
        proposal.unscheduledTodoIds.length > 0
          ? `${proposal.unscheduledTodoIds.length} görev için uygun boşluk bulunamadı. Program saatlerini genişletebilirsin.`
          : "Planlanması gereken gecikmiş veya gelen kutusunda görev yok."
      );
      return;
    }
    const preview = proposal.changes
      .slice(0, 5)
      .map((change) => {
        const todo = todos.find((item) => item.id === change.todoId);
        return `• ${todo?.title ?? "Görev"}: ${change.to.toLocaleString("tr-TR", { weekday: "short", hour: "2-digit", minute: "2-digit" })}`;
      })
      .join("\n");
    Alert.alert(
      "Yeni plan önerisi",
      `${preview}${proposal.changes.length > 5 ? `\n+${proposal.changes.length - 5} görev daha` : ""}${proposal.unscheduledTodoIds.length ? `\n\n${proposal.unscheduledTodoIds.length} görev boşluk bulunamadığı için taşınmadı.` : ""}`,
      [
        { text: "İptal", style: "cancel" },
        { text: "Planı uygula", onPress: () => void applyPlanChanges(proposal.changes) },
      ]
    );
  };

  const applyDailyChange = async (commitments: Commitment[], unavailableWeekdays: number[]) => {
    const nextSchedule: ScheduleData = {
      ...schedule,
      commitments: [...schedule.commitments, ...commitments],
      availability: schedule.availability.filter(
        (item) => !unavailableWeekdays.includes(item.weekday)
      ),
    };
    await Promise.all([
      addCommitments(commitments),
      unavailableWeekdays.length > 0
        ? setAvailability(nextSchedule.availability)
        : Promise.resolve(),
    ]);
    proposePlan(nextSchedule);
  };

  const handleDropTask = (todoId: string, startMinute: number) => {
    const todo = todos.find((item) => item.id === todoId);
    if (!todo) return false;
    const next = dateAtMinute(selectedDate, startMinute);
    const place = () => void updateTodo(todo.id, { dueDate: next, scheduledStartAt: next, planningStatus: "planned", locked: false });
    const conflict = getPlacementConflict(todo, selectedDate, startMinute, schedule, todos);
    if (conflict) {
      Alert.alert("Bu saatte bir çakışma var", `${conflict.message}\n\nGörevi yine de bu saate koyabilirsin.`, [
        { text: "Vazgeç", style: "cancel" },
        { text: "Yine de yerleştir", onPress: place },
      ]);
      return false;
    }
    place();
    return true;
  };

  const reviewMissedTodo = (todo: Todo) => {
    const duration = todo.remainingMinutes ?? todo.durationMinutes ?? 30;
    Alert.alert(todo.title, "Bu görev için ne oldu?", [
      { text: "Tamamlandı", onPress: () => void toggleTodo(todo.id) },
      { text: "Bir kısmını yaptım", onPress: () => void markTodoMissed(todo.id, Math.max(15, Math.ceil(duration / 2 / 15) * 15)) },
      { text: "Yeniden planla", onPress: () => void markTodoMissed(todo.id, duration) },
      { text: "Vazgeç", style: "destructive", onPress: () => void deleteTodo(todo.id) },
      { text: "İptal", style: "cancel" },
    ]);
  };

  const handleReschedule = () => proposePlan();

  return (
    <View style={styles.container}>
      <Header
        title={isSameLocalDay(selectedDate, new Date()) ? "Bugün" : "Görevler"}
        showBackButton={false}
      />

      <CalendarStrip
        selectedDate={selectedDate}
        onDateSelect={setSelectedDate}
        getDayStatus={getCalendarDayStatus}
        onOpenMonth={() => setMonthVisible(true)}
      />

      <View style={styles.actionBar}>
        <TouchableOpacity
          style={styles.addButton}
          onPress={handleOpenAddSheet}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Yeni görev oluştur"
        >
          <FontAwesome name="magic" size={20} color={Colors.white} />
          <Text style={styles.addButtonText}>Aklındakini yaz</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.filterButton}
          onPress={() => router.push("/schedule" as never)}
          accessibilityRole="button"
          accessibilityLabel="Haftalık programı düzenle"
        >
          <FontAwesome name="calendar" size={18} color={Colors.primary} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.filterButton}
          onPress={handleOpenFilterSheet}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Görevleri filtrele"
        >
          <FontAwesome name="filter" size={18} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      <View style={styles.todosContainer}>
        {!schedule.preferences.setupCompleted && (
          <TouchableOpacity style={styles.setupBanner} onPress={() => router.push("/schedule" as never)}>
            <FontAwesome name="clock-o" size={20} color={Colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={styles.setupTitle}>Programını 1 dakikada oluştur</Text>
              <Text style={styles.focusSubtitle}>Modo görevleri yalnızca boş saatlerine yerleştirsin.</Text>
            </View>
            <FontAwesome name="chevron-right" size={14} color={Colors.primary} />
          </TouchableOpacity>
        )}
        {schedule.preferences.setupCompleted &&
          isSameLocalDay(selectedDate, new Date()) && (
            <TouchableOpacity style={styles.dailyQuestion} onPress={() => setShowDailyChange(true)}>
              <FontAwesome
                name={schedule.preferences.morningCheckIn && new Date().getHours() < 12 ? "sun-o" : "calendar-plus-o"}
                size={18}
                color={Colors.warning}
              />
              <Text style={styles.dailyQuestionText}>
                {schedule.preferences.morningCheckIn && new Date().getHours() < 12
                  ? "Bugünkü planında değişen bir şey var mı?"
                  : "Bugüne tek seferlik meşguliyet ekle"}
              </Text>
              <Text style={styles.checkInAction}>Kısaca yaz</Text>
            </TouchableOpacity>
          )}
        {nextTodo && nextTodoStart && nextTodoEnd && (
          <View style={styles.nextTodoCard}>
            <View style={[styles.nextTodoIcon, nextTodoIsFocused && styles.focusedTodoIcon]}>
              <FontAwesome name={nextTodoIsFocused ? "hourglass-half" : "play"} size={14} color={Colors.white} />
            </View>
            <TouchableOpacity
              style={styles.nextTodoCopy}
              onPress={() => handleOpenEditSheet(nextTodo)}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel={`${nextTodo.title} görev ayrıntılarını aç`}
            >
              <Text style={styles.nextTodoEyebrow}>{nextTodoIsFocused ? "ODAKTA" : "SIRADAKİ GÖREV"}</Text>
              <Text style={styles.nextTodoTitle} numberOfLines={1}>
                {nextTodoIsFocused ? "Şu anda: " : `Şimdi: ${nextTodoDuration} dk `}{nextTodo.title}
              </Text>
              <Text style={styles.nextTodoMeta} numberOfLines={1}>
                {nextTodoIsFocused
                  ? `${formatFocusCountdown(focusRemainingSeconds)} kaldı`
                  : `${nextTodo.goalId ? `Hedef: ${goalTitles.get(nextTodo.goalId) ?? "Hedef"}` : "Bağımsız görev"} · ${formatFocusTime(nextTodoStart)}–${formatFocusTime(nextTodoEnd)}`}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.focusAction, nextTodoIsFocused && styles.completeFocusAction]}
              onPress={() => {
                if (nextTodoIsFocused) {
                  setFocusedTodoId(undefined);
                  setFocusEndsAt(undefined);
                  void toggleTodo(nextTodo.id);
                  return;
                }
                const now = Date.now();
                setFocusNow(now);
                setFocusedTodoId(nextTodo.id);
                setFocusEndsAt(now + nextTodoDuration * 60_000);
              }}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={nextTodoIsFocused ? "Görevi tamamla" : "Göreve başla"}
            >
              <Text style={styles.focusActionText}>{nextTodoIsFocused ? "Tamamla" : "Başla"}</Text>
            </TouchableOpacity>
          </View>
        )}
        <View style={styles.focusSummary}>
          <View style={styles.focusCopy}>
            <Text style={styles.focusTitle}>
              {pendingCount > 0 ? `${pendingCount} görev kaldı` : "Bugün tamam 🎉"}
            </Text>
            <Text style={styles.focusSubtitle}>
              {formatDuration(capacity.plannedMinutes)} / {formatDuration(capacity.targetMinutes)} planlandı · {completedCount} tamamlandı
            </Text>
          </View>
          {overdueCount > 0 && (
            <TouchableOpacity
              style={styles.rescheduleButton}
              onPress={handleReschedule}
              accessibilityRole="button"
              accessibilityLabel={`${overdueCount} gecikmiş görevi yarına taşı`}
            >
              <FontAwesome name="refresh" size={13} color={Colors.primary} />
              <Text style={styles.rescheduleText} numberOfLines={1}>
                {overdueCount} görevi planla
              </Text>
            </TouchableOpacity>
          )}
        </View>
        {(overdueCount > 0 || unplannedCount > 0) && (
          <View style={styles.checkInBar}>
            <Text style={styles.checkInText}>
              {overdueCount > 0 ? `${overdueCount} tamamlanmamış` : ""}
              {overdueCount > 0 && unplannedCount > 0 ? " · " : ""}
              {unplannedCount > 0 ? `${unplannedCount} planlanmamış görev` : ""}
            </Text>
            {overdueCount > 0 && (
              <TouchableOpacity
                onPress={() => {
                  const first = todos.find((todo) => {
                    const start = getTodoScheduledStart(todo);
                    return !todo.completed && start && start < new Date();
                  });
                  if (first) reviewMissedTodo(first);
                }}
              >
                <Text style={styles.checkInAction}>Değerlendir</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={() => proposePlan()}><Text style={styles.checkInAction}>Planla</Text></TouchableOpacity>
          </View>
        )}
        <View style={styles.sectionHeader} {...dateSwipeResponder.panHandlers}>
          <View style={styles.sectionCopy}>
            <Text style={styles.sectionTitle}>
              {selectedDate.toLocaleDateString("tr-TR", {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </Text>
            <Text style={styles.sectionMeta}>
              {timelineTodos.length} görev · {formatDuration(capacity.plannedMinutes)} planlı · {formatDuration(Math.max(0, capacity.availableMinutes - capacity.plannedMinutes))} boş
            </Text>
          </View>
          <TouchableOpacity
            style={styles.expandButton}
            onPress={() => setTimelineExpanded(true)}
            accessibilityRole="button"
            accessibilityLabel="Günlük zaman çizelgesini tam ekran aç"
          >
            <FontAwesome name="expand" size={15} color={Colors.primary} />
            <Text style={styles.expandButtonText}>Büyüt</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.timelineContainer, { marginBottom: insets.bottom }]}>
          <DailyTimeline
            date={selectedDate}
            todos={timelineTodos}
            schedule={schedule}
            getGoalTitle={(goalId) => goalTitles.get(goalId)}
            onDropTask={handleDropTask}
            onPressTask={handleOpenEditSheet}
            onToggleTask={(id) => void toggleTodo(id)}
            onPressEmpty={handleOpenAddAtMinute}
          />
        </View>
      </View>

      {lastDeletedTodo && (
        <View style={[styles.undoBar, { bottom: insets.bottom + SPACING.lg }]}>
          <Text style={styles.undoText} numberOfLines={1}>Görev silindi</Text>
          <TouchableOpacity
            onPress={restoreDeletedTodo}
            accessibilityRole="button"
            accessibilityLabel="Silinen görevi geri al"
          >
            <Text style={styles.undoAction}>Geri al</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={clearDeletedTodo}
            accessibilityRole="button"
            accessibilityLabel="Geri alma bildirimini kapat"
          >
            <FontAwesome name="times" size={16} color={Colors.white} />
          </TouchableOpacity>
        </View>
      )}

      {/* Add Todo Bottom Sheet */}
      <AddTodoBottomSheet
        ref={addBottomSheetRef}
        addMode={addMode}
        onModeChange={setAddMode}
        loading={aiLoading}
        aiAvailable={isAiGatewayConfigured}
        onSubmit={handleSubmit}
        onClose={handleCloseAddSheet}
        scheduleLabel={draftStartMinute === undefined ? undefined : `${selectedDate.toLocaleDateString("tr-TR", { day: "numeric", month: "long" })} · ${String(Math.floor(draftStartMinute / 60)).padStart(2, "0")}:${String(draftStartMinute % 60).padStart(2, "0")} için görev ekle`}
        manualScheduleEnabled={manualScheduleEnabled}
        manualDate={manualDate}
        manualStartMinute={manualStartMinute}
        onManualScheduleEnabledChange={(enabled) => {
          setManualScheduleEnabled(enabled);
          if (!enabled) setRecurrence("none");
        }}
        onManualDateChange={setManualDate}
        onManualStartMinuteChange={setManualStartMinute}
      />

      {/* Filter Bottom Sheet */}
      <FilterBottomSheet
        ref={filterBottomSheetRef}
        filterCategory={filterCategory}
        onCategoryChange={setFilterCategory}
        filterPriority={filterPriority}
        onPriorityChange={setFilterPriority}
        onClose={handleCloseFilterSheet}
      />

      {/* Edit Todo Bottom Sheet */}
      <EditTodoBottomSheet
        ref={editBottomSheetRef}
        todo={editingTodo}
        onSave={handleEditTodo}
        onClose={handleCloseEditSheet}
      />
      <QuickScheduleChangeModal
        visible={showDailyChange}
        onClose={() => setShowDailyChange(false)}
        onApply={applyDailyChange}
      />
      {timelineExpanded && (
        <View style={[styles.expandedScreen, { paddingTop: insets.top, bottom: -(58 + insets.bottom) }]}>
          <View style={styles.expandedHeader}>
            <View style={styles.expandedTopRow}>
              <Text style={styles.expandedEyebrow}>GÜNLÜK PLAN</Text>
              <TouchableOpacity
                style={styles.closeExpandedButton}
                onPress={() => setTimelineExpanded(false)}
                accessibilityRole="button"
                accessibilityLabel="Tam ekran zaman çizelgesini kapat"
              >
                <FontAwesome name="compress" size={16} color={Colors.textPrimary} />
              </TouchableOpacity>
            </View>
            <View style={styles.expandedDateNavigator}>
              <TouchableOpacity
                style={styles.dayNavigationButton}
                onPress={() => shiftSelectedDate(-1)}
                accessibilityRole="button"
                accessibilityLabel="Önceki güne geç"
              >
                <FontAwesome name="chevron-left" size={16} color={Colors.primary} />
              </TouchableOpacity>
              <Text style={styles.expandedTitle}>
                {selectedDate.toLocaleDateString("tr-TR", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                })}
              </Text>
              <TouchableOpacity
                style={styles.dayNavigationButton}
                onPress={() => shiftSelectedDate(1)}
                accessibilityRole="button"
                accessibilityLabel="Sonraki güne geç"
              >
                <FontAwesome name="chevron-right" size={16} color={Colors.primary} />
              </TouchableOpacity>
            </View>
          </View>
          <View style={[styles.expandedTimeline, { marginBottom: insets.bottom }]}>
            <DailyTimeline
              date={selectedDate}
              todos={timelineTodos}
              schedule={schedule}
              getGoalTitle={(goalId) => goalTitles.get(goalId)}
              fullDay
              onDropTask={handleDropTask}
              onPressTask={handleOpenTaskFromExpanded}
              onToggleTask={(id) => void toggleTodo(id)}
              onPressEmpty={handleOpenAddAtMinute}
            />
          </View>
        </View>
      )}
      <MonthlyCalendarModal
        visible={monthVisible}
        selectedDate={selectedDate}
        onClose={() => setMonthVisible(false)}
        onGoToDate={(date) => {
          setSelectedDate(date);
          setMonthVisible(false);
        }}
        getDayStatus={getCalendarDayStatus}
        getTodosByDate={getTodosByDate}
        onPressTodo={(todo) => {
          setMonthVisible(false);
          setTimeout(() => handleOpenEditSheet(todo), 300);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  actionBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: SPACING.xl,
    paddingBottom: SPACING.md,
    gap: SPACING.sm,
  },
  addButton: {
    backgroundColor: Colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    flex: 1,
    gap: SPACING.sm,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 7,
    elevation: 3,
  },
  addButtonText: {
    color: Colors.white,
    fontSize: FONT_SIZES.md,
    fontWeight: "600",
  },
  filterButton: {
    backgroundColor: Colors.surface,
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  todosContainer: {
    flex: 1,
    paddingHorizontal: SPACING.xl,
  },
  setupBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: "#D5E8FB",
  },
  setupTitle: {
    color: Colors.primary,
    fontSize: FONT_SIZES.md,
    fontWeight: "700",
  },
  dailyQuestion: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    padding: SPACING.md,
    backgroundColor: Colors.surface,
    borderRadius: BORDER_RADIUS.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  dailyQuestionText: {
    flex: 1,
    color: Colors.textPrimary,
    fontSize: FONT_SIZES.sm,
    fontWeight: "600",
  },
  checkInBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    backgroundColor: Colors.surface,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    marginBottom: SPACING.md,
  },
  checkInText: {
    flex: 1,
    color: Colors.textSecondary,
    fontSize: FONT_SIZES.sm,
  },
  checkInAction: {
    color: Colors.primary,
    fontSize: FONT_SIZES.sm,
    fontWeight: "800",
  },
  timelineContainer: {
    flex: 1,
    overflow: "hidden",
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  focusSummary: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Colors.surface,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  nextTodoCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    backgroundColor: Colors.primaryLight,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: "#D5E8FB",
  },
  nextTodoIcon: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 17,
    backgroundColor: Colors.primary,
    paddingLeft: 2,
  },
  focusedTodoIcon: {
    backgroundColor: Colors.warning,
  },
  focusAction: {
    minHeight: 36,
    justifyContent: "center",
    paddingHorizontal: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: Colors.primary,
  },
  completeFocusAction: {
    backgroundColor: Colors.success,
  },
  focusActionText: {
    color: Colors.white,
    fontSize: FONT_SIZES.xs,
    fontWeight: "800",
  },
  nextTodoCopy: {
    flex: 1,
    minWidth: 0,
  },
  nextTodoEyebrow: {
    color: Colors.primary,
    fontSize: FONT_SIZES.xs,
    fontWeight: "800",
    letterSpacing: 0.7,
    marginBottom: 3,
  },
  nextTodoTitle: {
    color: Colors.textPrimary,
    fontSize: FONT_SIZES.md,
    fontWeight: "800",
  },
  nextTodoMeta: {
    color: Colors.textSecondary,
    fontSize: FONT_SIZES.xs,
    marginTop: 4,
  },
  focusCopy: {
    flex: 1,
    minWidth: 0,
    paddingRight: SPACING.sm,
  },
  focusTitle: {
    color: Colors.textPrimary,
    fontSize: FONT_SIZES.md,
    fontWeight: "700",
  },
  focusSubtitle: {
    color: Colors.textSecondary,
    fontSize: FONT_SIZES.sm,
    marginTop: SPACING.xs,
  },
  rescheduleButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.xs,
    backgroundColor: Colors.primaryLight,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.sm,
    flexShrink: 0,
  },
  rescheduleText: {
    color: Colors.primary,
    fontSize: FONT_SIZES.xs,
    fontWeight: "700",
  },
  undoBar: {
    position: "absolute",
    left: SPACING.xl,
    right: SPACING.xl,
    backgroundColor: Colors.textPrimary,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.lg,
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.lg,
  },
  undoText: {
    flex: 1,
    color: Colors.white,
  },
  undoAction: {
    color: Colors.accent,
    fontWeight: "700",
  },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: "600",
    color: Colors.textPrimary,
    textAlign: "left",
  },
  sectionCopy: { flex: 1, minWidth: 0 },
  sectionMeta: { color: Colors.textSecondary, fontSize: FONT_SIZES.xs, marginTop: 3 },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    marginBottom: SPACING.md,
  },
  expandButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.xs,
    paddingHorizontal: SPACING.md,
    minHeight: 36,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: Colors.primaryLight,
  },
  expandButtonText: {
    color: Colors.primary,
    fontSize: FONT_SIZES.sm,
    fontWeight: "700",
  },
  expandedScreen: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
    elevation: 20,
    backgroundColor: Colors.background,
  },
  expandedHeader: {
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.lg,
    gap: SPACING.sm,
  },
  expandedTopRow: {
    minHeight: 36,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  expandedDateNavigator: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
  },
  expandedEyebrow: {
    color: Colors.primary,
    fontSize: FONT_SIZES.xs,
    fontWeight: "800",
    letterSpacing: 1,
  },
  expandedTitle: {
    flex: 1,
    color: Colors.textPrimary,
    fontSize: FONT_SIZES.xxl,
    fontWeight: "800",
    textAlign: "center",
  },
  closeExpandedButton: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  dayNavigationButton: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: Colors.primaryLight,
  },
  expandedTimeline: {
    flex: 1,
    marginHorizontal: SPACING.lg,
    overflow: "hidden",
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  todoList: {
    flex: 1,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 80,
  },
  emptyText: {
    fontSize: FONT_SIZES.xl,
    fontWeight: "600",
    color: Colors.textPrimary,
    marginTop: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  emptySubText: {
    fontSize: FONT_SIZES.md,
    color: Colors.textSecondary,
    marginBottom: SPACING.lg,
  },
  swipeHint: {
    fontSize: FONT_SIZES.sm,
    color: Colors.textTertiary,
    textAlign: "center",
    fontStyle: "italic",
  },
});
