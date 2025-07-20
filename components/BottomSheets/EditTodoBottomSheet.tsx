"use client";

import {
  BORDER_RADIUS,
  FONT_SIZES,
  SPACING,
  TODO_CATEGORY_OPTIONS,
  TODO_PRIORITY_OPTIONS,
} from "@/constants/AppConstants";
import { Colors } from "@/constants/Colors";
import type { Todo } from "@/types/todo";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import {
  BottomSheetFooter,
  BottomSheetHandle,
  BottomSheetModal,
  BottomSheetScrollView,
  BottomSheetTextInput,
  BottomSheetView,
} from "@gorhom/bottom-sheet";
import { forwardRef, useEffect, useMemo, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

interface EditTodoBottomSheetProps {
  todo: Todo | null;
  onSave: (updatedTodo: Todo) => void;
  onClose: () => void;
}

const EditTodoBottomSheet = forwardRef<
  BottomSheetModal,
  EditTodoBottomSheetProps
>(({ todo, onSave, onClose }, ref) => {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<"high" | "medium" | "low">("medium");
  const [category, setCategory] = useState("personal");

  const snapPoints = useMemo(() => ["70%", "90%"], []);

  useEffect(() => {
    if (todo) {
      setTitle(todo.title);
      setDescription(todo.description || "");
      setPriority(todo.priority);
      setCategory(todo.category);
    }
  }, [todo]);

  const handleSave = () => {
    if (!todo || !title.trim()) return;

    const updatedTodo: Todo = {
      ...todo,
      title: title.trim(),
      description: description.trim() || undefined,
      priority,
      category,
    };

    onSave(updatedTodo);
    onClose();
  };

  const getPriorityColor = (priorityLevel: string) => {
    switch (priorityLevel) {
      case "high":
        return Colors.highPriority;
      case "medium":
        return Colors.mediumPriority;
      case "low":
        return Colors.lowPriority;
      default:
        return Colors.textSecondary;
    }
  };

  const renderHandle = (props: any) => (
    <BottomSheetHandle {...props} style={styles.handle}>
      <View style={styles.header}>
        <Text style={styles.title}>Todo Düzenle</Text>
        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
          <FontAwesome name="times" size={20} color={Colors.textSecondary} />
        </TouchableOpacity>
      </View>
    </BottomSheetHandle>
  );

  const renderFooter = (props: any) => (
    <BottomSheetFooter {...props} bottomInset={24}>
      <View style={styles.footerContainer}>
        <TouchableOpacity
          style={styles.cancelButton}
          onPress={onClose}
          activeOpacity={0.8}
        >
          <Text style={styles.cancelButtonText}>İptal</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.saveButton, !title.trim() && styles.disabledButton]}
          onPress={handleSave}
          disabled={!title.trim()}
          activeOpacity={0.8}
        >
          <FontAwesome name="save" size={16} color={Colors.white} />
          <Text style={styles.saveButtonText}>Kaydet</Text>
        </TouchableOpacity>
      </View>
    </BottomSheetFooter>
  );

  if (!todo) return null;

  return (
    <BottomSheetModal
      ref={ref}
      index={1}
      snapPoints={snapPoints}
      backgroundStyle={styles.bottomSheetBackground}
      enablePanDownToClose={true}
      enableDismissOnClose={true}
      footerComponent={renderFooter}
      handleComponent={renderHandle}
      backdropComponent={({ style }) => (
        <View style={[style, styles.backdrop]} />
      )}
      keyboardBehavior="interactive"
      keyboardBlurBehavior="restore"
      android_keyboardInputMode="adjustResize"
    >
      <BottomSheetView style={styles.container}>
        <BottomSheetScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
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
                      priority === priorityOption &&
                        styles.selectedPriorityOption,
                      {
                        backgroundColor:
                          priority === priorityOption
                            ? getPriorityColor(priorityOption)
                            : Colors.background,
                      },
                    ]}
                    onPress={() => setPriority(priorityOption)}
                    activeOpacity={0.8}
                  >
                    <Text
                      style={[
                        styles.priorityOptionText,
                        priority === priorityOption &&
                          styles.selectedPriorityOptionText,
                      ]}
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
                {TODO_CATEGORY_OPTIONS.map((categoryOption) => {
                  const categoryTranslations: Record<string, string> = {
                    work: "Çalışma",
                    personal: "Kişisel",
                    health: "Sağlık",
                    study: "Eğitim",
                    shopping: "Alışveriş",
                    other: "Diğer",
                  };

                  return (
                    <TouchableOpacity
                      key={categoryOption}
                      style={[
                        styles.categoryOption,
                        category === categoryOption &&
                          styles.selectedCategoryOption,
                      ]}
                      onPress={() => setCategory(categoryOption)}
                      activeOpacity={0.8}
                    >
                      <Text
                        style={[
                          styles.categoryOptionText,
                          category === categoryOption &&
                            styles.selectedCategoryOptionText,
                        ]}
                      >
                        {categoryTranslations[categoryOption]}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          </View>
        </BottomSheetScrollView>
      </BottomSheetView>
    </BottomSheetModal>
  );
});

EditTodoBottomSheet.displayName = "EditTodoBottomSheet";

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: SPACING.xxl,
  },
  bottomSheetBackground: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: BORDER_RADIUS.xxl,
    borderTopRightRadius: BORDER_RADIUS.xxl,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 16,
  },
  backdrop: {
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  handle: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: BORDER_RADIUS.xxl,
    borderTopRightRadius: BORDER_RADIUS.xxl,
    paddingBottom: 0,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: SPACING.xxl,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.lg,
  },
  title: {
    fontSize: FONT_SIZES.xxxl,
    fontFamily: "lato-regular",
    fontWeight: "bold",
    color: Colors.textPrimary,
  },
  closeButton: {
    padding: SPACING.xs,
    borderRadius: BORDER_RADIUS.sm,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    paddingBottom: SPACING.huge,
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
  footerContainer: {
    flexDirection: "row",
    gap: SPACING.md,
    paddingHorizontal: SPACING.xxl,
    paddingVertical: SPACING.lg,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceSecondary,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: Colors.surfaceSecondary,
    paddingVertical: SPACING.lg,
    borderRadius: BORDER_RADIUS.md,
    alignItems: "center",
  },
  cancelButtonText: {
    color: Colors.textSecondary,
    fontSize: FONT_SIZES.lg,
    fontFamily: "lato-regular",
    fontWeight: "600",
  },
  saveButton: {
    flex: 2,
    backgroundColor: Colors.primary,
    paddingVertical: SPACING.lg,
    borderRadius: BORDER_RADIUS.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING.sm,
  },
  disabledButton: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: Colors.white,
    fontSize: FONT_SIZES.lg,
    fontFamily: "lato-regular",
    fontWeight: "600",
  },
});

export default EditTodoBottomSheet;
