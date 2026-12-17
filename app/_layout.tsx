import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, useState } from "react";
import "react-native-reanimated";
import "@/global.css";
import { useWaterStore } from "@/stores/water";
import { useSetupStore } from "@/stores/setup";
import i18n from "@/plugins/i18n";
import { getLocales } from "expo-localization";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import { useOnboardingStore } from "@/stores/onboarding";
import { useGamificationStore } from "@/stores/gamification";
import { useBackupStore } from "@/stores/backup";
import { useNotificationsStore } from "@/stores/notifications";
import { useConsentStore } from "@/stores/consent";
import { useThemeStore } from "@/stores/theme";
import ErrorBoundary from "@/components/ErrorBoundary";
import { useNotificationListeners } from "@/hooks/useNotificationListeners";
import { useActivityHoursRescheduler } from "@/hooks/useActivityHoursRescheduler";
import { useAppLifecycle } from "@/hooks/useAppLifecycle";
import { useAppliedTheme } from "@/hooks/useAppliedTheme";
import { View } from "react-native";

// Prevent the splash screen from auto-hiding before asset loading is complete.
void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const { fetchOrInitData: fetchOrInitWaterData } = useWaterStore();
  const {
    fetchOrInitData: fetchOrInitSetup,
    languageCode,
    day,
  } = useSetupStore();
  const { fetchOrInitData: fetchOrInitOnboarding } = useOnboardingStore();
  const {
    fetchOrInitData: fetchOrInitGamification,
    checkAndUnlockAchievements,
  } = useGamificationStore();
  const { createAutomaticBackup } = useBackupStore();
  const { fetchOrInitData: fetchOrInitNotifications, scheduleReminders } =
    useNotificationsStore();
  const { initializeConsent } = useConsentStore();
  const { fetchOrInitData: fetchOrInitTheme } = useThemeStore();
  const [loaded] = useFonts({
    SpaceMono: require("../assets/fonts/SpaceMono-Regular.ttf"),
  });
  // Theme preference must be loaded (and applied via useAppliedTheme below)
  // BEFORE the splash screen is hidden, otherwise the app briefly flashes
  // the wrong color scheme.
  const [themeReady, setThemeReady] = useState(false);
  const isThemeFetchStarted = useRef(false);

  useEffect(() => {
    if (isThemeFetchStarted.current) {
      return;
    }
    isThemeFetchStarted.current = true;
    void fetchOrInitTheme().finally(() => setThemeReady(true));
  }, [fetchOrInitTheme]);

  useEffect(() => {
    const { languageCode: deviceLanguageCode } = getLocales()[0];
    void i18n.changeLanguage(
      languageCode ? languageCode : (deviceLanguageCode as string | undefined),
    );
  }, [languageCode]);

  useNotificationListeners();
  useActivityHoursRescheduler(day.startHour, day.endHour, scheduleReminders);
  useAppLifecycle({
    fetchOrInitSetup,
    fetchOrInitWaterData,
    fetchOrInitOnboarding,
    fetchOrInitGamification,
    fetchOrInitNotifications,
    fetchOrInitTheme,
    initializeConsent,
    createAutomaticBackup,
    checkAndUnlockAchievements,
  });

  const colorScheme = useAppliedTheme();

  const appReady = loaded && themeReady;

  useEffect(() => {
    if (appReady) {
      void SplashScreen.hideAsync();
    }
  }, [appReady]);

  if (!appReady) {
    return null;
  }

  return (
    <ErrorBoundary componentName="App Root">
      <GestureHandlerRootView>
        <BottomSheetModalProvider>
          <View className="flex-1 bg-white dark:bg-gray-950">
            <StatusBar style={colorScheme === "dark" ? "light" : "dark"} />
            <Stack
              screenOptions={{
                contentStyle: { backgroundColor: "transparent" },
              }}
            >
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen name="+not-found" />
            </Stack>
          </View>
        </BottomSheetModalProvider>
      </GestureHandlerRootView>
    </ErrorBoundary>
  );
}
