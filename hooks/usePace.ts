import { useEffect, useState } from "react";
import dayjs from "@/plugins/dayjs";
import { useSetupStore } from "@/stores/setup";
import { useWaterStore } from "@/stores/water";
import { getPace } from "@/utils/pace";

const REFRESH_INTERVAL = 10000;

const getMinuteOfDay = () => {
  const now = dayjs();
  return now.hour() * 60 + now.minute();
};

/** Today's intake compared with the time of day, kept up to date as time passes. */
export function usePace() {
  const { day, minimumWater, glassCapacity } = useSetupStore();
  const intake = Number(useWaterStore((state) => state.getTodayWater()));
  const [now, setNow] = useState(getMinuteOfDay);

  useEffect(() => {
    const interval = setInterval(
      () => setNow(getMinuteOfDay()),
      REFRESH_INTERVAL,
    );
    return () => clearInterval(interval);
  }, []);

  const goal = Number(minimumWater);
  const glass = Number(glassCapacity);

  return {
    ...getPace({
      now,
      startHour: day.startHour,
      endHour: day.endHour,
      intake,
      goal,
      glass,
    }),
    now: dayjs().startOf("day").minute(now).format("HH:mm"),
    intake,
    goal,
    glass,
  };
}
