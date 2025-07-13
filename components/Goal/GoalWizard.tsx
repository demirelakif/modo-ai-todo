/* eslint-disable react/display-name */
"use client";
import CalendarPicker from "@/components/Calendar/CalendarPicker";
import { BORDER_RADIUS, FONT_SIZES, SPACING } from "@/constants/AppConstants";
import { Colors } from "@/constants/Colors";
import { generateGoalTodosWithTimeline } from "@/services/goalAiService";
import { useGoalStore } from "@/stores/goalStore";
import { useTodoStore } from "@/stores/todoStore";
import type { Goal } from "@/types/goal";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import {
  BottomSheetScrollView,
  BottomSheetTextInput,
} from "@gorhom/bottom-sheet";
import { forwardRef, useEffect, useImperativeHandle, useState } from "react";
import {
  Alert,
  Keyboard,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

interface GoalWizardProps {
  onClose: () => void;
  onStateChange?: (state: {
    currentStep: number;
    totalSteps: number;
    canGoNext: boolean;
    canGoBack: boolean;
    isLoading: boolean;
    isLastStep: boolean;
  }) => void;
  hideInternalNavigation?: boolean;
}

export interface GoalWizardRef {
  handleNext: () => void;
  handlePrevious: () => void;
  handleFinish: () => void;
}

const GoalWizard = forwardRef<GoalWizardRef, GoalWizardProps>(
  ({ onClose, onStateChange, hideInternalNavigation = false }, ref) => {
    const [currentStep, setCurrentStep] = useState(1);
    const [goalTitle, setGoalTitle] = useState("");
    const [motivation, setMotivation] = useState("");
    const [dueDate, setDueDate] = useState<Date | null>(null);
    const [keyboardVisible, setKeyboardVisible] = useState(false);
    const [restDays, setRestDays] = useState<number[]>([]); // 0=Sunday, 1=Monday, etc.
    const [reminderEnabled, setReminderEnabled] = useState(false);
    const [suggestedTodos, setSuggestedTodos] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);

    const { addGoal } = useGoalStore();
    const { addTodos } = useTodoStore();

    const totalSteps = 6;

    const dayNames = [
      "Pazar",
      "Pazartesi",
      "Salı",
      "Çarşamba",
      "Perşembe",
      "Cuma",
      "Cumartesi",
    ];

    const validateDueDate = (date: Date | null): boolean => {
      if (!date) {
        Alert.alert("Uyarı", "Lütfen bir tarih seçin.");
        return false;
      }

      const today = new Date();
      const oneMonthFromNow = new Date();
      oneMonthFromNow.setMonth(today.getMonth() + 1);

      if (date <= today) {
        Alert.alert("Uyarı", "Hedef tarihi bugünden sonra olmalıdır.");
        return false;
      }

      if (date > oneMonthFromNow) {
        Alert.alert("Uyarı", "Hedef tarihi en fazla 1 ay sonra olabilir.");
        return false;
      }

      return true;
    };

    const handleNext = async () => {
      if (currentStep === 1 && !goalTitle.trim()) {
        Alert.alert("Uyarı", "Lütfen hedef başlığı girin.");
        return;
      }

      if (currentStep === 2 && !motivation.trim()) {
        Alert.alert("Uyarı", "Lütfen motivasyonunuzu yazın.");
        return;
      }

      if (currentStep === 3 && !validateDueDate(dueDate)) {
        return;
      }

            if (currentStep < totalSteps) {
        setCurrentStep(currentStep + 1);
      }

      if (currentStep === 4) {
        // Generate suggested todos with timeline and rest days
        setLoading(true);
        try {
          const todos = await generateGoalTodosWithTimeline(
            goalTitle,
            motivation,
            dueDate!,
            restDays
          );
          console.log("todos:", todos);
          setSuggestedTodos(todos);
        } catch (error) {
          console.error("Error generating todos:", error);
        } finally {
          setLoading(false);
        }
      }


    };

    const handlePrevious = () => {
      if (currentStep > 1) {
        setCurrentStep(currentStep - 1);
      }
    };

    // Auto advance when date is selected
    const handleDateSelect = (date: Date) => {
      setDueDate(date);
      // Auto advance to next step after a short delay
      setTimeout(() => {
        if (validateDueDate(date)) {
          setCurrentStep(currentStep + 1);
        }
      }, 500);
    };

    const toggleRestDay = (dayIndex: number) => {
      setRestDays((prev) =>
        prev.includes(dayIndex)
          ? prev.filter((d) => d !== dayIndex)
          : [...prev, dayIndex]
      );
    };

    const calculateMilestones = (totalTodos: number) => {
      const milestones = [];
      if (totalTodos >= 4) {
        milestones.push({
          percentage: 25,
          title: "İlk Adım",
          description: "Hedefe doğru ilk adımları attın!",
          icon: "play",
        });
      }
      if (totalTodos >= 6) {
        milestones.push({
          percentage: 50,
          title: "Yarı Yol",
          description: "Harika! Hedefinin yarısını tamamladın!",
          icon: "star-half-o",
        });
      }
      if (totalTodos >= 8) {
        milestones.push({
          percentage: 75,
          title: "Son Spurt",
          description: "Neredeyse bitirdin! Son spurt zamanı!",
          icon: "rocket",
        });
      }
      milestones.push({
        percentage: 100,
        title: "Hedef Tamamlandı",
        description: "Tebrikler! Hedefini başarıyla tamamladın!",
        icon: "trophy",
      });
      return milestones;
    };

    const handleFinish = async () => {
      try {
        const milestones = calculateMilestones(suggestedTodos.length);

        const newGoal: Goal = {
          id: Date.now().toString() + Math.random().toString(),
          title: goalTitle,
          motivation,
          dueDate: dueDate!,
          completed: false,
          createdAt: new Date(),
          progress: 0,
          reminderEnabled,
          category: "personal",
          milestones,
          totalTodos: suggestedTodos.length,
          completedTodos: 0,
          restDays,
        };

        await addGoal(newGoal);

        // Add suggested todos with dates spread across timeline
        if (suggestedTodos.length > 0) {
          const todosToAdd = suggestedTodos.map((todo) => ({
            id: Date.now().toString() + Math.random().toString() + todo.title,
            title: todo.title,
            description: todo.description,
            priority: todo.priority,
            category: todo.category,
            completed: false,
            createdAt: new Date(),
            dueDate: new Date(todo.scheduledDate),
            goalId: newGoal.id,
          }));

          await addTodos(todosToAdd);
        }

        const totalDays = Math.ceil(
          (dueDate!.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
        );
        Alert.alert(
          "Başarılı! 🎯",
          `Hedefin oluşturuldu ve ${suggestedTodos.length} görev ${totalDays} güne yayıldı. Dinlenme günlerin dikkate alındı!`
        );
        onClose();
      } catch (error) {
        console.error("Error creating goal:", error);
        Alert.alert("Hata", "Hedef oluşturulurken bir hata oluştu.");
      }
    };

    useEffect(() => {
      if (onStateChange) {
        onStateChange({
          currentStep,
          totalSteps,
          canGoNext:
            currentStep <= totalSteps && (currentStep !== 3 || dueDate !== null),
          canGoBack: currentStep > 1,
          isLoading: loading,
          isLastStep: currentStep === totalSteps,
        });
      }
    }, [currentStep, totalSteps, loading, dueDate, onStateChange]);

    useImperativeHandle(ref, () => ({
      handleNext,
      handlePrevious,
      handleFinish,
    }));

     useEffect(() => {
    const keyboardDidShowListener = Keyboard.addListener('keyboardDidShow', () => {
      setKeyboardVisible(true);
    });
    const keyboardDidHideListener = Keyboard.addListener('keyboardDidHide', () => {
      setKeyboardVisible(false);
    });

    return () => {
      keyboardDidShowListener.remove();
      keyboardDidHideListener.remove();
    };
  }, []);

    const renderStep = () => {
      switch (currentStep) {
        case 1:
          return (
            <View style={styles.stepContainer}>
              <Text style={styles.stepTitle}>🎯 Hedefin ne?</Text>
              <Text style={styles.stepDescription}>
                Basit ve net bir başlık yazın
              </Text>
              <BottomSheetTextInput
                style={styles.textInput}
                placeholder="Örnek: YDS Sınavına Hazırlan"
                value={goalTitle}
                onChangeText={setGoalTitle}
                placeholderTextColor={Colors.textTertiary}
              />

              {/* Navigation buttons inside step for keyboard accessibility */}
            </View>
          );

        case 2:
          return (
            <View style={styles.stepContainer}>
              {!keyboardVisible && (
                <>
                  <Text style={styles.stepTitle}>
                    💪 Neden bu hedefi gerçekleştirmek istiyorsun?
                  </Text>
                  <Text style={styles.stepDescription}>
                    Motivasyonun seni hedefe taşıyacak
                  </Text>
                </>
              )}
              <BottomSheetTextInput
                style={[styles.textInput, styles.multilineInput]}
                placeholder="Örnek: Yurtdışında eğitim almak ve kariyerimi geliştirmek istiyorum..."
                value={motivation}
                onChangeText={setMotivation}
                multiline
                numberOfLines={4}
                placeholderTextColor={Colors.textTertiary}
                textAlignVertical="top"
              />

              {/* Navigation buttons inside step for keyboard accessibility */}
            </View>
          );

        case 3:
          return (
            <View style={styles.stepContainer}>
              <Text style={styles.stepTitle}>
                📅 Hedefin ne zaman tamamlanmalı?
              </Text>
              <Text style={styles.stepDescription}>
                {dueDate
                  ? "Tarih seçildi! Otomatik olarak bir sonraki adıma geçilecek"
                  : "Son tarih belirle (maksimum 1 ay)"}
              </Text>
              <View style={styles.dateInfoContainer}>
                <FontAwesome
                  name="info-circle"
                  size={16}
                  color={Colors.primary}
                />
                <Text style={styles.dateInfoText}>
                  Görevler belirlediğin tarihe kadar günlere eşit olarak
                  dağıtılacak
                </Text>
              </View>

                            <CalendarPicker
                selectedDate={dueDate}
                onDateSelect={handleDateSelect}
                minDate={new Date(Date.now() + 24 * 60 * 60 * 1000)} // Tomorrow
                maxDate={new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)} // 30 days from now
              />
            </View>
          );

        case 4:
          return (
            <View style={styles.stepContainer}>
              <Text style={styles.stepTitle}>
                😴 Dinlenme günlerin hangileri?
              </Text>
              <Text style={styles.stepDescription}>
                Bu günlerde görev planlanmayacak
              </Text>
              <View style={styles.restDaysContainer}>
                {dayNames.map((dayName, index) => (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.restDayButton,
                      restDays.includes(index) && styles.selectedRestDay,
                    ]}
                    onPress={() => toggleRestDay(index)}
                    activeOpacity={0.8}
                  >
                    <Text
                      style={[
                        styles.restDayText,
                        restDays.includes(index) && styles.selectedRestDayText,
                      ]}
                    >
                      {dayName}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <View style={styles.restDayInfo}>
                <FontAwesome name="bed" size={16} color={Colors.primary} />
                <Text style={styles.restDayInfoText}>
                  {restDays.length === 0
                    ? "Dinlenme günü seçmedin, her gün görev planlanacak"
                    : `${restDays.length} dinlenme günü seçtin`}
                </Text>
              </View>

              {/* Navigation buttons inside step */}
            </View>
          );

        case 5:
          return (
            <View style={styles.stepContainer}>
              <Text style={styles.stepTitle}>
                🚀 AI görevleri hazırlıyor...
              </Text>
              <Text style={styles.stepDescription}>
                Hedefin için zamana yayılmış görevler oluşturuluyor
              </Text>
              {loading ? (
                <View style={styles.loadingContainer}>
                  <FontAwesome name="magic" size={32} color={Colors.primary} />
                  <Text style={styles.loadingText}>
                    Görevler tarihlere yayılıyor...
                  </Text>
                </View>
              ) : (
                <View style={styles.todosContainer}>
                  <Text style={styles.todosTitle}>
                    Zamana Yayılmış Görevler:
                  </Text>
                  <ScrollView
                    style={styles.todosScrollView}
                    showsVerticalScrollIndicator={false}
                  >
                    {suggestedTodos.map((todo, index) => (
                      <View key={index} style={styles.todoItem}>
                        <FontAwesome
                          name="calendar"
                          size={16}
                          color={Colors.primary}
                        />
                        <View style={styles.todoContent}>
                          <View style={styles.todoHeader}>
                            <Text style={styles.todoTitle}>{todo.title}</Text>
                            <Text style={styles.todoDate}>
                              {new Date(todo.scheduledDate).toLocaleDateString(
                                "tr-TR"
                              )}
                            </Text>
                          </View>
                          <Text style={styles.todoDescription}>
                            {todo.description}
                          </Text>
                        </View>
                      </View>
                    ))}
                  </ScrollView>
                  <View style={styles.milestonesInfo}>
                    <FontAwesome
                      name="trophy"
                      size={16}
                      color={Colors.warning}
                    />
                    <Text style={styles.milestonesText}>
                      {calculateMilestones(suggestedTodos.length).length}{" "}
                      başarım kazanma fırsatı!
                    </Text>
                  </View>
                </View>
              )}

              {/* Navigation buttons inside step */}
            </View>
          );

        case 6:
          return (
            <View style={styles.stepContainer}>
              <Text style={styles.stepTitle}>
                🔔 Günlük hatırlatma ister misin?
              </Text>
              <Text style={styles.stepDescription}>
                Seni hedefe odaklanmaya teşvik edelim
              </Text>
              <View style={styles.reminderOptions}>
                <TouchableOpacity
                  style={[
                    styles.reminderOption,
                    reminderEnabled && styles.selectedOption,
                  ]}
                  onPress={() => setReminderEnabled(true)}
                  activeOpacity={0.8}
                >
                  <FontAwesome
                    name="bell"
                    size={20}
                    color={reminderEnabled ? Colors.white : Colors.primary}
                  />
                  <Text
                    style={[
                      styles.optionText,
                      reminderEnabled && styles.selectedOptionText,
                    ]}
                  >
                    Evet, hatırlat
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.reminderOption,
                    !reminderEnabled && styles.selectedOption,
                  ]}
                  onPress={() => setReminderEnabled(false)}
                  activeOpacity={0.8}
                >
                  <FontAwesome
                    name="bell-slash"
                    size={20}
                    color={
                      !reminderEnabled ? Colors.white : Colors.textSecondary
                    }
                  />
                  <Text
                    style={[
                      styles.optionText,
                      !reminderEnabled && styles.selectedOptionText,
                    ]}
                  >
                    Hayır, gerek yok
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Navigation buttons inside step */}
            </View>
          );

        default:
          return null;
      }
    };

    return (
      <View style={styles.container}>
        {/* Progress Bar */}
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View
              style={[
                styles.progressFill,
                { width: `${(currentStep / totalSteps) * 100}%` },
              ]}
            />
          </View>
          <Text style={styles.progressText}>
            {currentStep} / {totalSteps}
          </Text>
        </View>

        {/* Step Content with Navigation inside ScrollView */}
        <BottomSheetScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets={false}
        >
          {renderStep()}
        </BottomSheetScrollView>
      </View>
    );
  }
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: SPACING.xxl,
  },
  progressContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: SPACING.md,
    paddingTop: SPACING.md,
    gap: SPACING.md,
  },
  progressBar: {
    flex: 1,
    height: 6,
    backgroundColor: Colors.background,
    borderRadius: BORDER_RADIUS.sm,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: Colors.primary,
    borderRadius: BORDER_RADIUS.sm,
  },
  progressText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: "lato-regular",
    color: Colors.textSecondary,
    minWidth: 40,
  },
  scrollContent: {
    paddingBottom: SPACING.xxl,
  },
  stepContainer: {
    paddingVertical: SPACING.xl,
  },
  stepTitle: {
    fontSize: FONT_SIZES.xxl,
    fontFamily: "lato-regular",
    fontWeight: "bold",
    color: Colors.textPrimary,
    marginBottom: SPACING.md,
  },
  stepDescription: {
    fontSize: FONT_SIZES.lg,
    fontFamily: "lato-regular",
    color: Colors.textSecondary,
    marginBottom: SPACING.md,
  },
  textInput: {
    borderWidth: 1,
    borderColor: Colors.surfaceSecondary,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.lg,
    fontSize: FONT_SIZES.lg,
    fontFamily: "lato-regular",
    color: Colors.textPrimary,
    backgroundColor: Colors.background,
    minHeight: 50,
    marginBottom: SPACING.xl,
  },
  multilineInput: {
    minHeight: 120,
    textAlignVertical: "top",
  },
  dateInfoContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.primaryLight,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    gap: SPACING.sm,
  },
  dateInfoText: {
    flex: 1,
    fontSize: FONT_SIZES.sm,
    fontFamily: "lato-regular",
    color: Colors.primary,
    lineHeight: 18,
  },
  dateStepNextContainer: {
    alignItems: "center",
    marginTop: SPACING.xl,
    paddingBottom: SPACING.lg,
  },
  dateStepNextButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.primary,
    paddingVertical: SPACING.lg,
    paddingHorizontal: SPACING.xxl,
    borderRadius: BORDER_RADIUS.md,
    gap: SPACING.sm,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  dateStepNextButtonText: {
    fontSize: FONT_SIZES.lg,
    fontFamily: "lato-regular",
    fontWeight: "600",
    color: Colors.white,
  },
  restDaysContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  restDayButton: {
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: Colors.surfaceSecondary,
    backgroundColor: Colors.background,
  },
  selectedRestDay: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  restDayText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: "lato-regular",
    fontWeight: "500",
    color: Colors.textPrimary,
  },
  selectedRestDayText: {
    color: Colors.white,
  },
  restDayInfo: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.primaryLight,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    gap: SPACING.sm,
    marginBottom: SPACING.xl,
  },
  restDayInfoText: {
    flex: 1,
    fontSize: FONT_SIZES.sm,
    fontFamily: "lato-regular",
    color: Colors.primary,
    lineHeight: 18,
  },
  loadingContainer: {
    alignItems: "center",
    paddingVertical: SPACING.xxl,
  },
  loadingText: {
    fontSize: FONT_SIZES.lg,
    fontFamily: "lato-regular",
    color: Colors.textSecondary,
    marginTop: SPACING.md,
  },
  todosContainer: {
    backgroundColor: Colors.background,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.xl,
  },
  todosTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: "lato-regular",
    fontWeight: "600",
    color: Colors.textPrimary,
    marginBottom: SPACING.md,
  },
  todosScrollView: {
    maxHeight: 300,
  },
  todoItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: SPACING.md,
    gap: SPACING.sm,
    backgroundColor: Colors.surface,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
  },
  todoContent: {
    flex: 1,
  },
  todoHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: SPACING.xs,
  },
  todoTitle: {
    fontSize: FONT_SIZES.md,
    fontFamily: "lato-regular",
    fontWeight: "600",
    color: Colors.textPrimary,
    flex: 1,
  },
  todoDate: {
    fontSize: FONT_SIZES.sm,
    fontFamily: "lato-regular",
    color: Colors.primary,
    fontWeight: "500",
  },
  todoDescription: {
    fontSize: FONT_SIZES.sm,
    fontFamily: "lato-regular",
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  milestonesInfo: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.primaryLight,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    marginTop: SPACING.md,
    gap: SPACING.sm,
  },
  milestonesText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: "lato-regular",
    color: Colors.primary,
    fontWeight: "500",
  },
  reminderOptions: {
    gap: SPACING.md,
    marginBottom: SPACING.xl,
  },
  reminderOption: {
    flexDirection: "row",
    alignItems: "center",
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: Colors.surfaceSecondary,
    backgroundColor: Colors.background,
    gap: SPACING.md,
  },
  selectedOption: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  optionText: {
    fontSize: FONT_SIZES.lg,
    fontFamily: "lato-regular",
    fontWeight: "500",
    color: Colors.textPrimary,
  },
  selectedOptionText: {
    color: Colors.white,
  },
  navigationContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: SPACING.lg,
    paddingHorizontal: SPACING.md,
    backgroundColor: Colors.surface,
    borderRadius: BORDER_RADIUS.md,
    marginTop: SPACING.lg,
    borderWidth: 1,
    borderColor: Colors.surfaceSecondary,
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    gap: SPACING.sm,
  },
  backButtonText: {
    fontSize: FONT_SIZES.lg,
    fontFamily: "lato-regular",
    color: Colors.textSecondary,
  },
  spacer: {
    flex: 1,
  },
  nextButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.primary,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.xl,
    borderRadius: BORDER_RADIUS.md,
    gap: SPACING.sm,
  },
  disabledButton: {
    opacity: 0.6,
  },
  nextButtonText: {
    fontSize: FONT_SIZES.lg,
    fontFamily: "lato-regular",
    fontWeight: "600",
    color: Colors.white,
  },
  finishButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.success,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.xl,
    borderRadius: BORDER_RADIUS.md,
    gap: SPACING.sm,
  },
  finishButtonText: {
    fontSize: FONT_SIZES.lg,
    fontFamily: "lato-regular",
    fontWeight: "600",
    color: Colors.white,
  },
});

export default GoalWizard;
