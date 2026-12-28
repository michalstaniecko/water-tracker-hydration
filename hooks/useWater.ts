import { useSetupStore } from "@/stores/setup";
import { useNotificationsStore } from "@/stores/notifications";

/**
 * Reschedules notifications anchored to the current drink event.
 * Shared by every action that logs a Drink.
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
