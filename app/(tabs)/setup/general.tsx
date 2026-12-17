import {
  Keyboard,
  ScrollView,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import Input from "@/components/ui/Input";
import { SetupOptions, useSetupStore } from "@/stores/setup";
import { useTranslation } from "react-i18next";
import { ModalPicker } from "@/components/ui/ModalPicker";
import { languages } from "@/config/languages";
import InputTime from "@/components/ui/InputTime";
import { useOnboardingStore, type Status } from "@/stores/onboarding";
import ErrorBoundary from "@/components/ErrorBoundary";
import { sanitizePositiveNumber } from "@/utils/validation";
import { IS_HAPTICS_SUPPORTED } from "@/hooks/useHaptics";
import { DEFAULT_GLASS_CAPACITY, DEFAULT_DAILY_GOAL } from "@/constants/app";

export default function GeneralSettings() {
  const { t } = useTranslation("setup");
  const setupStore = useSetupStore();
  const onboarding = useOnboardingStore();

  const mappedLanguages = languages.map((lang) => ({
    label: t(`${lang.label}`, { ns: "languages" }),
    value: lang.code,
  }));

  const handleChangeLanguage = (languageCode: string) => {
    void setupStore.setOption(SetupOptions.LANGUAGE_CODE, languageCode);
  };

  const handleStartTimeChange = (time: string) => {
    void setupStore.setOption(SetupOptions.DAY, {
      startHour: time,
      endHour: setupStore.day.endHour,
    });
  };

  const handleEndTimeChange = (time: string) => {
    void setupStore.setOption(SetupOptions.DAY, {
      startHour: setupStore.day.startHour,
      endHour: time,
    });
  };

  const handleChangeOnboarding = (value: string) => {
    void onboarding.setStatus(value as Status);
  };

  const handleGlassCapacityBlur = async (value: string) => {
    // Sanitize and persist on blur
    const sanitized = sanitizePositiveNumber(
      value,
      String(DEFAULT_GLASS_CAPACITY),
    );
    await setupStore.setGlassCapacity(sanitized);
  };

  const handleMinimumWaterBlur = async (value: string) => {
    // Sanitize and persist on blur
    const sanitized = sanitizePositiveNumber(value, String(DEFAULT_DAILY_GOAL));
    await setupStore.setMinimumWater(sanitized);
  };

  return (
    <ErrorBoundary componentName="General Settings">
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <ScrollView
          className="dark:bg-gray-950"
          contentContainerClassName={"gap-5 flex-1 p-5"}
        >
          <View className={"gap-1"}>
            <Input
              label={t("glassCapacityInMl")}
              keyboardType={"numeric"}
              value={setupStore.glassCapacity as unknown as string}
              onChangeText={(text) => {
                setupStore.setGlassCapacityTemp(text);
              }}
              onBlur={handleGlassCapacityBlur}
              placeholder={"0"}
            />
          </View>
          <View className={"gap-1"}>
            <Input
              label={t("dailyWaterRequirementInMl")}
              keyboardType={"numeric"}
              value={setupStore.minimumWater as unknown as string}
              onChangeText={(text) => {
                setupStore.setMinimumWaterTemp(text);
              }}
              onBlur={handleMinimumWaterBlur}
              placeholder={"0"}
            />
          </View>

          <View className={"flex-row justify-between"}>
            <View className={"w-[48%]"}>
              <InputTime
                value={setupStore.day.startHour}
                label={t("startOfTheDay")}
                onChange={handleStartTimeChange}
                confirmText={t("confirm", { ns: "translation" })}
                cancelText={t("cancel", { ns: "translation" })}
              />
            </View>
            <View className={"w-[48%]"}>
              <InputTime
                value={setupStore.day.endHour}
                label={t("endOfTheDay")}
                onChange={handleEndTimeChange}
                confirmText={t("confirm", { ns: "translation" })}
                cancelText={t("cancel", { ns: "translation" })}
              />
            </View>
          </View>
          <View>
            <ModalPicker
              label={t("selectLanguage")}
              options={mappedLanguages}
              onSelect={handleChangeLanguage}
              value={setupStore[SetupOptions.LANGUAGE_CODE]}
            />
          </View>
          <View>
            <ModalPicker
              label={t("enableOnboarding")}
              options={[
                {
                  label: t("on"),
                  value: "in-progress",
                },
                {
                  label: t("off"),
                  value: "completed",
                },
              ]}
              onSelect={handleChangeOnboarding}
              value={onboarding.status}
            />
          </View>
          {IS_HAPTICS_SUPPORTED && (
            <View>
              <ModalPicker
                label={t("hapticFeedback")}
                options={[
                  {
                    label: t("on"),
                    value: "on",
                  },
                  {
                    label: t("off"),
                    value: "off",
                  },
                ]}
                onSelect={(value) =>
                  setupStore.setHapticsEnabled(value === "on")
                }
                value={setupStore.hapticsEnabled ? "on" : "off"}
              />
            </View>
          )}
        </ScrollView>
      </TouchableWithoutFeedback>
    </ErrorBoundary>
  );
}
