import posthog from "@/lib/posthog";
import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import { useFonts } from "expo-font";
import { SplashScreen, Stack, usePathname } from "expo-router";
import { PostHogProvider } from "posthog-react-native";
import { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";

export default function RootLayout() {
  const [loaded, error] = useFonts({
    azonix: require("../assets/fonts/Azonix.otf"),
    "lato-regular": require("../assets/fonts/Lato-Regular.ttf"),
  });

  const pathname = usePathname();

  useEffect(() => {
    posthog.capture("$pageview", {
      $current_url: pathname,
    });
  }, [pathname]);

  SplashScreen.preventAutoHideAsync();

  useEffect(() => {
    // Asenkron işlemler
    setTimeout(() => {
      SplashScreen.hideAsync();
    }, 2000);
  }, []);
  useEffect(() => {
    if (loaded || error) {
      SplashScreen.hideAsync();
    }
  }, [loaded, error]);

  if (!loaded && !error) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <BottomSheetModalProvider>
        <PostHogProvider
          client={posthog}
          autocapture={{
            captureScreens: false, // Screen events are handled differently for v7 and higher
            captureTouches: true,
          }}
        >
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: "#F8FAFC" },
            }}
          />
        </PostHogProvider>
      </BottomSheetModalProvider>
    </GestureHandlerRootView>
  );
}
