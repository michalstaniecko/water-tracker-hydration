import { useTranslation } from "react-i18next";
import AmountModal from "@/components/ui/AmountModal";
import { MAX_DAILY_WATER } from "@/constants/app";
import { useOnboardingStore } from "@/stores/onboarding";
import { useSetupStore } from "@/stores/setup";

/** Asks a new user for their Daily Goal, once, on first start. */
export default function GoalQuestion() {
  const { t } = useTranslation("onboarding");
  const { status, setCompleted } = useOnboardingStore();
  const { minimumWater, setMinimumWater } = useSetupStore();

  if (status === "completed") {
    return null;
  }

  const handleSave = async (goal: string) => {
    await setMinimumWater(goal);
    await setCompleted();
  };

  return (
    <AmountModal
      title={t("goal.title")}
      description={t("goal.description")}
      value={minimumWater}
      max={MAX_DAILY_WATER}
      onSave={handleSave}
      onDismiss={setCompleted}
    />
  );
}
