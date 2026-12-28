import { useState } from "react";
import { Text, TextInput, View } from "react-native";
import { useTranslation } from "react-i18next";
import Modal, { ModalHeader } from "@/components/ui/Modal";
import { sanitizePositiveNumber } from "@/utils/validation";

type Props = {
  title: string;
  description?: string;
  /** Amount in ml to start from; also used when the input is left invalid */
  value: string;
  max: number;
  onSave: (amount: string) => void;
  onDismiss: () => void;
};

/**
 * Dialog for typing an amount of water in ml.
 * Mount it only while it is open, so it always starts from the current value.
 */
export default function AmountModal({
  title,
  description,
  value,
  max,
  onSave,
  onDismiss,
}: Props) {
  const { t } = useTranslation();
  const [text, setText] = useState(value);

  const handleConfirm = () => {
    const amount = parseInt(sanitizePositiveNumber(text, value), 10);
    onSave(String(Math.min(Math.max(amount, 1), max)));
  };

  return (
    <Modal
      visible
      onDismiss={onDismiss}
      closeText={t("cancel")}
      onConfirm={handleConfirm}
      confirmText={t("confirm")}
    >
      <ModalHeader title={title} />
      {description && (
        <Text className="mb-3 text-center text-base text-gray-600 dark:text-gray-400">
          {description}
        </Text>
      )}
      <View className="flex-row items-baseline justify-center gap-2">
        <TextInput
          className="min-w-[120px] border-b-2 border-gray-300 py-2 text-center text-4xl font-bold text-gray-900 focus:border-blue-500 dark:border-gray-600 dark:text-gray-100"
          value={text}
          onChangeText={setText}
          onSubmitEditing={handleConfirm}
          keyboardType="number-pad"
          maxLength={String(max).length}
          selectTextOnFocus
          accessibilityLabel={title}
        />
        <Text className="text-xl text-gray-600 dark:text-gray-400">ml</Text>
      </View>
    </Modal>
  );
}
