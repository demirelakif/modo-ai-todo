"use client";
import AddTodoForm from "@/components/Todo/AddTodoForm";
import type React from "react";

import { BORDER_RADIUS, FONT_SIZES, SPACING } from "@/constants/AppConstants";
import { Colors } from "@/constants/Colors";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import {
  BottomSheetBackdrop,
  BottomSheetFooter,
  BottomSheetModal,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import { forwardRef, useMemo } from "react";
import {
  ActivityIndicator,
  Keyboard,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
interface AddTodoBottomSheetProps {
  addMode: "ai" | "manual";
  onModeChange: (mode: "ai" | "manual") => void;
  loading: boolean;
  aiAvailable: boolean;
  onSubmit: () => void;
  onClose: () => void;
  scheduleLabel?: string;
  manualScheduleEnabled: boolean;
  manualDate: Date;
  manualStartMinute: number;
  onManualScheduleEnabledChange: (enabled: boolean) => void;
  onManualDateChange: (date: Date) => void;
  onManualStartMinuteChange: (minute: number) => void;
}

const AddTodoBottomSheet = forwardRef<
  BottomSheetModal,
  AddTodoBottomSheetProps
>(({ addMode, onModeChange, loading, aiAvailable, onSubmit, onClose, scheduleLabel, manualScheduleEnabled, manualDate, manualStartMinute, onManualScheduleEnabledChange, onManualDateChange, onManualStartMinuteChange }, ref) => {
  const insets = useSafeAreaInsets();

  const snapPoints = useMemo(() => {
    return addMode === "ai" ? ["76%", "94%"] : ["94%"];
  }, [addMode]);

  const handleModeChange = (mode: "ai" | "manual") => {
    // React Native Web's Keyboard.dismiss can call a removed RNTextInput API.
    if (Platform.OS !== "web") Keyboard.dismiss();
    onModeChange(mode);
  };

  const renderFooter = (props: any) => (
    <BottomSheetFooter
      {...props}
      bottomInset={0}
    >
      <View style={[styles.footerContainer, { paddingBottom: Math.max(SPACING.md, insets.bottom) }]}>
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
      index={0}
      snapPoints={snapPoints}
      backgroundStyle={styles.bottomSheetBackground}
      handleIndicatorStyle={styles.bottomSheetIndicator}
      enableDynamicSizing={false}
      footerComponent={renderFooter}
      backdropComponent={renderBackdrop}
      keyboardBehavior="interactive"
      enableBlurKeyboardOnGesture
      keyboardBlurBehavior="restore"
      android_keyboardInputMode="adjustResize"
      enablePanDownToClose
      enableContentPanningGesture
    >
      <View style={styles.container}>
          <View style={styles.header}>
            <View style={styles.headerCopy}>
              <Text style={styles.title}>Yeni görev</Text>
              <Text style={styles.subtitle}>
                {addMode === "ai"
                  ? "Aklındakini yaz, Modo uygulanabilir adımlara dönüştürsün."
                  : scheduleLabel ?? "Görevi ihtiyacın kadar ayrıntılandır."}
              </Text>
            </View>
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
              onPress={() => handleModeChange("ai")}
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
              onPress={() => handleModeChange("manual")}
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
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
            nestedScrollEnabled
          >
            <AddTodoForm
              mode={addMode}
              aiAvailable={aiAvailable}
              manualScheduleEnabled={manualScheduleEnabled}
              manualDate={manualDate}
              manualStartMinute={manualStartMinute}
              onManualScheduleEnabledChange={onManualScheduleEnabledChange}
              onManualDateChange={onManualDateChange}
              onManualStartMinuteChange={onManualStartMinuteChange}
            />
          </BottomSheetScrollView>
      </View>
    </BottomSheetModal>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: SPACING.xl,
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
    marginBottom: SPACING.lg,
    paddingTop: SPACING.sm,
    gap: SPACING.md,
  },
  headerCopy: {
    flex: 1,
  },
  title: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: "800",
    color: Colors.textPrimary,
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: FONT_SIZES.sm,
    lineHeight: 19,
    marginTop: SPACING.xs,
  },
  closeButton: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: Colors.background,
  },
  modeSelector: {
    flexDirection: "row",
    backgroundColor: Colors.background,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.xs,
    marginBottom: SPACING.lg,
    gap: SPACING.xs,
  },
  modeButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 42,
    paddingHorizontal: SPACING.lg,
    borderRadius: BORDER_RADIUS.sm,
    gap: SPACING.sm,
  },
  activeModeButton: {
    backgroundColor: Colors.primary,
  },
  modeButtonText: {
    fontSize: FONT_SIZES.md,
    fontWeight: "600",
    color: Colors.primary,
  },
  activeModeButtonText: {
    color: Colors.white,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 160,
  },
  footerContainer: {
    flexDirection: "row",
    gap: SPACING.md,
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.md,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceSecondary,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: Colors.surfaceSecondary,
    minHeight: 48,
    borderRadius: BORDER_RADIUS.md,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelButtonText: {
    color: Colors.textSecondary,
    fontSize: FONT_SIZES.lg,
    fontWeight: "600",
  },
  createButton: {
    flex: 2,
    backgroundColor: Colors.primary,
    minHeight: 48,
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
    fontWeight: "600",
  },
});

export default AddTodoBottomSheet;
