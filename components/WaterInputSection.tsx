import { View, Text, Pressable } from "react-native";
import { useSetupStore } from "@/stores/setup";
import { useWaterStore } from "@/stores/water";
import { rescheduleNotificationsAfterDrink } from "@/hooks/useWater";
import { useTranslation } from "react-i18next";
import { useHaptics } from "@/hooks/useHaptics";
import { logError } from "@/utils/errorLogging";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import { useMemo, useState } from "react";
import PickerWheel from "@/components/ui/PickerWheel";
import Modal, { ModalHeader } from "@/components/ui/Modal";
import {
  getClosestGlassOption,
  GLASS_CAPACITY_OPTIONS,
  MAX_DAILY_WATER,
} from "@/constants/app";
import { useThemeColors } from "@/hooks/useThemeColors";

type ModalMode = "add" | "remove" | null;

type Props = {
  trackWaterAdd: () => Promise<void>;
};

export default function WaterInputSection({ trackWaterAdd }: Props) {
  const { t } = useTranslation();
  const { quickActions, glassCapacity } = useSetupStore();
  const waterStore = useWaterStore();
  const { impactMedium, impactLight } = useHaptics();
  const [modalMode, setModalMode] = useState<ModalMode>(null);
  const [selectedAmount, setSelectedAmount] = useState(glassCapacity);
  const themeColors = useThemeColors();

  const enabledActions = useMemo(
    () => quickActions.filter((action) => action.enabled),
    [quickActions],
  );

  const handleQuickAction = async (amount: number) => {
    try {
      impactMedium();
      const currentWater = waterStore.getTodayWater();
      const newCurrentWater = Math.min(
        Number(currentWater) + amount,
        MAX_DAILY_WATER,
      );
      await waterStore.setTodayWater(newCurrentWater.toString());
      trackWaterAdd().catch(() => {});
      await rescheduleNotificationsAfterDrink();
    } catch (error) {
      logError(error, {
        operation: "handleQuickAction",
        component: "WaterInputSection",
      });
    }
  };

  const openModal = (mode: "add" | "remove") => {
    setSelectedAmount(getClosestGlassOption(glassCapacity));
    setModalMode(mode);
  };

  const handleConfirm = async () => {
    const amount = Number(selectedAmount);
    if (modalMode === "add") {
      try {
        impactMedium();
        const currentWater = Number(waterStore.getTodayWater());
        const newWater = Math.min(currentWater + amount, MAX_DAILY_WATER);
        await waterStore.setTodayWater(newWater.toString());
        trackWaterAdd().catch(() => {});
        await rescheduleNotificationsAfterDrink();
      } catch (error) {
        logError(error, {
          operation: "handleConfirmAdd",
          component: "WaterInputSection",
        });
      }
    } else if (modalMode === "remove") {
      impactLight();
      const currentWater = Number(waterStore.getTodayWater());
      const newWater = Math.max(currentWater - amount, 0);
      await waterStore.setTodayWater(newWater.toString());
    }
    setModalMode(null);
  };

  const modalTitle =
    modalMode === "add" ? t("selectAmountToAdd") : t("selectAmountToRemove");

  const confirmText =
    modalMode === "add"
      ? t("addAmount", { amount: selectedAmount })
      : t("removeAmount", { amount: selectedAmount });

  return (
    <View className="gap-3">
      {enabledActions.length > 0 && (
        <View className="flex-row gap-2">
          {enabledActions.map((action) => (
            <Pressable
              key={action.id}
              onPress={() => handleQuickAction(action.amount)}
              className="flex-1 bg-blue-600 rounded-lg px-1 py-2.5 active:opacity-70"
              accessibilityRole="button"
              accessibilityLabel={t("quickActionAccessibilityLabel", {
                amount: action.amount,
                label: t(action.labelKey),
              })}
              accessibilityHint={t("quickActionAccessibilityHint", {
                amount: action.amount,
              })}
            >
              <View className="items-center">
                <Text className="text-white font-bold text-base">
                  +{t("amountMl", { amount: action.amount })}
                </Text>
                <Text className="text-white text-xs">{t(action.labelKey)}</Text>
              </View>
            </Pressable>
          ))}
        </View>
      )}

      <View className="flex-row gap-2">
        <Pressable
          onPress={() => openModal("remove")}
          className="flex-1 flex-row items-center justify-center gap-2 border border-blue-600 dark:border-blue-400 rounded-lg py-3 active:opacity-50"
          accessibilityRole="button"
          accessibilityLabel={t("removeWater")}
        >
          <FontAwesome name="minus" size={14} color={themeColors.iconPrimary} />
          <Text className="text-blue-600 dark:text-blue-400 text-base font-semibold">
            {t("removeWater")}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => openModal("add")}
          className="flex-1 flex-row items-center justify-center gap-2 bg-blue-600 rounded-lg py-3 active:opacity-50"
          accessibilityRole="button"
          accessibilityLabel={t("addWater")}
        >
          <FontAwesome name="plus" size={14} color={themeColors.iconInverse} />
          <Text className="text-white text-base font-semibold">
            {t("addWater")}
          </Text>
        </Pressable>
      </View>

      <Modal
        visible={modalMode !== null}
        onDismiss={() => setModalMode(null)}
        closeText={t("cancel")}
        onConfirm={handleConfirm}
        confirmText={confirmText}
      >
        <ModalHeader title={modalTitle} />
        <PickerWheel
          options={GLASS_CAPACITY_OPTIONS}
          value={selectedAmount}
          onValueChange={setSelectedAmount}
        />
      </Modal>
    </View>
  );
}
