"use client";

import AddTodoForm from "@/components/Todo/AddTodoForm";
import { BORDER_RADIUS, FONT_SIZES, SPACING } from "@/constants/AppConstants";
import { Colors } from "@/constants/Colors";
import { useKeyboardVisible } from "@/hooks/useKeyboardVisible";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import {
  BottomSheetBackdrop,
  BottomSheetFooter,
  BottomSheetModal,
  BottomSheetScrollView,
  BottomSheetView,
} from "@gorhom/bottom-sheet";
import { forwardRef, useMemo } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

interface AddTodoBottomSheetProps {
  addMode: "ai" | "manual";
  onModeChange: (mode: "ai" | "manual") => void;
  inputText: string;
  onInputTextChange: (text: string) => void;
  title: string;
  onTitleChange: (text: string) => void;
  description: string;
  onDescriptionChange: (text: string) => void;
  priority: "high" | "medium" | "low";
  onPriorityChange: (priority: "high" | "medium" | "low") => void;
  category: string;
  onCategoryChange: (category: string) => void;
  loading: boolean;
  onSubmit: () => void;
  onClose: () => void;
}

const AddTodoBottomSheet = forwardRef<
  BottomSheetModal,
  AddTodoBottomSheetProps
>(
  (
    {
      addMode,
      onModeChange,
      inputText,
      onInputTextChange,
      title,
      onTitleChange,
      description,
      onDescriptionChange,
      priority,
      onPriorityChange,
      category,
      onCategoryChange,
      loading,
      onSubmit,
      onClose,
    },
    ref
  ) => {
    const isKeyboardVisible = useKeyboardVisible();

    // Fixed snap points - no resizing allowed
    const snapPoints = useMemo(() => {
      return addMode === "ai" ? ["82%"] : ["93%"];
    }, [addMode]);

    const renderFooter = (props: any) => (
      <BottomSheetFooter {...props} bottomInset={isKeyboardVisible ? 0 : 16}>
        <View
          style={[
            styles.footerContainer,
            isKeyboardVisible && styles.keyboardFooterContainer,
          ]}
        >
          <TouchableOpacity
            style={styles.cancelButton}
            onPress={onClose}
            activeOpacity={0.8}
          >
            <Text style={styles.cancelButtonText}>İptal</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.createButton, loading && styles.disabledButton]}
            onPress={onSubmit}
            disabled={loading}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator color={Colors.white} size="small" />
            ) : (
              <>
                <FontAwesome
                  name={addMode === "ai" ? "magic" : "plus"}
                  size={16}
                  color={Colors.white}
                />
                <Text style={styles.createButtonText}>
                  {addMode === "ai" ? "AI ile Oluştur" : "Todo Ekle"}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </BottomSheetFooter>
    );

    AddTodoBottomSheet.displayName = "AddTodoBottomSheet";

    const renderBackdrop = (
      props: React.ComponentProps<typeof BottomSheetBackdrop>
    ) => (
      <BottomSheetBackdrop
        {...props}
        disappearsOnIndex={-1}
        appearsOnIndex={0}
        pressBehavior="close" // Backdrop'a tıklayınca kapanır
      />
    );

    return (
      <BottomSheetModal
        ref={ref}
        index={1}
        snapPoints={snapPoints}
        backgroundStyle={styles.bottomSheetBackground}
        handleIndicatorStyle={styles.bottomSheetIndicator}
        enablePanDownToClose={true}
        enableDismissOnClose={true}
        enableHandlePanningGesture={false}
        enableContentPanningGesture={false}
        footerComponent={renderFooter}
        backdropComponent={renderBackdrop}
        keyboardBehavior="interactive"
        keyboardBlurBehavior="restore"
        android_keyboardInputMode="adjustResize"
      >
        <BottomSheetView style={styles.container}>
          <View style={styles.header}>
            <Text style={styles.title}>Yeni Todo Oluştur</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <FontAwesome
                name="times"
                size={20}
                color={Colors.textSecondary}
              />
            </TouchableOpacity>
          </View>

          <View style={styles.modeSelector}>
            <TouchableOpacity
              style={[
                styles.modeButton,
                addMode === "ai" && styles.activeModeButton,
              ]}
              onPress={() => onModeChange("ai")}
              activeOpacity={0.8}
            >
              <FontAwesome
                name="magic"
                size={16}
                color={addMode === "ai" ? Colors.white : Colors.primary}
              />
              <Text
                style={[
                  styles.modeButtonText,
                  addMode === "ai" && styles.activeModeButtonText,
                ]}
              >
                AI ile Oluştur
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.modeButton,
                addMode === "manual" && styles.activeModeButton,
              ]}
              onPress={() => onModeChange("manual")}
              activeOpacity={0.8}
            >
              <FontAwesome
                name="edit"
                size={16}
                color={addMode === "manual" ? Colors.white : Colors.primary}
              />
              <Text
                style={[
                  styles.modeButtonText,
                  addMode === "manual" && styles.activeModeButtonText,
                ]}
              >
                Manuel Ekle
              </Text>
            </TouchableOpacity>
          </View>

          <BottomSheetScrollView
            contentContainerStyle={[
              styles.scrollContent,
              isKeyboardVisible && styles.keyboardScrollContent,
            ]}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <AddTodoForm
              mode={addMode}
              inputText={inputText}
              onInputTextChange={onInputTextChange}
              title={title}
              onTitleChange={onTitleChange}
              description={description}
              onDescriptionChange={onDescriptionChange}
              priority={priority}
              onPriorityChange={onPriorityChange}
              category={category}
              onCategoryChange={onCategoryChange}
            />
          </BottomSheetScrollView>
        </BottomSheetView>
      </BottomSheetModal>
    );
  }
);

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
  bottomSheetIndicator: {
    backgroundColor: Colors.textTertiary,
    width: 40,
    height: 4,
  },
  backdrop: {
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: SPACING.xxl,
    paddingTop: SPACING.md,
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
  modeSelector: {
    flexDirection: "row",
    backgroundColor: Colors.background,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.xs,
    marginBottom: SPACING.xl,
    gap: SPACING.xs,
  },
  modeButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    borderRadius: BORDER_RADIUS.sm,
    gap: SPACING.sm,
  },
  activeModeButton: {
    backgroundColor: Colors.primary,
  },
  modeButtonText: {
    fontSize: FONT_SIZES.md,
    fontFamily: "lato-regular",
    fontWeight: "600",
    color: Colors.primary,
  },
  activeModeButtonText: {
    color: Colors.white,
  },
  scrollContent: {
    paddingBottom: SPACING.huge,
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
  createButton: {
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
  createButtonText: {
    color: Colors.white,
    fontSize: FONT_SIZES.lg,
    fontFamily: "lato-regular",
    fontWeight: "600",
  },
  keyboardFooterContainer: {
    paddingBottom: SPACING.md,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 8,
  },
  keyboardScrollContent: {
    paddingBottom: SPACING.xxl, // Reduced padding when keyboard is visible
  },
});

export default AddTodoBottomSheet;
