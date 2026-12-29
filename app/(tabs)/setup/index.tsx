import { useState } from "react";
import { Linking, ScrollView } from "react-native";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import AmountModal from "@/components/ui/AmountModal";
import ErrorBoundary from "@/components/ErrorBoundary";
import InputTime from "@/components/ui/InputTime";
import { ModalPicker } from "@/components/ui/ModalPicker";
import { SettingsRow, SettingsSection } from "@/components/ui/SettingsList";
import DataSection from "@/components/setup/DataSection";
import RemindersSection from "@/components/setup/RemindersSection";
import { languages } from "@/config/languages";
import { MAX_DAILY_WATER, PRIVACY_POLICY_URL } from "@/constants/app";
import { useConsentStore } from "@/stores/consent";
import { SetupOptions, useSetupStore } from "@/stores/setup";
import { ThemePreference, useThemeStore } from "@/stores/theme";
import { logError } from "@/utils/errorLogging";

export default function Settings() {
  const router = useRouter();
  const { t } = useTranslation([
    "setup",
    "consent",
    "languages",
    "translation",
  ]);
  const { minimumWater, quickActions, day, languageCode, ...setup } =
    useSetupStore();
  const { preference, setPreference } = useThemeStore();
  const { privacyOptionsRequired, showPrivacyOptions } = useConsentStore();
  const [isEditingGoal, setIsEditingGoal] = useState(false);

  const enabledAmounts = quickActions
    .filter((action) => action.enabled)
    .map((action) => action.amount);

  const handleGoalSave = (goal: string) => {
    setIsEditingGoal(false);
    setup.setMinimumWater(goal);
  };

  const openPrivacyPolicy = async () => {
    try {
      await Linking.openURL(PRIVACY_POLICY_URL);
    } catch (error) {
      logError(error, {
        operation: "openPrivacyPolicy",
        component: "Settings",
      });
    }
  };

  const timePickerTexts = {
    confirmText: t("translation:confirm"),
    cancelText: t("translation:cancel"),
  };

  return (
    <ErrorBoundary componentName="Settings">
      <ScrollView
        className="bg-gray-100 dark:bg-gray-950"
        contentContainerClassName="gap-7 px-4 py-5"
      >
        <SettingsSection title={t("sectionDrinking")}>
          <SettingsRow
            label={t("dailyGoal")}
            icon="tint"
            value={`${minimumWater} ml`}
            onPress={() => setIsEditingGoal(true)}
          />
          <SettingsRow
            label={t("quickActions")}
            icon="bolt"
            value={
              enabledAmounts.length > 0
                ? `${enabledAmounts.join(" · ")} ml`
                : t("off")
            }
            onPress={() => router.push("/(tabs)/setup/quick-actions")}
          />
        </SettingsSection>

        <SettingsSection title={t("activityHours")}>
          <InputTime
            label={t("translation:dayStart")}
            icon="sun-o"
            value={day.startHour}
            onChange={(startHour) =>
              setup.setOption(SetupOptions.DAY, { ...day, startHour })
            }
            {...timePickerTexts}
          />
          <InputTime
            label={t("translation:dayEnd")}
            icon="moon-o"
            value={day.endHour}
            onChange={(endHour) =>
              setup.setOption(SetupOptions.DAY, { ...day, endHour })
            }
            {...timePickerTexts}
          />
        </SettingsSection>

        <RemindersSection />

        <SettingsSection title={t("sectionApp")}>
          <ModalPicker
            label={t("language")}
            icon="globe"
            options={languages.map((language) => ({
              label: t(`languages:${language.label}`),
              value: language.code,
            }))}
            onSelect={setup.setLanguageCode}
            value={languageCode}
          />
          <ModalPicker
            label={t("theme")}
            icon="adjust"
            options={[
              { label: t("themeAuto"), value: "auto" },
              { label: t("themeLight"), value: "light" },
              { label: t("themeDark"), value: "dark" },
            ]}
            onSelect={(value) => setPreference(value as ThemePreference)}
            value={preference}
          />
          {privacyOptionsRequired && (
            <SettingsRow
              label={t("consent:privacySettings")}
              icon="shield"
              onPress={showPrivacyOptions}
            />
          )}
          <SettingsRow
            label={t("consent:privacyPolicy")}
            icon="file-text-o"
            onPress={openPrivacyPolicy}
          />
        </SettingsSection>

        <DataSection />
      </ScrollView>

      {isEditingGoal && (
        <AmountModal
          title={t("dailyGoal")}
          value={minimumWater}
          max={MAX_DAILY_WATER}
          onSave={handleGoalSave}
          onDismiss={() => setIsEditingGoal(false)}
        />
      )}
    </ErrorBoundary>
  );
}
