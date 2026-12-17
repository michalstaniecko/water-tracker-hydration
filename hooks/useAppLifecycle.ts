import { useEffect, useRef } from "react";
import { AppState, type AppStateStatus } from "react-native";
import * as Linking from "expo-linking";
import { useNotificationsStore } from "@/stores/notifications";
import { useSetupStore } from "@/stores/setup";
import { getNotificationContent } from "@/services/notificationService";
import { logInfo } from "@/utils/errorLogging";
import {
  initializeWidgetData,
  handleWidgetAddWater,
  syncFromWidget,
  syncToWidget,
} from "@/services/widgetService";

type UseAppLifecycleParams = {
  fetchOrInitSetup: () => Promise<void>;
  fetchOrInitWaterData: () => Promise<void>;
  fetchOrInitOnboarding: () => Promise<void>;
  fetchOrInitGamification: () => Promise<void>;
  fetchOrInitNotifications: () => Promise<void>;
  fetchOrInitTheme: () => Promise<void>;
  initializeConsent: () => Promise<void>;
  createAutomaticBackup: () => Promise<boolean>;
  checkAndUnlockAchievements: () => Promise<void>;
};

export function useAppLifecycle({
  fetchOrInitSetup,
  fetchOrInitWaterData,
  fetchOrInitOnboarding,
  fetchOrInitGamification,
  fetchOrInitNotifications,
  fetchOrInitTheme,
  initializeConsent,
  createAutomaticBackup,
  checkAndUnlockAchievements,
}: UseAppLifecycleParams): void {
  const appState = useRef(AppState.currentState);
  const isNotificationsInitialized = useRef(false);
  const isWidgetInitialized = useRef(false);
  const isSyncing = useRef(false);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextAppState) => {
      void handleAppStateChange(nextAppState);
    });

    async function handleAppStateChange(nextAppState: AppStateStatus) {
      if (
        appState.current.match(/inactive|background/) &&
        nextAppState === "active"
      ) {
        void fetchOrInitWaterData();
        void checkAndUnlockAchievements();
        // Sync any changes made from widget while app was in background
        // Only sync if widget data has been initialized and no sync is already in progress
        if (isWidgetInitialized.current && !isSyncing.current) {
          isSyncing.current = true;
          try {
            await syncFromWidget();
            // Push fresh app data to widget
            await syncToWidget();
          } finally {
            isSyncing.current = false;
          }
        }

        // Correct notification counter and reschedule when app becomes active
        // Use getState() to get fresh values instead of stale closure values
        // Only reschedule if notifications store has been initialized
        if (isNotificationsInitialized.current) {
          const notificationsState = useNotificationsStore.getState();
          const setupState = useSetupStore.getState();
          if (
            notificationsState.enabled &&
            notificationsState.permissionStatus === "granted"
          ) {
            // Correct counter for notifications fired while in background
            await notificationsState.correctNotificationCount();

            const { title, body } = getNotificationContent();
            await notificationsState.scheduleReminders(
              setupState.day.startHour,
              setupState.day.endHour,
              title,
              body,
            );
          }
        }
      }
      appState.current = nextAppState;
    }

    // Handle deep links from widget
    const handleDeepLink = async (event: { url: string }) => {
      logInfo("Received deep link URL", {
        operation: "handleDeepLink",
        component: "RootLayout",
        data: { url: event.url },
      });
      const parsed = Linking.parse(event.url);

      const { queryParams } = parsed;

      if (queryParams?.action === "addwater" && queryParams?.amount) {
        const amount = parseInt(String(queryParams.amount ?? ""), 10);
        logInfo("Adding water from deep link", {
          operation: "handleDeepLink",
          component: "RootLayout",
          data: { amount },
        });
        if (!isNaN(amount) && amount > 0) {
          await handleWidgetAddWater(amount);
          void checkAndUnlockAchievements();
          logInfo("Water added successfully from deep link", {
            operation: "handleDeepLink",
            component: "RootLayout",
            data: { amount },
          });
        }
      } else {
        logInfo("No addwater action found in deep link", {
          operation: "handleDeepLink",
          component: "RootLayout",
          data: { queryParams },
        });
      }
    };

    // Listen for deep links while app is running
    const linkingSubscription = Linking.addEventListener("url", (event) => {
      void handleDeepLink(event);
    });

    // Initialize app - must wait for stores before handling deep links
    const initializeApp = async () => {
      // Initialize consent FIRST (before ads SDK)
      // This must happen before any ad-related code runs
      await initializeConsent();

      // Load all stores first
      await Promise.all([
        fetchOrInitSetup(),
        fetchOrInitWaterData(),
        fetchOrInitOnboarding(),
        fetchOrInitGamification(),
        fetchOrInitTheme(),
      ]);

      // Initialize notifications after other stores
      await fetchOrInitNotifications();
      isNotificationsInitialized.current = true;

      // Create automatic backup on app start (once per day)
      void createAutomaticBackup();

      // Initialize widget data after stores are loaded
      await initializeWidgetData();
      isWidgetInitialized.current = true;

      // Handle deep link that opened the app (only after stores are ready)
      const initialUrl = await Linking.getInitialURL();
      if (initialUrl) {
        await handleDeepLink({ url: initialUrl });
      }
    };

    void initializeApp();

    return () => {
      subscription.remove();
      linkingSubscription.remove();
    };
    // Runs once on mount: the injected store actions are stable references.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
