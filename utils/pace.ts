import { roundToTen } from "@/utils/numbers";
import { isValidTimeFormat } from "@/utils/validation";

/**
 * - `start`: Activity Hours are on (or ahead), nothing drunk yet and nothing is due
 * - `behind`: at least a Glass (or whatever is left of the Daily Goal) is due
 * - `onTrack`: intake keeps up with the time of day
 * - `goalMet`: Daily Goal reached, regardless of the time
 * - `dayOver`: Activity Hours have ended without reaching the Daily Goal
 */
export type PaceStatus = "start" | "behind" | "onTrack" | "goalMet" | "dayOver";

export type Pace = {
  status: PaceStatus;
  /** Intake (ml) that keeps up with the time of day, rounded to 10 ml */
  expected: number;
  /** How much (ml) is missing to `expected`; 0 unless behind */
  missing: number;
  /** "HH:mm" at which the next Glass is due; null unless on track */
  nextGlassAt: string | null;
};

type PaceInput = {
  /** Minutes since midnight */
  now: number;
  startHour: string;
  endHour: string;
  intake: number;
  goal: number;
  glass: number;
};

const MINUTES_IN_DAY = 24 * 60;
const NEXT_GLASS_STEP = 5;

const toMinutes = (time: string): number => {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + (minutes || 0);
};

const toTime = (minutes: number): string => {
  const wrapped = minutes % MINUTES_IN_DAY;
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${pad(Math.floor(wrapped / 60))}:${pad(wrapped % 60)}`;
};

/**
 * Compares today's intake with the Daily Goal spread evenly over the Activity Hours.
 *
 * A Day ends at midnight, so Activity Hours that run past it count until midnight.
 */
export function getPace({
  now,
  startHour,
  endHour,
  intake,
  goal,
  glass,
}: PaceInput): Pace {
  const none = { expected: 0, missing: 0, nextGlassAt: null };

  if (intake >= goal) {
    return { ...none, status: "goalMet" };
  }
  if (!isValidTimeFormat(startHour) || !isValidTimeFormat(endHour)) {
    return { ...none, status: intake > 0 ? "onTrack" : "start" };
  }

  const start = toMinutes(startHour);
  const end = toMinutes(endHour) > start ? toMinutes(endHour) : MINUTES_IN_DAY;

  if (now >= end) {
    return { ...none, status: "dayOver" };
  }

  const elapsed = Math.max(0, now - start) / (end - start);
  const expected = roundToTen(goal * elapsed);
  // Being a few sips late is fine: a drink is due only once a whole Glass is.
  const nextDrink = Math.min(intake + glass, goal);

  if (expected >= nextDrink) {
    return {
      status: "behind",
      expected,
      missing: expected - intake,
      nextGlassAt: null,
    };
  }

  const dueAt = start + (nextDrink / goal) * (end - start);
  return {
    status: intake > 0 ? "onTrack" : "start",
    expected,
    missing: 0,
    nextGlassAt: toTime(
      Math.min(Math.ceil(dueAt / NEXT_GLASS_STEP) * NEXT_GLASS_STEP, end),
    ),
  };
}
