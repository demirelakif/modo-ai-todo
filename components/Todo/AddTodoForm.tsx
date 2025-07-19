"use client"

import {
  BORDER_RADIUS,
  FONT_SIZES,
  SPACING,
  TODO_CATEGORY_OPTIONS,
  TODO_PRIORITY_OPTIONS,
} from "@/constants/AppConstants"
import { Colors } from "@/constants/Colors"
import { useTodoStore } from "@/stores/todoStore"
import { BottomSheetTextInput } from "@gorhom/bottom-sheet"
import type React from "react"
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native"

interface AddTodoFormProps {
  mode: "ai" | "manual"
}

const AddTodoForm: React.FC<AddTodoFormProps> = ({
  mode
}) => {

    const inputText = useTodoStore(state => state.inputText);
  const setInputText = useTodoStore(state => state.setInputText);

  const title = useTodoStore(state => state.title);
  const setTitle = useTodoStore(state => state.setTitle);

  const description = useTodoStore(state => state.description);
  const setDescription = useTodoStore(state => state.setDescription);

  const priority = useTodoStore(state => state.priority);
  const setPriority = useTodoStore(state => state.setPriority);

  const category = useTodoStore(state => state.category);
  const setCategory = useTodoStore(state => state.setCategory);
  const getPriorityColor = (priorityLevel: string) => {
    switch (priorityLevel) {
      case "high":
        return Colors.highPriority
      case "medium":
        return Colors.mediumPriority
      case "low":
        return Colors.lowPriority
      default:
        return Colors.textSecondary
    }
  }

  if (mode === "ai") {
    return (
      <View style={styles.container}>
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>AI ile Todo Oluştur</Text>
          <TextInput
            style={[styles.textInput, styles.multilineInput]}
            placeholder="Örnek: Yarın sabah 9'da doktora git, akşam market alışverişi yap..."
            value={inputText}
            onChangeText={setInputText}
            multiline
            numberOfLines={4}
            placeholderTextColor={Colors.textTertiary}
            textAlignVertical="top"
            autoCorrect={false}
          />
          <Text style={styles.helperText}>💡 Doğal dille yazın, AI sizin için todoları oluşturacak</Text>
        </View>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Başlık *</Text>
        <BottomSheetTextInput
          style={styles.textInput}
          placeholder="Todo başlığını girin..."
          value={title}
          onChangeText={setTitle}
          placeholderTextColor={Colors.textTertiary}
        />
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Açıklama</Text>
        <BottomSheetTextInput
          style={[styles.textInput, styles.multilineInput]}
          placeholder="Detaylı açıklama (opsiyonel)..."
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={3}
          placeholderTextColor={Colors.textTertiary}
          textAlignVertical="top"
        />
      </View>

      <View style={styles.selectorsRow}>
        <View style={styles.selectorGroup}>
          <Text style={styles.inputLabel}>Öncelik</Text>
          <View style={styles.prioritySelector}>
            {TODO_PRIORITY_OPTIONS.map((priorityOption) => (
              <TouchableOpacity
                key={priorityOption}
                style={[
                  styles.priorityOption,
                  priority === priorityOption && styles.selectedPriorityOption,
                  {
                    backgroundColor: priority === priorityOption ? getPriorityColor(priorityOption) : Colors.background,
                  },
                ]}
                onPress={() =>setPriority(priorityOption)}
                activeOpacity={0.8}
              >
                <Text
                  style={[styles.priorityOptionText, priority === priorityOption && styles.selectedPriorityOptionText]}
                >
                  {priorityOption.toUpperCase()}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.selectorGroup}>
          <Text style={styles.inputLabel}>Kategori</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryScrollContainer}
            style={styles.categoryScrollView}
          >
            {TODO_CATEGORY_OPTIONS.map((categoryOption) => (
              <TouchableOpacity
                key={categoryOption}
                style={[styles.categoryOption, category === categoryOption && styles.selectedCategoryOption]}
                onPress={() => setCategory(categoryOption)}
                activeOpacity={0.8}
              >
                <Text
                  style={[styles.categoryOptionText, category === categoryOption && styles.selectedCategoryOptionText]}
                >
                  {categoryOption}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  inputGroup: {
    marginBottom: SPACING.xl,
  },
  inputLabel: {
    fontSize: FONT_SIZES.md,
    fontFamily: "lato-regular",
    fontWeight: "600",
    color: Colors.textPrimary,
    marginBottom: SPACING.sm,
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
    minHeight: 100,
    textAlignVertical: "top",
  },
  helperText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: "lato-regular",
    color: Colors.textTertiary,
    marginTop: SPACING.sm,
    fontStyle: "italic",
  },
  selectorsRow: {
    gap: SPACING.xl,
  },
  selectorGroup: {
    marginBottom: SPACING.lg,
  },
  prioritySelector: {
    flexDirection: "row",
    gap: SPACING.sm,
  },
  priorityOption: {
    flex: 1,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    borderRadius: BORDER_RADIUS.sm,
    alignItems: "center",
  },
  selectedPriorityOption: {
    // backgroundColor set dynamically
  },
  priorityOptionText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: "lato-regular",
    fontWeight: "bold",
    color: Colors.textSecondary,
  },
  selectedPriorityOptionText: {
    color: Colors.white,
  },
  categoryScrollView: {
    flexGrow: 0,
  },
  categoryScrollContainer: {
    paddingRight: SPACING.xl,
  },
  categoryOption: {
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.surfaceSecondary,
    marginRight: SPACING.sm,
  },
  selectedCategoryOption: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  categoryOptionText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: "lato-regular",
    fontWeight: "500",
    color: Colors.textSecondary,
  },
  selectedCategoryOptionText: {
    color: Colors.white,
  },
})

export default AddTodoForm
