/**
 * Application-wide constants for Water Tracker Hydration app.
 * Centralizes magic numbers used across multiple components and stores.
 */

export const PRIVACY_POLICY_URL =
  "https://hydration.ihumbak.website/privacy-policy";

// Glass capacity settings (in ml)
export const MIN_GLASS_CAPACITY = 50;
export const MAX_GLASS_CAPACITY = 475;
export const GLASS_STEP = 25;
export const DEFAULT_GLASS_CAPACITY = 250;

// Daily hydration goal (in ml)
export const DEFAULT_DAILY_GOAL = 2000;

// Safety cap for daily water intake (in ml)
export const MAX_DAILY_WATER = 10000;

// TypeScript type for picker options
export type PickerOption = {
  key: string;
  value: string;
  label: string;
};

// Quick Actions settings
export const MAX_QUICK_ACTIONS = 6;
export const MAX_QUICK_ACTION_AMOUNT = 5000;
export const DEFAULT_QUICK_ACTION_AMOUNT = 200;

/**
 * Generates an array of glass capacity options for the picker.
 * Options range from MIN_GLASS_CAPACITY to MAX_GLASS_CAPACITY with GLASS_STEP increments.
 */
export const generateGlassCapacityOptions = (): PickerOption[] => {
  const count = Math.floor((MAX_GLASS_CAPACITY - MIN_GLASS_CAPACITY) / GLASS_STEP) + 1;
  return Array.from({ length: count }, (_, i) => {
    const value = MIN_GLASS_CAPACITY + i * GLASS_STEP;
    return {
      key: `item-${i}`,
      value: `${value}`,
      label: `${value} ml`,
    };
  });
};

/**
 * Pre-computed glass capacity options for use in picker components.
 * This avoids recalculating options on each render.
 */
export const GLASS_CAPACITY_OPTIONS = generateGlassCapacityOptions();

/**
 * Picker option closest to the Glass size, which may be any amount.
 * Keeps the picker wheel and the amount being added in agreement.
 */
export const getClosestGlassOption = (glassCapacity: string): string => {
  const target = Number(glassCapacity) || DEFAULT_GLASS_CAPACITY;
  return GLASS_CAPACITY_OPTIONS.reduce((closest, option) =>
    Math.abs(Number(option.value) - target) <
    Math.abs(Number(closest.value) - target)
      ? option
      : closest,
  ).value;
};
