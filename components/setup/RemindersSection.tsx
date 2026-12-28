import { useCallback, useRef, useState } from "react";
import { Alert, Linking, Switch } from "react-native";
import { useFocusEffect } from "expo-router";
import { useTranslation } from "react-i18next";
import { useNotificationsStore } from "@/stores/notifications";
import { useSetupStore } from "@/stores/setup";
import { ModalPicker } from "@/components/ui/ModalPicker";
import { SettingsRow, SettingsSection } from "@/components/ui/SettingsList";
import {
  REMINDER_INTERVALS,
  ReminderInterval,
} from "@/constants/notifications";
import { getNotificationContent } from "@/services/notificationService";
import { SWITCH_COLORS } from "@/constants/colors";

export default function RemindersSection() {
  const { t } = useTranslation("setup");
  const {
    enabled,
    intervalMinutes,
    permissionStatus,
    checkPermissions,
    requestPermissions,
    setEnabled,
    setInterval,
    scheduleReminders,
  } = useNotificationsStore();
  const { day } = useSetupStore();

  // The ref guards re-entrant handlers; the state mirrors it for rendering.
  const isLoading = useRef(false);
  const [isBusy, setIsBusy] = useState(false);

  useFocusEffect(
    useCallback(() => {
      checkPermissions();
    }, [checkPermissions]),
  );

  const runExclusive = async (action: () => Promise<void>) => {
    if (isLoading.current) return;
    isLoading.current = true;
    setIsBusy(true);
    try {
      await action();
    } finally {
      isLoading.current = false;
      setIsBusy(false);
    }
  };

  const reschedule = () => {
    const { title, body } = getNotificationContent();
    return scheduleReminders(day.startHour, day.endHour, title, body);
  };

  const handleToggle = (shouldEnable: boolean) =>
    runExclusive(async () => {
      if (!shouldEnable) {
        await setEnabled(false);
        return;
      }

      const status = await requestPermissions();
      if (status !== "granted") {
        Alert.alert(t("permissionRequired"), t("permissionDeniedMessage"), [
          { text: t("cancel"), style: "cancel" },
          { text: t("openSettings"), onPress: () => Linking.openSettings() },
        ]);
        return;
      }

      await setEnabled(true);
      await reschedule();
    });

  const handleIntervalChange = (value: string) =>
    runExclusive(async () => {
      await setInterval(Number(value) as ReminderInterval);
      // No-op unless reminders are enabled and permitted
      await reschedule();
    });

  const intervalOptions = REMINDER_INTERVALS.map((interval) => {
    const hours = interval / 60;
    return {
      label: t(hours === 1 ? "every1Hour" : `every${hours}Hours`),
      value: String(interval),
    };
  });

  return (
    <SettingsSection
      title={t("reminders")}
      footer={
        permissionStatus === "denied"
          ? t("permissionDenied")
          : t("activityHoursDescription")
      }
    >
      <SettingsRow
        label={t("enableReminders")}
        icon="bell"
        right={
          <Switch
            value={enabled}
            onValueChange={handleToggle}
            disabled={isBusy}
            trackColor={SWITCH_COLORS}
            thumbColor="#ffffff"
            accessibilityLabel={t("enableReminders")}
          />
        }
      />
      {enabled && (
        <ModalPicker
          label={t("reminderInterval")}
          icon="clock-o"
          options={intervalOptions}
          onSelect={handleIntervalChange}
          value={String(intervalMinutes)}
        />
      )}
    </SettingsSection>
  );
}
