"use client";

import type React from "react";

import { BORDER_RADIUS, FONT_SIZES, SPACING } from "@/constants/AppConstants";
import { Colors } from "@/constants/Colors";
import { generateGoalTodos } from "@/services/goalAiService";
import { useGoalStore } from "@/stores/goalStore";
import { useTodoStore } from "@/stores/todoStore";
import type { Goal } from "@/types/goal";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import {
    BottomSheetScrollView,
    BottomSheetTextInput,
} from "@gorhom/bottom-sheet";
import { useState } from "react";
import { Alert, StyleSheet, Text, TouchableOpacity, View } from "react-native";

interface GoalWizardProps {
  onClose: () => void;
}

const GoalWizard: React.FC<GoalWizardProps> = ({ onClose }) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [goalTitle, setGoalTitle] = useState("");
  const [motivation, setMotivation] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [suggestedTodos, setSuggestedTodos] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const { addGoal } = useGoalStore();
  const { addTodos } = useTodoStore();

  const totalSteps = 5;

  const handleNext = async () => {
    if (currentStep === 1 && !goalTitle.trim()) {
      Alert.alert("Uyarı", "Lütfen hedef başlığı girin.");
      return;
    }

    if (currentStep === 2 && !motivation.trim()) {
      Alert.alert("Uyarı", "Lütfen motivasyonunuzu yazın.");
      return;
    }

    if (currentStep === 3) {
      // Generate suggested todos
      setLoading(true);
      try {
        const todos = await generateGoalTodos(goalTitle, motivation);
        setSuggestedTodos(todos);
      } catch (error) {
        console.error("Error generating todos:", error);
      } finally {
        setLoading(false);
      }
    }

    if (currentStep < totalSteps) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleFinish = async () => {
    try {
      const newGoal: Goal = {
        id: Date.now().toString() + Math.random().toString(),
        title: goalTitle,
        motivation,
        dueDate: dueDate ? new Date(dueDate) : undefined,
        completed: false,
        createdAt: new Date(),
        progress: 0,
        reminderEnabled,
        category: "personal",
      };

      await addGoal(newGoal);

      // Add suggested todos if any
      if (suggestedTodos.length > 0) {
        const todosToAdd = suggestedTodos.map((todo) => ({
          id: Date.now().toString() + Math.random().toString(),
          title: todo.title,
          description: todo.description,
          priority: todo.priority,
          category: todo.category,
          completed: false,
          createdAt: new Date(),
          goalId: newGoal.id,
        }));

        await addTodos(todosToAdd);
      }

      Alert.alert(
        "Başarılı! 🎯",
        "Hedefin oluşturuldu ve önerilen görevler eklendi."
      );
      onClose();
    } catch (error) {
      console.error("Error creating goal:", error);
      Alert.alert("Hata", "Hedef oluşturulurken bir hata oluştu.");
    }
  };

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
          </View>
        );

      case 2:
        return (
          <View style={styles.stepContainer}>
            <Text style={styles.stepTitle}>
              💪 Neden bu hedefi gerçekleştirmek istiyorsun?
            </Text>
            <Text style={styles.stepDescription}>
              Motivasyonun seni hedefe taşıyacak
            </Text>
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
          </View>
        );

      case 3:
        return (
          <View style={styles.stepContainer}>
            <Text style={styles.stepTitle}>
              🚀 AI önerileri hazırlanıyor...
            </Text>
            <Text style={styles.stepDescription}>
              Hedefin için en iyi adımları belirliyoruz
            </Text>
            {loading ? (
              <View style={styles.loadingContainer}>
                <FontAwesome name="magic" size={32} color={Colors.primary} />
                <Text style={styles.loadingText}>
                  AI öneriler hazırlıyor...
                </Text>
              </View>
            ) : (
              <View style={styles.todosContainer}>
                <Text style={styles.todosTitle}>Önerilen Görevler:</Text>
                {suggestedTodos.map((todo, index) => (
                  <View key={index} style={styles.todoItem}>
                    <FontAwesome
                      name="check-circle-o"
                      size={16}
                      color={Colors.primary}
                    />
                    <View style={styles.todoContent}>
                      <Text style={styles.todoTitle}>{todo.title}</Text>
                      <Text style={styles.todoDescription}>
                        {todo.description}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        );

      case 4:
        return (
          <View style={styles.stepContainer}>
            <Text style={styles.stepTitle}>
              📅 Hedefin ne zaman tamamlanmalı?
            </Text>
            <Text style={styles.stepDescription}>
              Bir son tarih belirle (opsiyonel)
            </Text>
            <BottomSheetTextInput
              style={styles.textInput}
              placeholder="Örnek: 2024-06-15"
              value={dueDate}
              onChangeText={setDueDate}
              placeholderTextColor={Colors.textTertiary}
            />
            <Text style={styles.helperText}>
              Format: YYYY-MM-DD (boş bırakabilirsiniz)
            </Text>
          </View>
        );

      case 5:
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
                  color={!reminderEnabled ? Colors.white : Colors.textSecondary}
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

      {/* Step Content */}
      <BottomSheetScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {renderStep()}
      </BottomSheetScrollView>

      {/* Navigation */}
      <View style={styles.navigationContainer}>
        {currentStep > 1 && (
          <TouchableOpacity
            style={styles.backButton}
            onPress={handlePrevious}
            activeOpacity={0.8}
          >
            <FontAwesome
              name="arrow-left"
              size={16}
              color={Colors.textSecondary}
            />
            <Text style={styles.backButtonText}>Geri</Text>
          </TouchableOpacity>
        )}

        <View style={styles.spacer} />

        {currentStep < totalSteps ? (
          <TouchableOpacity
            style={[styles.nextButton, loading && styles.disabledButton]}
            onPress={handleNext}
            disabled={loading}
            activeOpacity={0.8}
          >
            <Text style={styles.nextButtonText}>İleri</Text>
            <FontAwesome name="arrow-right" size={16} color={Colors.white} />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.finishButton}
            onPress={handleFinish}
            activeOpacity={0.8}
          >
            <FontAwesome name="check" size={16} color={Colors.white} />
            <Text style={styles.finishButtonText}>Hedefi Oluştur</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: SPACING.xxl,
  },
  progressContainer: {
    marginBottom: SPACING.xl,
    paddingTop: SPACING.md,
  },
  progressBar: {
    height: 6,
    backgroundColor: Colors.background,
    borderRadius: BORDER_RADIUS.sm,
    overflow: "hidden",
    marginBottom: SPACING.sm,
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
    textAlign: "center",
  },
  scrollContent: {
    paddingBottom: SPACING.huge,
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
    lineHeight: 32,
  },
  stepDescription: {
    fontSize: FONT_SIZES.lg,
    fontFamily: "lato-regular",
    color: Colors.textSecondary,
    marginBottom: SPACING.xl,
    lineHeight: 24,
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
  },
  multilineInput: {
    minHeight: 120,
    textAlignVertical: "top",
  },
  helperText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: "lato-regular",
    color: Colors.textTertiary,
    marginTop: SPACING.sm,
    fontStyle: "italic",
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
  },
  todosTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: "lato-regular",
    fontWeight: "600",
    color: Colors.textPrimary,
    marginBottom: SPACING.md,
  },
  todoItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: SPACING.md,
    gap: SPACING.sm,
  },
  todoContent: {
    flex: 1,
  },
  todoTitle: {
    fontSize: FONT_SIZES.md,
    fontFamily: "lato-regular",
    fontWeight: "600",
    color: Colors.textPrimary,
    marginBottom: SPACING.xs,
  },
  todoDescription: {
    fontSize: FONT_SIZES.sm,
    fontFamily: "lato-regular",
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  reminderOptions: {
    gap: SPACING.md,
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
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceSecondary,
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
