import { useWaterStore } from "@/stores/water";
import { useSetupStore } from "@/stores/setup";
import { useGamificationStore } from "@/stores/gamification";
import { useNotificationsStore } from "@/stores/notifications";
import { logError } from "@/utils/errorLogging";
import { MAX_DAILY_WATER } from "@/constants/app";

/**
 * Reschedules notifications anchored to the current drink event.
 * Shared by addWater (useWater hook) and QuickActions component.
 */
export async function rescheduleNotificationsAfterDrink(): Promise<void> {
  const notificationsState = useNotificationsStore.getState();
  if (
    notificationsState.enabled &&
    notificationsState.permissionStatus === "granted"
  ) {
    const setupState = useSetupStore.getState();
    await notificationsState.onWaterDrunk(
      setupState.day.startHour,
      setupState.day.endHour,
    );
  }
}

export type UseWaterResult = {
  /** Today's Daily Intake in ml, as stored (string). */
  water: string;
  addWater: () => Promise<void>;
  removeWater: () => Promise<void>;
  /** Millilitres still needed to reach the Daily Goal; never negative. */
  leftToDrink: number;
  /** The Daily Goal in ml, as stored (string). */
  minimumWater: string;
  /** Daily Intake as a percentage of the Daily Goal, capped at 100. */
  percentOfDailyWater: number;
};

export function useWater(): UseWaterResult {
  const waterStore = useWaterStore();
  const setupStore = useSetupStore();
  const gamificationStore = useGamificationStore();

  const computeLeftToDrink = () => {
    const todayWater = waterStore.getTodayWater();
    const left = Number(setupStore.minimumWater) - Number(todayWater);
    return left < 0 ? 0 : left;
  };

  const percentOfDailyWater = () => {
    const todayWater = waterStore.getTodayWater();
    const minimumWater = Number(setupStore.minimumWater);

    if (minimumWater <= 0) {
      return 0;
    }

    const percent = (Number(todayWater) / minimumWater) * 100;
    return percent > 100 ? 100 : percent;
  };

  const addWater = async () => {
    try {
      const currentWater = waterStore.getTodayWater();
      const newCurrentWater = Math.min(
        Number(currentWater) + Number(setupStore.glassCapacity),
        MAX_DAILY_WATER,
      );
      await waterStore.setTodayWater(newCurrentWater.toString());
      gamificationStore.checkAndUnlockAchievements().catch(() => {});

      // Reschedule notifications anchored to this drink
      await rescheduleNotificationsAfterDrink();
    } catch (error) {
      logError(error, {
        operation: "addWater",
        component: "useWater",
      });
    }
  };

  const removeWater = async () => {
    try {
      const currentWater = waterStore.getTodayWater();
      const newCurrentWater =
        Number(currentWater) - Number(setupStore.glassCapacity);
      if (newCurrentWater <= 0) {
        await waterStore.setTodayWater("0");
        return;
      }
      await waterStore.setTodayWater(newCurrentWater.toString());
    } catch (error) {
      logError(error, {
        operation: "removeWater",
        component: "useWater",
      });
    }
  };

  return {
    water: waterStore.getTodayWater(),
    addWater,
    removeWater,
    leftToDrink: computeLeftToDrink(),
    minimumWater: setupStore.minimumWater,
    percentOfDailyWater: percentOfDailyWater(),
  };
}
