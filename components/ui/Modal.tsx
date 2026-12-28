import {
  KeyboardAvoidingView,
  Modal as RNModal,
  Platform,
  TouchableWithoutFeedback,
  View,
  Text,
} from "react-native";
import Button from "@/components/ui/Button";

type ModalProps = {
  visible?: boolean;
  children: React.ReactNode;
  onDismiss?: (visible: boolean) => void;
  closeText?: string;
  onConfirm?: () => void;
  confirmText?: string;
};
export default function Modal({
  children,
  visible = false,
  onDismiss,
  closeText = "Close",
  onConfirm,
  confirmText,
}: ModalProps) {
  const handleClose = () => {
    onDismiss?.(false);
  };

  return (
    <RNModal
      animationType={"fade"}
      transparent={true}
      visible={visible}
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className={"bg-gray-700/75 flex-1 justify-center p-5"}
      >
        <TouchableWithoutFeedback onPress={handleClose}>
          <View className={"absolute top-0 left-0 right-0 bottom-0"} />
        </TouchableWithoutFeedback>
        <View className={"gap-3"}>
          <View
            className={"bg-white dark:bg-gray-900 p-5 rounded-lg shadow-sm"}
          >
            {children}
          </View>
          <View className={onConfirm ? "flex-row gap-3" : undefined}>
            {onConfirm && (
              <View className="flex-1">
                <Button
                  text={closeText}
                  onPress={handleClose}
                  variant="outlined"
                />
              </View>
            )}
            <View className={onConfirm ? "flex-1" : undefined}>
              <Button
                text={onConfirm ? (confirmText ?? "Confirm") : closeText}
                onPress={onConfirm ?? handleClose}
              />
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </RNModal>
  );
}

export const ModalHeader = ({ title }: { title: string }) => {
  return (
    <View className={"mb-3"}>
      <Text
        className={
          "uppercase text-sm font-semibold text-gray-800 dark:text-gray-200 text-center"
        }
      >
        {title}
      </Text>
    </View>
  );
};
