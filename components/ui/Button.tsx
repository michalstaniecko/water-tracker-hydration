import { Pressable, Text } from "react-native";
import { useHaptics, type HapticType } from "@/hooks/useHaptics";

type ButtonProps = {
  text: string;
  onPress?: () => void;
  disabled?: boolean;
  variant?: "filled" | "outlined";
  /**
   * Enable haptic feedback on button press.
   * - `true`: Uses "impactMedium" feedback
   * - `HapticType`: Uses the specified feedback type (e.g., "impactLight", "notificationSuccess")
   * - `false` or omitted: No haptic feedback
   */
  haptic?: HapticType | boolean;
};
function getContainerClassName(
  disabled: boolean | undefined,
  isOutlined: boolean,
): string {
  if (disabled) {
    return "bg-gray-400 dark:bg-gray-700 p-4 rounded-lg opacity-50";
  }
  if (isOutlined) {
    return "bg-white dark:bg-gray-900 border border-blue-500 dark:border-blue-400 p-4 rounded-lg active:opacity-50 transition-all";
  }
  return "bg-blue-500 p-4 rounded-lg active:opacity-50 active:bg-blue-400 transition-all";
}

export default function Button({
  text,
  onPress,
  disabled,
  variant = "filled",
  haptic,
}: ButtonProps) {
  const { triggerHaptic } = useHaptics();

  const handlePress = () => {
    if (!disabled) {
      if (haptic) {
        const hapticType =
          typeof haptic === "boolean" ? "impactMedium" : haptic;
        void triggerHaptic(hapticType);
      }
      onPress?.();
    }
  };
  const isOutlined = variant === "outlined";
  return (
    <Pressable
      onPress={handlePress}
      disabled={disabled}
      className={getContainerClassName(disabled, isOutlined)}
    >
      <Text
        className={`text-lg text-center font-bold ${isOutlined ? "text-blue-500 dark:text-blue-400" : "text-white"}`}
      >
        {text}
      </Text>
    </Pressable>
  );
}
