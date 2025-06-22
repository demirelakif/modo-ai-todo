import ScreenLayout from "@/components/layout/ScreenLayout";
import { useFonts } from "expo-font";
import { SplashScreen, Stack } from "expo-router";
import { useEffect } from "react";

export default function RootLayout() {
  const [loaded, error] = useFonts({
    'azonix': require('../assets/fonts/Azonix.otf'),
    'lato-regular': require('../assets/fonts/Lato-Regular.ttf'),
  });

  useEffect(() => {
    if (loaded || error) {
      SplashScreen.hideAsync();
    }
  }, [loaded, error]);

  if (!loaded && !error) {
    return null;
  }
  return (
    <ScreenLayout>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: "#B5D7E2" },
        }}
      />
    </ScreenLayout>
)
}
