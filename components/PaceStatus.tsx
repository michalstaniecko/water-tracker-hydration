import { Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import { usePace } from "@/hooks/usePace";
import { useThemeColors } from "@/hooks/useThemeColors";
import type { PaceStatus as Status } from "@/utils/pace";

/** Above this many Glasses the user is told to catch up gradually. */
const CATCH_UP_GLASSES = 2;

const TONES = {
  behind: {
    box: "bg-amber-50 dark:bg-amber-950",
    title: "text-amber-800 dark:text-amber-300",
    color: "paceBehind",
    icon: "tint",
  },
  good: {
    box: "bg-green-50 dark:bg-green-950",
    title: "text-green-700 dark:text-green-300",
    color: "paceGood",
    icon: "check-circle",
  },
  neutral: {
    box: "bg-blue-50 dark:bg-blue-950",
    title: "text-blue-700 dark:text-blue-300",
    color: "paceNeutral",
    icon: "tint",
  },
} as const;

const TONE_BY_STATUS: Record<Status, keyof typeof TONES> = {
  start: "neutral",
  behind: "behind",
  onTrack: "good",
  goalMet: "good",
  dayOver: "neutral",
};

/** One-line answer to "am I drinking in step with my day?" */
export default function PaceStatus() {
  const { t } = useTranslation();
  const themeColors = useThemeColors();
  const { status, now, expected, missing, nextGlassAt, goal, glass } =
    usePace();
  const tone = TONES[TONE_BY_STATUS[status]];

  const texts: Record<Status, { title: string; hint?: string }> = {
    start: {
      title: t("paceStartTitle"),
      hint: t("paceStartHint", { amount: t("amountMl", { amount: goal }) }),
    },
    behind: {
      title: t("paceBehindTitle"),
      hint:
        missing > CATCH_UP_GLASSES * glass
          ? t("paceCatchUpHint")
          : t("paceBehindHint", {
              time: now,
              amount: t("amountMl", { amount: expected }),
            }),
    },
    onTrack: {
      title: t("paceOnTrackTitle"),
      hint: nextGlassAt
        ? t("paceOnTrackHint", { time: nextGlassAt })
        : undefined,
    },
    goalMet: { title: t("paceGoalMetTitle"), hint: t("paceGoalMetHint") },
    dayOver: { title: t("paceDayOverTitle"), hint: t("paceDayOverHint") },
  };
  const { title, hint } = texts[status];

  return (
    <View
      className={`flex-row items-center gap-3 rounded-xl px-4 py-3.5 ${tone.box}`}
    >
      <View className="w-6 items-center">
        <FontAwesome
          name={tone.icon}
          size={24}
          color={themeColors[tone.color]}
        />
      </View>
      <View className="flex-1 gap-0.5">
        <Text className={`text-base font-bold ${tone.title}`}>{title}</Text>
        {hint && (
          <Text className="text-sm text-gray-700 dark:text-gray-300">
            {hint}
          </Text>
        )}
      </View>
    </View>
  );
}
