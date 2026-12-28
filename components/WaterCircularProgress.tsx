import React from "react";
import { Text } from "react-native";
import { useTranslation } from "react-i18next";
import { colors } from "@/constants/colors";
import CircularProgress from "@/components/CircularProgress";
import { usePace } from "@/hooks/usePace";
import { useThemeColors } from "@/hooks/useThemeColors";

const RING_SIZE = 240;
const STROKE_WIDTH = 20;

const toPercent = (amount: number, goal: number) =>
  goal > 0 ? Math.min((amount / goal) * 100, 100) : 0;

export default function WaterCircularProgress() {
  const { status, intake, goal, expected } = usePace();
  const { t } = useTranslation();
  const themeColors = useThemeColors();
  const isGoalMet = status === "goalMet";

  return (
    <CircularProgress
      size={RING_SIZE}
      strokeWidth={STROKE_WIDTH}
      progress={toPercent(intake, goal)}
      trackColor={
        isGoalMet ? themeColors.trackSuccess : themeColors.trackProgress
      }
      progressColor={isGoalMet ? colors.green[600] : colors.blue[500]}
      underlay={
        status === "behind"
          ? { progress: toPercent(expected, goal), color: colors.amber[500] }
          : undefined
      }
    >
      <Text className="text-3xl font-bold text-gray-900 dark:text-gray-100">
        {t("amountMl", { amount: intake })}
      </Text>
      <Text className="mt-1 text-base font-semibold text-gray-500 dark:text-gray-400">
        {t("waterGoalOf", { goal })}
      </Text>
    </CircularProgress>
  );
}
