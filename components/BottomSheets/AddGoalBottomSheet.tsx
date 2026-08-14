"use client"

import GoalWizard, { type GoalWizardRef, type GoalWizardState } from "@/components/Goal/GoalWizard"
import { BORDER_RADIUS, FONT_SIZES, SPACING } from "@/constants/AppConstants"
import { Colors } from "@/constants/Colors"
import FontAwesome from "@expo/vector-icons/FontAwesome"
import { BottomSheetBackdrop, BottomSheetFooter, BottomSheetModal } from "@gorhom/bottom-sheet"
import { forwardRef, useMemo, useRef, useState } from "react"
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"

interface AddGoalBottomSheetProps { onClose: () => void }

const initialState: GoalWizardState = { currentStep: 1, totalSteps: 5, canGoNext: false, canGoBack: false, isLoading: false, isLastStep: false }

const AddGoalBottomSheet = forwardRef<BottomSheetModal, AddGoalBottomSheetProps>(({ onClose }, ref) => {
  const insets = useSafeAreaInsets()
  const wizardRef = useRef<GoalWizardRef>(null)
  const [wizardState, setWizardState] = useState(initialState)
  const [wizardKey, setWizardKey] = useState(0)
  const snapPoints = useMemo(() => ["94%"], [])

  const nextLabel = wizardState.isLastStep
    ? "Hedefi oluştur"
    : wizardState.currentStep === 3
      ? "Planı oluştur"
      : "Devam"

  const handlePrimary = () => {
    if (wizardState.isLastStep) wizardRef.current?.handleFinish()
    else wizardRef.current?.handleNext()
  }

  const renderFooter = (props: React.ComponentProps<typeof BottomSheetFooter>) => (
    <BottomSheetFooter {...props} bottomInset={0}>
      <View style={[styles.footer, { paddingBottom: Math.max(SPACING.md, insets.bottom) }]}>
        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={wizardState.canGoBack ? () => wizardRef.current?.handlePrevious() : onClose}
          disabled={wizardState.isLoading}
          activeOpacity={0.8}
        >
          {wizardState.canGoBack && <FontAwesome name="arrow-left" size={14} color={Colors.textSecondary} />}
          <Text style={styles.secondaryText}>{wizardState.canGoBack ? "Geri" : "İptal"}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.primaryButton, !wizardState.canGoNext && styles.disabled]}
          onPress={handlePrimary}
          disabled={!wizardState.canGoNext}
          activeOpacity={0.85}
        >
          {wizardState.isLoading ? <ActivityIndicator color={Colors.white} size="small" /> : <>
            <Text style={styles.primaryText}>{nextLabel}</Text>
            <FontAwesome name={wizardState.isLastStep ? "check" : wizardState.currentStep === 3 ? "magic" : "arrow-right"} size={14} color={Colors.white} />
          </>}
        </TouchableOpacity>
      </View>
    </BottomSheetFooter>
  )

  return (
    <BottomSheetModal
      ref={ref}
      index={0}
      snapPoints={snapPoints}
      enableDynamicSizing={false}
      enablePanDownToClose
      enableContentPanningGesture
      enableBlurKeyboardOnGesture
      keyboardBehavior="interactive"
      keyboardBlurBehavior="restore"
      android_keyboardInputMode="adjustResize"
      backgroundStyle={styles.background}
      handleIndicatorStyle={styles.indicator}
      footerComponent={renderFooter}
      backdropComponent={(props) => <BottomSheetBackdrop {...props} disappearsOnIndex={-1} appearsOnIndex={0} pressBehavior="close" />}
      onDismiss={() => {
        setWizardState(initialState)
        setWizardKey((key) => key + 1)
      }}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerCopy}>
            <Text style={styles.title}>Yeni hedef</Text>
            <Text style={styles.subtitle}>Gerçekçi bir planı birkaç adımda oluştur.</Text>
          </View>
          <TouchableOpacity onPress={onClose} style={styles.closeButton} accessibilityLabel="Hedef oluşturmayı kapat">
            <FontAwesome name="times" size={18} color={Colors.textSecondary} />
          </TouchableOpacity>
        </View>
        <GoalWizard key={wizardKey} ref={wizardRef} onClose={onClose} onStateChange={setWizardState} />
      </View>
    </BottomSheetModal>
  )
})

AddGoalBottomSheet.displayName = "AddGoalBottomSheet"

const styles = StyleSheet.create({
  container: { flex: 1 },
  background: { backgroundColor: Colors.surface, borderTopLeftRadius: BORDER_RADIUS.xxl, borderTopRightRadius: BORDER_RADIUS.xxl },
  indicator: { backgroundColor: Colors.textTertiary, width: 38 },
  header: { flexDirection: "row", alignItems: "center", gap: SPACING.md, paddingHorizontal: SPACING.xl, paddingTop: SPACING.sm, paddingBottom: SPACING.md, borderBottomWidth: 1, borderBottomColor: Colors.border },
  headerCopy: { flex: 1 },
  title: { color: Colors.textPrimary, fontSize: FONT_SIZES.xxl, fontWeight: "800" },
  subtitle: { color: Colors.textSecondary, fontSize: FONT_SIZES.xs, marginTop: 3 },
  closeButton: { width: 38, height: 38, alignItems: "center", justifyContent: "center", borderRadius: BORDER_RADIUS.lg, backgroundColor: Colors.background },
  footer: { flexDirection: "row", alignItems: "center", gap: SPACING.sm, paddingHorizontal: SPACING.xl, paddingVertical: SPACING.md, backgroundColor: Colors.surface, borderTopWidth: 1, borderTopColor: Colors.border },
  secondaryButton: { minWidth: 96, minHeight: 48, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: SPACING.sm, borderRadius: BORDER_RADIUS.md, backgroundColor: Colors.background },
  secondaryText: { color: Colors.textSecondary, fontSize: FONT_SIZES.md, fontWeight: "700" },
  primaryButton: { flex: 1, minHeight: 48, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: SPACING.sm, borderRadius: BORDER_RADIUS.md, backgroundColor: Colors.primary },
  primaryText: { color: Colors.white, fontSize: FONT_SIZES.md, fontWeight: "800" },
  disabled: { opacity: 0.45 },
})

export default AddGoalBottomSheet
