import posthog from "@/lib/posthog";
import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import { useFonts } from "expo-font";
import { SplashScreen, Stack, usePathname } from "expo-router";
import { PostHogProvider } from "posthog-react-native";
import { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import { Colors } from "@/constants/Colors";
import { useGoalStore } from "@/stores/goalStore";
import { useTodoStore } from "@/stores/todoStore";
import { useScheduleStore } from "@/stores/scheduleStore";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    ...FontAwesome.font,
    azonix: require("../assets/fonts/Azonix.otf"),
  });

  const pathname = usePathname();
  const initializeGoals = useGoalStore((state) => state.initializeGoals);
  const initializeTodos = useTodoStore((state) => state.initializeTodos);
  const initializeSchedule = useScheduleStore((state) => state.initializeSchedule);

  useEffect(() => {
    posthog.capture("$pageview", {
      $current_url: pathname,
    });
  }, [pathname]);

  useEffect(() => {
    if (loaded || error) {
      SplashScreen.hideAsync();
    }
  }, [loaded, error]);

  useEffect(() => {
    Promise.all([initializeGoals(), initializeTodos(), initializeSchedule()]);
  }, [initializeGoals, initializeSchedule, initializeTodos]);

  if (!loaded && !error) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <BottomSheetModalProvider>
        <PostHogProvider
          client={posthog}
          autocapture={{
            captureScreens: false,
            captureTouches: false,
          }}
        >
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: Colors.background },
            }}
          />
        </PostHogProvider>
      </BottomSheetModalProvider>
    </GestureHandlerRootView>
  );
}
