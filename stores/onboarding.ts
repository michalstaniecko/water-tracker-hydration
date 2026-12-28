import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { logError } from "@/utils/errorLogging";

export type Status = "completed" | "in-progress";

type OnboardingStore = {
  /** "in-progress" until the user has answered or dismissed the goal question */
  status: Status;
  setStatus: (status: Status) => Promise<void>;
  setCompleted: () => Promise<void>;
  fetchOrInitData: () => Promise<void>;
};

const storageKey = "onboardingCompleted";

export const useOnboardingStore = create<OnboardingStore>((set, get) => ({
  // Until storage is read, assume completed so returning users see no flash
  status: "completed",

  setStatus: async (status: Status) => {
    set({ status });
    try {
      await AsyncStorage.setItem(storageKey, JSON.stringify(status));
    } catch (error) {
      logError(error, {
        operation: "setStatus",
        component: "OnboardingStore",
        data: { status },
      });
    }
  },

  setCompleted: () => get().setStatus("completed"),

  fetchOrInitData: async () => {
    try {
      const data = await AsyncStorage.getItem(storageKey);
      const status = data === null ? null : JSON.parse(data);

      if (status === "completed" || status === "in-progress") {
        set({ status });
      } else {
        await get().setStatus("in-progress");
      }
    } catch (error) {
      logError(error, {
        operation: "fetchOrInitData",
        component: "OnboardingStore",
      });
      await get().setStatus("in-progress");
    }
  },
}));
