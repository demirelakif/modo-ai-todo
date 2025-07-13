"use client";

import GoalWizard, { type GoalWizardRef } from "@/components/Goal/GoalWizard";
import { BORDER_RADIUS, FONT_SIZES, SPACING } from "@/constants/AppConstants";
import { Colors } from "@/constants/Colors";
import { useKeyboardVisible } from "@/hooks/useKeyboardVisible";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import {
  BottomSheetBackdrop,
  BottomSheetFooter,
  BottomSheetModal,
  BottomSheetView,
} from "@gorhom/bottom-sheet";
import { forwardRef, useMemo, useRef, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

interface AddGoalBottomSheetProps {
  onClose: () => void;
}

const AddGoalBottomSheet = forwardRef<
  BottomSheetModal,
  AddGoalBottomSheetProps
>(({ onClose }, ref) => {
  const isKeyboardVisible = useKeyboardVisible();
  const goalWizardRef = useRef<GoalWizardRef>(null);
  const snapPoints = useMemo(() => ["88%"], []);

  // State to track wizard progress from child component
  const [wizardState, setWizardState] = useState({
    currentStep: 1,
    totalSteps: 6,
    canGoNext: false,
    canGoBack: false,
    isLoading: false,
    isLastStep: false,
  });

  const handleNext = () => {
    if (wizardState.isLastStep) {
      goalWizardRef.current?.handleFinish();
    } else {
      goalWizardRef.current?.handleNext();
    }
  };

  const handlePrevious = () => {
    goalWizardRef.current?.handlePrevious();
  };

  const renderFooter = (props: any) => (
    <BottomSheetFooter {...props} bottomInset={isKeyboardVisible ? 0 : 16}>
      <View
        style={[
          styles.footerContainer,
          isKeyboardVisible && styles.keyboardFooterContainer,
        ]}
      >
        {/* Navigation buttons will be controlled by GoalWizard */}

        {(wizardState.currentStep !== 3 || wizardState.canGoBack) && (
          <TouchableOpacity
            style={[
              styles.backButton,
              { opacity: wizardState.canGoBack ? 1 : 0.5 },
            ]}
            onPress={handlePrevious}
            activeOpacity={0.8}
            disabled={!wizardState.canGoBack}
          >
            <FontAwesome
              name="arrow-left"
              size={16}
              color={Colors.textSecondary}
            />
            <Text style={styles.backButtonText}>Geri</Text>
          </TouchableOpacity>
        )}

        {wizardState.canGoNext && (
          <TouchableOpacity
            style={[
              styles.nextButton,
              wizardState.isLoading && styles.disabledButton,
            ]}
            onPress={handleNext}
            disabled={wizardState.isLoading}
            activeOpacity={0.8}
          >
            <Text style={styles.nextButtonText}>
              {wizardState.isLastStep ? "Hedefi Oluştur" : "İleri"}
            </Text>
            <FontAwesome
              name={wizardState.isLastStep ? "check" : "arrow-right"}
              size={16}
              color={Colors.white}
            />
          </TouchableOpacity>
        )}
      </View>
    </BottomSheetFooter>
  );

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
      backdropComponent={renderBackdrop}
      footerComponent={renderFooter}
      keyboardBehavior="interactive"
      keyboardBlurBehavior="restore"
      android_keyboardInputMode="adjustResize"
    >
      <BottomSheetView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Yeni Hedef Oluştur</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <FontAwesome name="times" size={20} color={Colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <GoalWizard
          ref={goalWizardRef}
          onClose={onClose}
          onStateChange={setWizardState}
          hideInternalNavigation={true}
        />
      </BottomSheetView>
    </BottomSheetModal>
  );
});

AddGoalBottomSheet.displayName = "AddGoalBottomSheet";

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: SPACING.xxl,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceSecondary,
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
  footerContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: SPACING.xxl,
    paddingVertical: SPACING.lg,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceSecondary,
    gap: SPACING.md,
  },
  cancelButton: {
    backgroundColor: Colors.surfaceSecondary,
    paddingVertical: SPACING.lg,
    paddingHorizontal: SPACING.xl,
    borderRadius: BORDER_RADIUS.md,
    alignItems: "center",
  },
  cancelButtonText: {
    color: Colors.textSecondary,
    fontSize: FONT_SIZES.lg,
    fontFamily: "lato-regular",
    fontWeight: "600",
  },
  navigationButtons: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: SPACING.md,
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.background,
    paddingVertical: SPACING.lg,
    paddingHorizontal: SPACING.xxxl,
    borderRadius: BORDER_RADIUS.md,
    gap: SPACING.sm,
  },
  backButtonText: {
    fontSize: FONT_SIZES.lg,
    fontFamily: "lato-regular",
    fontWeight: "600",
    color: Colors.textSecondary,
  },
  nextButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.primary,
    paddingVertical: SPACING.lg,
    paddingHorizontal: SPACING.xxxl,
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
  keyboardFooterContainer: {
    paddingBottom: SPACING.md,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 8,
  },
});

export default AddGoalBottomSheet;
