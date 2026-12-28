import { Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { colors } from "@/constants/colors";
import { usePace } from "@/hooks/usePace";

type ItemProps = {
  swatch: string;
  amount: number;
  label: string;
  amountClassName: string;
};

function SummaryItem({ swatch, amount, label, amountClassName }: ItemProps) {
  const { t } = useTranslation();

  return (
    <View className="flex-1 items-center gap-1 px-2" accessible>
      <View className="flex-row items-center gap-2">
        <View
          className="h-3 w-[22px] rounded-full"
          style={{ backgroundColor: swatch }}
        />
        <Text className={`text-[22px] font-bold ${amountClassName}`}>
          {t("amountMl", { amount })}
        </Text>
      </View>
      <Text className="text-center text-[15px] text-gray-700 dark:text-gray-300">
        {label}
      </Text>
    </View>
  );
}

/** Explains the colours of the water ring in amounts. */
export default function PaceSummary() {
  const { t } = useTranslation();
  const { status, intake, goal, missing } = usePace();
  const isGoalMet = status === "goalMet";

  return (
    <View className="flex-row items-center">
      <SummaryItem
        swatch={isGoalMet ? colors.green[600] : colors.blue[500]}
        amount={intake}
        label={t("paceDrunk")}
        amountClassName={
          isGoalMet
            ? "text-green-700 dark:text-green-300"
            : "text-blue-700 dark:text-blue-300"
        }
      />
      {!isGoalMet && (
        <>
          <View className="h-10 w-px bg-gray-200 dark:bg-gray-700" />
          {status === "behind" ? (
            <SummaryItem
              swatch={colors.amber[500]}
              amount={missing}
              label={t("paceToCatchUp")}
              amountClassName="text-amber-800 dark:text-amber-300"
            />
          ) : (
            <SummaryItem
              swatch={colors.blue[200]}
              amount={goal - intake}
              label={t("paceLeftToday")}
              amountClassName="text-gray-700 dark:text-gray-300"
            />
          )}
        </>
      )}
    </View>
  );
}
