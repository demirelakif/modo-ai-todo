import LargeMainButton from "@/components/Buttons/LargeMainButton";
import Header from "@/components/Header/Header";
import { TodoSummaryWidget } from "@/components/Todo/TodoSummary";
import MotivationalQuote from "@/components/Views/MotivationalQuote/MotivationalQuote";
import { BORDER_RADIUS, FONT_SIZES, SPACING } from "@/constants/AppConstants";
import { Colors } from "@/constants/Colors";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import { useRouter } from "expo-router";
import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

export default function HomeScreen() {
  const router = useRouter();

  const currentHour = new Date().getHours();
  const getGreeting = () => {
    if (currentHour < 12) return "Günaydın! ☀️";
    if (currentHour < 18) return "İyi günler! 🌤️";
    return "İyi akşamlar! 🌙";
  };

  const getCurrentDate = () => {
    return new Date().toLocaleDateString("tr-TR", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <Header showBackButton={false} />
        {/* Welcome Section */}
        <View style={styles.welcomeSection}>
          <Text style={styles.greetingText}>{getGreeting()}</Text>
          <Text style={styles.dateText}>{getCurrentDate()}</Text>
        </View>

        {/* Today's Summary */}
        <View style={styles.section}>
          <TodoSummaryWidget onPress={() => router.push("/todos")} />
        </View>

        {/* Motivational Quote */}
        <View style={styles.section}>
          <MotivationalQuote />
        </View>

        {/* Quick Actions */}
        <View style={styles.quickActionsSection}>
          <Text style={styles.sectionTitle}>Hızlı İşlemler</Text>
          <View style={styles.actionButtonsRow}>
            <LargeMainButton
              onPress={() => router.push("/todo")}
              iconName="list-ul"
              title="Todo Listesi"
              variant="primary"
            />
            <LargeMainButton
              onPress={() => router.push("/todo")}
              iconName="plus-circle"
              title="Yeni Ekle"
              variant="secondary"
            />
          </View>
        </View>

        {/* Quick Stats */}
        <View style={styles.quickStatsSection}>
          <Text style={styles.sectionTitle}>Hızlı Bakış</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <View style={styles.statIconContainer}>
                <FontAwesome name="calendar" size={20} color={Colors.primary} />
              </View>
              <Text style={styles.statNumber}>7</Text>
              <Text style={styles.statLabel}>Bu Hafta</Text>
            </View>

            <View style={styles.statCard}>
              <View style={styles.statIconContainer}>
                <FontAwesome name="fire" size={20} color={Colors.secondary} />
              </View>
              <Text style={styles.statNumber}>3</Text>
              <Text style={styles.statLabel}>Seri</Text>
            </View>

            <View style={styles.statCard}>
              <View style={styles.statIconContainer}>
                <FontAwesome name="trophy" size={20} color={Colors.warning} />
              </View>
              <Text style={styles.statNumber}>12</Text>
              <Text style={styles.statLabel}>Başarı</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: SPACING.huge,
  },
  welcomeSection: {
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.lg,
    backgroundColor: Colors.surface,
    marginHorizontal: SPACING.xl,
    marginBottom: SPACING.xxl,
    borderRadius: BORDER_RADIUS.lg,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  greetingText: {
    fontSize: FONT_SIZES.xxxl,
    fontFamily: "lato-regular",
    fontWeight: "bold",
    color: Colors.textPrimary,
    marginBottom: SPACING.xs,
  },
  dateText: {
    fontSize: FONT_SIZES.md,
    fontFamily: "lato-regular",
    color: Colors.textSecondary,
  },
  quickActionsSection: {
    marginBottom: SPACING.xxl,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.xl,
    fontFamily: "lato-regular",
    fontWeight: "600",
    color: Colors.textPrimary,
    marginBottom: SPACING.lg,
    paddingHorizontal: SPACING.xl,
  },
  actionButtonsRow: {
    flexDirection: "row",
    paddingHorizontal: SPACING.xl,
    gap: SPACING.lg,
  },
  section: {
    marginBottom: SPACING.xxl,
  },
  quickStatsSection: {
    marginBottom: SPACING.xxl,
  },
  statsGrid: {
    flexDirection: "row",
    paddingHorizontal: SPACING.xl,
    gap: SPACING.md,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    alignItems: "center",
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: Colors.surfaceSecondary,
  },
  statIconContainer: {
    width: SPACING.huge,
    height: SPACING.huge,
    borderRadius: SPACING.xl,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: SPACING.sm,
  },
  statNumber: {
    fontSize: FONT_SIZES.xl,
    fontFamily: "lato-regular",
    fontWeight: "bold",
    color: Colors.textPrimary,
    marginBottom: SPACING.xs,
  },
  statLabel: {
    fontSize: FONT_SIZES.sm,
    fontFamily: "lato-regular",
    color: Colors.textSecondary,
  },
});
