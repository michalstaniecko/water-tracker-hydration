import { useEffect, useState, useCallback, useRef } from "react";
import {
  ScrollView,
  View,
  Text,
  Alert,
  Linking,
  Platform,
  ActivityIndicator,
} from "react-native";
import { useTranslation } from "react-i18next";
import { useNotificationsStore } from "@/stores/notifications";
import { useSetupStore } from "@/stores/setup";
import { ModalPicker } from "@/components/ui/ModalPicker";
import ErrorBoundary from "@/components/ErrorBoundary";
import {
  REMINDER_INTERVALS,
  type ReminderInterval,
  MAX_NOTIFICATION_OPTIONS,
  type MaxNotificationOption,
} from "@/constants/notifications";
import { getNotificationContent } from "@/services/notificationService";

/**
 * Validates if a number is a valid ReminderInterval
 */
function isValidReminderInterval(value: number): value is ReminderInterval {
  return REMINDER_INTERVALS.includes(value as ReminderInterval);
}

function isValidMaxNotification(value: number): value is MaxNotificationOption {
  return MAX_NOTIFICATION_OPTIONS.includes(value as MaxNotificationOption);
}

export default function RemindersSettings() {
  const { t } = useTranslation("setup");

  // Destructure specific state and actions to avoid useCallback recreation on every state change
  const {
    enabled,
    intervalMinutes,
    permissionStatus,
    maxNotifications,
    fetchOrInitData,
    requestPermissions,
    setEnabled,
    setInterval,
    scheduleReminders,
    setMaxNotifications,
  } = useNotificationsStore();
  const setupStore = useSetupStore();

  const [isInitialized, setIsInitialized] = useState(false);
  // The ref guards re-entrant handlers; the state mirrors it for rendering (a11y disabled state).
  const isLoading = useRef(false);
  const [isBusy, setIsBusy] = useState(false);
  const setLoading = useCallback((value: boolean) => {
    isLoading.current = value;
    setIsBusy(value);
  }, []);

  useEffect(() => {
    const initialize = async () => {
      await fetchOrInitData();
      setIsInitialized(true);
    };
    void initialize();
  }, [fetchOrInitData]);

  const handleEnableToggle = useCallback(
    async (value: string) => {
      if (isLoading.current) {
        return;
      }

      const shouldEnable = value === "on";

      if (shouldEnable) {
        setLoading(true);
        try {
          // Request permissions if not granted
          const status = await requestPermissions();

          if (status !== "granted") {
            // Show alert to open settings
            Alert.alert(t("permissionRequired"), t("permissionDeniedMessage"), [
              { text: t("cancel"), style: "cancel" },
              {
                text: t("openSettings"),
                onPress: () => {
                  if (Platform.OS === "ios") {
                    void Linking.openURL("app-settings:");
                  } else {
                    void Linking.openSettings();
                  }
                },
              },
            ]);
            return;
          }

          await setEnabled(true);

          // Schedule notifications
          const { title, body } = getNotificationContent();
          await scheduleReminders(
            setupStore.day.startHour,
            setupStore.day.endHour,
            title,
            body,
          );
        } finally {
          setLoading(false);
        }
      } else {
        setLoading(true);
        try {
          await setEnabled(false);
        } finally {
          setLoading(false);
        }
      }
    },
    [
      setLoading,
      requestPermissions,
      setEnabled,
      scheduleReminders,
      setupStore.day.startHour,
      setupStore.day.endHour,
      t,
    ],
  );

  const handleIntervalChange = useCallback(
    async (value: string) => {
      if (isLoading.current) {
        return;
      }

      const parsedValue = parseInt(value, 10);

      // Validate that parsed value is a valid ReminderInterval
      if (!isValidReminderInterval(parsedValue)) {
        return;
      }

      setLoading(true);
      try {
        await setInterval(parsedValue);

        // Reschedule reminders - scheduleReminders internally checks if enabled and permissions granted
        const { title, body } = getNotificationContent();
        await scheduleReminders(
          setupStore.day.startHour,
          setupStore.day.endHour,
          title,
          body,
        );
      } finally {
        setLoading(false);
      }
    },
    [
      setLoading,
      setInterval,
      scheduleReminders,
      setupStore.day.startHour,
      setupStore.day.endHour,
    ],
  );

  const handleMaxNotificationsChange = useCallback(
    async (value: string) => {
      if (isLoading.current) {
        return;
      }

      const parsedValue = parseInt(value, 10);

      if (!isValidMaxNotification(parsedValue)) {
        return;
      }

      setLoading(true);
      try {
        await setMaxNotifications(parsedValue);

        // Reschedule reminders with new limit
        const { title, body } = getNotificationContent();
        await scheduleReminders(
          setupStore.day.startHour,
          setupStore.day.endHour,
          title,
          body,
        );
      } finally {
        setLoading(false);
      }
    },
    [
      setLoading,
      setMaxNotifications,
      scheduleReminders,
      setupStore.day.startHour,
      setupStore.day.endHour,
    ],
  );

  const intervalOptions = REMINDER_INTERVALS.map((interval) => {
    const hours = interval / 60;
    const labelKey = hours === 1 ? "every1Hour" : `every${hours}Hours`;
    return {
      label: t(labelKey),
      value: String(interval),
    };
  });

  const maxNotificationOptions = MAX_NOTIFICATION_OPTIONS.map((option) => ({
    label: option === 0 ? t("unlimited") : String(option),
    value: String(option),
  }));

  const enableOptions = [
    { label: t("on"), value: "on" },
    { label: t("off"), value: "off" },
  ];

  if (!isInitialized) {
    return (
      <View className="flex-1 items-center justify-center bg-white dark:bg-gray-950">
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <ErrorBoundary componentName="Reminders Settings">
      <ScrollView
        className="dark:bg-gray-950"
        contentContainerClassName="gap-5 flex-1 p-5"
        accessible={true}
        accessibilityLabel={t("remindersSettingsScreen")}
      >
        {/* Enable/Disable Reminders */}
        <View
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={`${t("enableReminders")}: ${enabled ? t("on") : t("off")}`}
          accessibilityHint={t("enableRemindersHint")}
          accessibilityState={{ disabled: isBusy }}
        >
          <ModalPicker
            label={t("enableReminders")}
            options={enableOptions}
            onSelect={handleEnableToggle}
            value={enabled ? "on" : "off"}
          />
        </View>

        {/* Interval Selection */}
        {enabled && (
          <View
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={`${t("reminderInterval")}: ${intervalOptions.find((opt) => opt.value === String(intervalMinutes))?.label}`}
            accessibilityHint={t("reminderIntervalHint")}
            accessibilityState={{ disabled: isBusy }}
          >
            <ModalPicker
              label={t("reminderInterval")}
              options={intervalOptions}
              onSelect={handleIntervalChange}
              value={String(intervalMinutes)}
            />
          </View>
        )}

        {/* Max Notifications Selection */}
        {enabled && (
          <View
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={`${t("maxNotifications")}: ${maxNotifications === 0 ? t("unlimited") : maxNotifications}`}
            accessibilityHint={t("maxNotificationsHint")}
            accessibilityState={{ disabled: isBusy }}
          >
            <ModalPicker
              label={t("maxNotifications")}
              options={maxNotificationOptions}
              onSelect={handleMaxNotificationsChange}
              value={String(maxNotifications)}
            />
            <Text className="text-gray-500 dark:text-gray-400 text-sm mt-1 px-1">
              {t("maxNotificationsDescription")}
            </Text>
          </View>
        )}

        {/* Activity Hours Info */}
        <View
          className="bg-gray-100 dark:bg-gray-800 rounded-lg p-4 gap-2"
          accessible={true}
          accessibilityRole="text"
          accessibilityLabel={`${t("activityHours")}: ${setupStore.day.startHour} - ${setupStore.day.endHour}. ${t("activityHoursDescription")}`}
        >
          <Text className="text-gray-600 dark:text-gray-400 font-medium">
            {t("activityHours")}
          </Text>
          <Text className="text-gray-800 dark:text-gray-200">
            {setupStore.day.startHour} - {setupStore.day.endHour}
          </Text>
          <Text className="text-gray-500 dark:text-gray-400 text-sm">
            {t("activityHoursDescription")}
          </Text>
        </View>

        {/* Permission Status Warning */}
        {permissionStatus === "denied" && (
          <View
            className="bg-yellow-100 dark:bg-yellow-900 rounded-lg p-4"
            accessible={true}
            accessibilityRole="alert"
            accessibilityLabel={t("permissionDenied")}
          >
            <Text className="text-yellow-800 dark:text-yellow-200">
              {t("permissionDenied")}
            </Text>
          </View>
        )}
      </ScrollView>
    </ErrorBoundary>
  );
}
