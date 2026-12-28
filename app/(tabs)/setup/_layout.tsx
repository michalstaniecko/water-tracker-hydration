import { Stack } from "expo-router";
import { useTranslation } from "react-i18next";
import { useThemeColors } from "@/hooks/useThemeColors";

export default function SetupLayout() {
  const { t } = useTranslation("setup");
  const themeColors = useThemeColors();

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: themeColors.navBg },
        headerTintColor: themeColors.navText,
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          title: t("setup"),
        }}
      />
      <Stack.Screen
        name="quick-actions"
        options={{
          title: t("quickActions"),
          headerBackTitle: t("back"),
        }}
      />
    </Stack>
  );
}
