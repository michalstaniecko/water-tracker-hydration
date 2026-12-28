import { Children, Fragment, ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import { useThemeColors } from "@/hooks/useThemeColors";

export type SettingsIcon = React.ComponentProps<typeof FontAwesome>["name"];

type SettingsSectionProps = {
  title?: string;
  /** Short explanation shown under the group */
  footer?: string;
  children: ReactNode;
};

/** A titled group of settings rows separated by hairlines. */
export function SettingsSection({
  title,
  footer,
  children,
}: SettingsSectionProps) {
  const rows = Children.toArray(children);

  return (
    <View className="gap-2">
      {title && (
        <Text
          className="px-4 text-sm font-semibold text-gray-600 dark:text-gray-400"
          accessibilityRole="header"
        >
          {title}
        </Text>
      )}
      <View className="overflow-hidden rounded-xl bg-white dark:bg-gray-900">
        {rows.map((row, index) => (
          <Fragment key={index}>
            {index > 0 && (
              <View className="ml-14 h-px bg-gray-200 dark:bg-gray-800" />
            )}
            {row}
          </Fragment>
        ))}
      </View>
      {footer && (
        <Text className="px-4 text-sm text-gray-600 dark:text-gray-400">
          {footer}
        </Text>
      )}
    </View>
  );
}

type SettingsRowProps = {
  label: string;
  icon?: SettingsIcon;
  /** Current value, shown on the right */
  value?: string;
  onPress?: () => void;
  disabled?: boolean;
  /** Replaces the value and chevron, e.g. with a Switch */
  right?: ReactNode;
};

/** A single settings row: icon, label, and the current value or a control. */
export function SettingsRow({
  label,
  icon,
  value,
  onPress,
  disabled,
  right,
}: SettingsRowProps) {
  const themeColors = useThemeColors();

  const content = (
    <>
      {icon && (
        <View className="w-6 items-center">
          <FontAwesome name={icon} size={18} color={themeColors.iconPrimary} />
        </View>
      )}
      <Text className="flex-1 text-base text-gray-900 dark:text-gray-100">
        {label}
      </Text>
      {right ?? (
        <>
          {value !== undefined && (
            <Text
              className="max-w-[50%] text-right text-base text-gray-600 dark:text-gray-400"
              numberOfLines={1}
            >
              {value}
            </Text>
          )}
          {onPress && (
            <FontAwesome
              name="angle-right"
              size={18}
              color={themeColors.iconMuted}
            />
          )}
        </>
      )}
    </>
  );

  const className =
    "min-h-[52px] flex-row items-center gap-4 px-4 py-3 active:bg-gray-100 dark:active:bg-gray-800";

  if (!onPress) {
    return <View className={className}>{content}</View>;
  }

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      className={`${className} ${disabled ? "opacity-50" : ""}`}
      accessibilityRole="button"
      accessibilityLabel={value !== undefined ? `${label}: ${value}` : label}
      accessibilityState={{ disabled: !!disabled }}
    >
      {content}
    </Pressable>
  );
}
