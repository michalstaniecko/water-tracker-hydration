import DatePicker from "react-native-date-picker";
import { useState } from "react";
import { convertDateToFormat } from "@/utils/date";
import { SettingsIcon, SettingsRow } from "@/components/ui/SettingsList";
import dayjs from "@/plugins/dayjs";

const TIME_FORMAT = "HH:mm";

type Props = {
  value: string;
  onChange: (time: string) => void;
  label: string;
  icon?: SettingsIcon;
  confirmText: string;
  cancelText: string;
};

/** Settings row that opens the native time picker. */
export default function InputTime({
  value,
  onChange,
  label,
  icon,
  confirmText,
  cancelText,
}: Props) {
  const [open, setOpen] = useState(false);

  const handleConfirm = (date: Date) => {
    setOpen(false);
    onChange(convertDateToFormat(date, TIME_FORMAT));
  };

  return (
    <>
      <SettingsRow
        label={label}
        icon={icon}
        value={value}
        onPress={() => setOpen(true)}
      />
      <DatePicker
        title={label}
        confirmText={confirmText}
        cancelText={cancelText}
        date={dayjs(value, TIME_FORMAT).toDate()}
        modal={true}
        open={open}
        onCancel={() => setOpen(false)}
        onConfirm={handleConfirm}
        minuteInterval={10}
        mode={"time"}
      />
    </>
  );
}
