import { useState } from "react";
import { Alert, Pressable, ScrollView, Switch, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import AmountModal from "@/components/ui/AmountModal";
import ErrorBoundary from "@/components/ErrorBoundary";
import { SettingsRow, SettingsSection } from "@/components/ui/SettingsList";
import { QuickAction, useSetupStore } from "@/stores/setup";
import {
  DEFAULT_QUICK_ACTION_AMOUNT,
  MAX_QUICK_ACTION_AMOUNT,
  MAX_QUICK_ACTIONS,
} from "@/constants/app";
import { SWITCH_COLORS } from "@/constants/colors";
import { useThemeColors } from "@/hooks/useThemeColors";

export default function QuickActionsSettings() {
  const { t } = useTranslation(["setup", "translation"]);
  const { quickActions, updateQuickAction, setQuickActions } = useSetupStore();
  const [editedAction, setEditedAction] = useState<QuickAction | null>(null);
  const themeColors = useThemeColors();

  const handleSave = (amount: string) => {
    if (editedAction) {
      updateQuickAction(editedAction.id, { amount: Number(amount) });
    }
    setEditedAction(null);
  };

  const handleAdd = () => {
    const action: QuickAction = {
      id: `custom-${Date.now()}`,
      amount: DEFAULT_QUICK_ACTION_AMOUNT,
      labelKey: "quickActionCustom",
      enabled: true,
    };
    setQuickActions([...quickActions, action]);
    setEditedAction(action);
  };

  const handleRemove = (id: string) => {
    Alert.alert(t("confirmDelete"), t("confirmDeleteQuickAction"), [
      { text: t("cancel"), style: "cancel" },
      {
        text: t("delete"),
        style: "destructive",
        onPress: () =>
          setQuickActions(quickActions.filter((action) => action.id !== id)),
      },
    ]);
  };

  return (
    <ErrorBoundary componentName="Quick Actions Settings">
      <ScrollView
        className="bg-gray-100 dark:bg-gray-950"
        contentContainerClassName="gap-7 px-4 py-5"
      >
        <SettingsSection footer={t("quickActionsDescription")}>
          {quickActions.map((action) => (
            <View
              key={action.id}
              className="min-h-[60px] flex-row items-center gap-3 px-4 py-2"
            >
              <Pressable
                onPress={() => setEditedAction(action)}
                className="flex-1 flex-row items-center gap-4 active:opacity-50"
                accessibilityRole="button"
                accessibilityLabel={t(
                  "translation:editQuickActionAccessibilityLabel",
                  { amount: action.amount },
                )}
                accessibilityHint={t(
                  "translation:editQuickActionAccessibilityHint",
                )}
              >
                <View className="w-6 items-center">
                  <FontAwesome
                    name="pencil"
                    size={16}
                    color={themeColors.iconPrimary}
                  />
                </View>
                <View className="flex-1">
                  <Text className="text-base font-semibold text-gray-900 dark:text-gray-100">
                    {action.amount} ml
                  </Text>
                  <Text className="text-sm text-gray-600 dark:text-gray-400">
                    {t(`translation:${action.labelKey}`)}
                  </Text>
                </View>
              </Pressable>
              {action.id.startsWith("custom-") && (
                <Pressable
                  onPress={() => handleRemove(action.id)}
                  className="p-3 active:opacity-50"
                  accessibilityRole="button"
                  accessibilityLabel={t(
                    "translation:deleteQuickActionAccessibilityLabel",
                    { amount: action.amount },
                  )}
                >
                  <FontAwesome
                    name="trash"
                    size={18}
                    color={themeColors.iconDanger}
                  />
                </Pressable>
              )}
              <Switch
                value={action.enabled}
                onValueChange={(enabled) =>
                  updateQuickAction(action.id, { enabled })
                }
                trackColor={SWITCH_COLORS}
                thumbColor="#ffffff"
                accessibilityLabel={`${t(`translation:${action.labelKey}`)}, ${action.amount} ml`}
              />
            </View>
          ))}
          <SettingsRow
            label={t("addQuickAction")}
            icon="plus"
            onPress={handleAdd}
            disabled={quickActions.length >= MAX_QUICK_ACTIONS}
          />
        </SettingsSection>
      </ScrollView>

      {editedAction && (
        <AmountModal
          title={t(`translation:${editedAction.labelKey}`)}
          value={String(editedAction.amount)}
          max={MAX_QUICK_ACTION_AMOUNT}
          onSave={handleSave}
          onDismiss={() => setEditedAction(null)}
        />
      )}
    </ErrorBoundary>
  );
}
