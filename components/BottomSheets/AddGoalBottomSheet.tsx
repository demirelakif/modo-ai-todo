"use client";

import GoalWizard from "@/components/Goal/GoalWizard";
import { BORDER_RADIUS, FONT_SIZES, SPACING } from "@/constants/AppConstants";
import { Colors } from "@/constants/Colors";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import { BottomSheetModal, BottomSheetView } from "@gorhom/bottom-sheet";
import { forwardRef, useMemo } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

interface AddGoalBottomSheetProps {
  onClose: () => void;
}

const AddGoalBottomSheet = forwardRef<
  BottomSheetModal,
  AddGoalBottomSheetProps
>(({ onClose }, ref) => {
  const snapPoints = useMemo(() => ["95%"], []);

  return (
    <BottomSheetModal
      ref={ref}
      index={0}
      snapPoints={snapPoints}
      backgroundStyle={styles.bottomSheetBackground}
      handleIndicatorStyle={styles.bottomSheetIndicator}
      // enablePanDownToClose={true}
      // enableDismissOnClose={true}
      // enableHandlePanningGesture={true}
      // enableContentPanningGesture={false}
      backdropComponent={({ style }) => (
        <View style={[style, styles.backdrop]} />
      )}
    >
      <BottomSheetView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Yeni Hedef Oluştur</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <FontAwesome name="times" size={20} color={Colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <GoalWizard onClose={onClose} />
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
  backdrop: {
    backgroundColor: "rgba(0, 0, 0, 0.5)",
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
});

export default AddGoalBottomSheet;
