import { useSetupStore } from "@/stores/setup";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { DEFAULT_DAILY_GOAL, DEFAULT_GLASS_CAPACITY } from "@/constants/app";

// Mock AsyncStorage
jest.mock("@react-native-async-storage/async-storage", () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
}));

describe("SetupStore - Input Field Behavior", () => {
  beforeEach(async () => {
    // Clear all mocks before each test
    jest.clearAllMocks();
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
    (AsyncStorage.setItem as jest.Mock).mockResolvedValue(undefined);

    // Reset store state
    await useSetupStore.getState().reset();
    
    // Clear mocks again after reset (since reset calls setItem)
    jest.clearAllMocks();
  });

  describe("setMinimumWater", () => {
    it("should sanitize and persist value", async () => {
      await useSetupStore.getState().setMinimumWater("1500");
      expect(useSetupStore.getState().minimumWater).toBe("1500");
      expect(AsyncStorage.setItem).toHaveBeenCalled();
    });

    it("should sanitize empty string to default", async () => {
      await useSetupStore.getState().setMinimumWater("");
      expect(useSetupStore.getState().minimumWater).toBe(String(DEFAULT_DAILY_GOAL));
      expect(AsyncStorage.setItem).toHaveBeenCalled();
    });

    it("should sanitize invalid values to default", async () => {
      await useSetupStore.getState().setMinimumWater("0");
      expect(useSetupStore.getState().minimumWater).toBe(String(DEFAULT_DAILY_GOAL));
      expect(AsyncStorage.setItem).toHaveBeenCalled();
    });
  });

  describe("setGlassCapacity", () => {
    it("should sanitize and persist value", async () => {
      await useSetupStore.getState().setGlassCapacity("300");
      expect(useSetupStore.getState().glassCapacity).toBe("300");
      expect(AsyncStorage.setItem).toHaveBeenCalled();
    });

    it("should sanitize empty string to default", async () => {
      await useSetupStore.getState().setGlassCapacity("");
      expect(useSetupStore.getState().glassCapacity).toBe(String(DEFAULT_GLASS_CAPACITY));
      expect(AsyncStorage.setItem).toHaveBeenCalled();
    });
  });

  describe("fetchOrInitData - sanitization on load", () => {
    it("should sanitize invalid minimumWater from storage", async () => {
      const invalidData = {
        glassCapacity: String(DEFAULT_GLASS_CAPACITY),
        minimumWater: "", // Invalid empty string
        day: {
          startHour: "08:00",
          endHour: "23:00",
        },
        dateFormat: "DD/MM/YYYY",
        languageCode: "en",
      };

      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(
        JSON.stringify(invalidData)
      );

      await useSetupStore.getState().fetchOrInitData();

      // Should use default value for invalid data
      expect(useSetupStore.getState().minimumWater).toBe(String(DEFAULT_DAILY_GOAL));
    });

    it("should sanitize invalid glassCapacity from storage", async () => {
      const invalidData = {
        glassCapacity: "", // Invalid empty string
        minimumWater: String(DEFAULT_DAILY_GOAL),
        day: {
          startHour: "08:00",
          endHour: "23:00",
        },
        dateFormat: "DD/MM/YYYY",
        languageCode: "en",
      };

      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(
        JSON.stringify(invalidData)
      );

      await useSetupStore.getState().fetchOrInitData();

      // Should use default value for invalid data
      expect(useSetupStore.getState().glassCapacity).toBe(String(DEFAULT_GLASS_CAPACITY));
    });

    it("should keep valid values from storage", async () => {
      const validData = {
        glassCapacity: "300",
        minimumWater: "1500",
        day: {
          startHour: "08:00",
          endHour: "23:00",
        },
        dateFormat: "DD/MM/YYYY",
        languageCode: "en",
      };

      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(
        JSON.stringify(validData)
      );

      await useSetupStore.getState().fetchOrInitData();

      expect(useSetupStore.getState().glassCapacity).toBe("300");
      expect(useSetupStore.getState().minimumWater).toBe("1500");
    });
  });

  describe("Glass Quick Action", () => {
    const glassAmount = () =>
      useSetupStore.getState().quickActions.find((a) => a.id === "glass")
        ?.amount;

    const load = async (glassCapacity: string, actionAmount: number) => {
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(
        JSON.stringify({
          glassCapacity,
          quickActions: [
            {
              id: "glass",
              amount: actionAmount,
              labelKey: "quickActionGlass",
              enabled: true,
            },
          ],
        }),
      );
      await useSetupStore.getState().fetchOrInitData();
    };

    it("follows the Glass size", async () => {
      await useSetupStore.getState().setGlassCapacity("300");
      expect(glassAmount()).toBe(300);
    });

    it("changes the Glass size when edited", async () => {
      await useSetupStore.getState().updateQuickAction("glass", { amount: 400 });
      expect(useSetupStore.getState().glassCapacity).toBe("400");
      expect(glassAmount()).toBe(400);
    });

    it("does not change the Glass size when another action is edited", async () => {
      await useSetupStore.getState().updateQuickAction("can", { amount: 400 });
      expect(useSetupStore.getState().glassCapacity).toBe(
        String(DEFAULT_GLASS_CAPACITY),
      );
    });

    it.each([
      ["only the Glass size was changed", "300", 250, 300],
      ["only the Quick Action was changed", "250", 400, 400],
      ["both were changed", "300", 400, 400],
    ])("reconciles data where %s", async (_, capacity, amount, expected) => {
      await load(capacity, amount);
      expect(useSetupStore.getState().glassCapacity).toBe(String(expected));
      expect(glassAmount()).toBe(expected);
    });
  });
});
