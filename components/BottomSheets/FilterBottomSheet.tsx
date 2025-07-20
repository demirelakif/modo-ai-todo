"use client";

import {
  BORDER_RADIUS,
  FONT_SIZES,
  SPACING,
  TODO_CATEGORIES,
  TODO_PRIORITIES,
} from "@/constants/AppConstants";
import { Colors } from "@/constants/Colors";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import {
  BottomSheetBackdrop,
  BottomSheetFooter,
  BottomSheetModal,
  BottomSheetScrollView,
  BottomSheetView,
} from "@gorhom/bottom-sheet";
import { forwardRef, useMemo } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface FilterBottomSheetProps {
  filterCategory: string;
  onCategoryChange: (category: string) => void;
  filterPriority: string;
  onPriorityChange: (priority: string) => void;
  onClose: () => void;
}

const FilterBottomSheet = forwardRef<BottomSheetModal, FilterBottomSheetProps>(
  (
    {
      filterCategory,
      onCategoryChange,
      filterPriority,
      onPriorityChange,
      onClose,
    },
    ref
  ) => {
    const snapPoints = useMemo(() => ["50%", "70%"], []);
    const insets = useSafeAreaInsets();

    const renderFilterChip = (
      items: readonly string[],
      selectedItem: string,
      onSelect: (item: string) => void
    ) => (
      <View style={styles.filterGrid}>
        {items.map((item) => {
          const itemTranslations: Record<string, string> = {
            all: "Tümü",
            work: "İş",
            personal: "Kişisel",
            health: "Sağlık",
            study: "Eğitim",
            shopping: "Alışveriş",
            other: "Diğer",
            high: "Yüksek",
            medium: "Orta",
            low: "Düşük",
          };
          const translatedItem = itemTranslations[item] ?? item;
          return (
            <TouchableOpacity
              key={item}
              style={[
                styles.filterChip,
                selectedItem === item && styles.activeFilterChip,
              ]}
              onPress={() => onSelect(item)}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.filterChipText,
                  selectedItem === item && styles.activeFilterChipText,
                ]}
              >
                {translatedItem}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    );

    const CustomHandle = (props: any) => (
      <View style={[styles.handle]}>
        <View style={styles.header}>
          <Text style={styles.title}>Filtreler</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <FontAwesome name="times" size={20} color={Colors.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>
    );

    const renderHandle = (props: any) => <CustomHandle {...props} />;

    const renderFooter = (props: any) => (
      <BottomSheetFooter {...props} bottomInset={insets.bottom}>
        <View style={styles.footerContainer}>
          <TouchableOpacity
            style={styles.applyButton}
            onPress={onClose}
            activeOpacity={0.8}
          >
            <FontAwesome name="check" size={16} color={Colors.white} />
            <Text style={styles.applyButtonText}>Filtreleri Uygula</Text>
          </TouchableOpacity>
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
        enableDynamicSizing={false}
        backdropComponent={renderBackdrop}
        keyboardBehavior="interactive"
        keyboardBlurBehavior="restore"
        android_keyboardInputMode="adjustResize"
        footerComponent={renderFooter}
        handleComponent={renderHandle}
      >
        <BottomSheetView style={styles.container}>
          <BottomSheetScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.filterSection}>
              <Text style={styles.filterSectionTitle}>Kategori</Text>
              {renderFilterChip(
                TODO_CATEGORIES,
                filterCategory,
                onCategoryChange
              )}
            </View>

            <View style={styles.filterSection}>
              <Text style={styles.filterSectionTitle}>Öncelik</Text>
              {renderFilterChip(
                TODO_PRIORITIES,
                filterPriority,
                onPriorityChange
              )}
            </View>
          </BottomSheetScrollView>
        </BottomSheetView>
      </BottomSheetModal>
    );
  }
);
FilterBottomSheet.displayName = "FilterBottomSheet";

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
  filterSection: {
    marginBottom: SPACING.xxl,
  },
  filterSectionTitle: {
    fontSize: FONT_SIZES.xxl,
    fontFamily: "lato-regular",
    fontWeight: "600",
    color: Colors.textPrimary,
    marginBottom: SPACING.md,
  },
  filterGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: SPACING.sm,
  },
  filterChip: {
    backgroundColor: Colors.background,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.xl,
    borderWidth: 1,
    borderColor: Colors.surfaceSecondary,
  },
  activeFilterChip: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterChipText: {
    color: Colors.textSecondary,
    fontSize: FONT_SIZES.md,
    fontFamily: "lato-regular",
    fontWeight: "500",
  },
  activeFilterChipText: {
    color: Colors.white,
  },
  footerContainer: {
    paddingHorizontal: SPACING.xxl,
    paddingVertical: SPACING.lg,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceSecondary,
  },
  applyButton: {
    backgroundColor: Colors.primary,
    paddingVertical: SPACING.lg,
    borderRadius: BORDER_RADIUS.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING.sm,
  },
  applyButtonText: {
    color: Colors.white,
    fontSize: FONT_SIZES.lg,
    fontFamily: "lato-regular",
    fontWeight: "600",
  },
});

export default FilterBottomSheet;
