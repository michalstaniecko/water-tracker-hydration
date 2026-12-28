import * as Haptics from "expo-haptics";
import { Platform } from "react-native";
import {
  useHaptics,
  HapticType,
  IS_HAPTICS_SUPPORTED,
} from "../useHaptics";

// Mock expo-haptics
jest.mock("expo-haptics", () => ({
  impactAsync: jest.fn(),
  notificationAsync: jest.fn(),
  selectionAsync: jest.fn(),
  ImpactFeedbackStyle: {
    Light: "light",
    Medium: "medium",
    Heavy: "heavy",
  },
  NotificationFeedbackType: {
    Success: "success",
    Warning: "warning",
    Error: "error",
  },
}));

// Mock error logging
jest.mock("@/utils/errorLogging", () => ({
  logWarning: jest.fn(),
}));

describe("useHaptics hook", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    Platform.OS = "ios";
  });

  describe("returned methods", () => {
    it("should return all expected methods and properties", () => {
      const result = useHaptics();

      expect(result.triggerHaptic).toBeDefined();
      expect(typeof result.triggerHaptic).toBe("function");

      expect(result.impactLight).toBeDefined();
      expect(typeof result.impactLight).toBe("function");

      expect(result.impactMedium).toBeDefined();
      expect(typeof result.impactMedium).toBe("function");

      expect(result.impactHeavy).toBeDefined();
      expect(typeof result.impactHeavy).toBe("function");

      expect(result.notificationSuccess).toBeDefined();
      expect(typeof result.notificationSuccess).toBe("function");

      expect(result.notificationWarning).toBeDefined();
      expect(typeof result.notificationWarning).toBe("function");

      expect(result.notificationError).toBeDefined();
      expect(typeof result.notificationError).toBe("function");

      expect(result.selection).toBeDefined();
      expect(typeof result.selection).toBe("function");

      expect(result.isHapticsSupported).toBeDefined();
      expect(typeof result.isHapticsSupported).toBe("boolean");
    });

    it("should return isHapticsSupported correctly based on platform", () => {
      const result = useHaptics();
      // Platform is 'ios' in beforeEach, so should be supported
      expect(result.isHapticsSupported).toBe(IS_HAPTICS_SUPPORTED);
    });
  });

  describe("triggerHaptic method", () => {
    it("should trigger haptic when enabled", async () => {
      const { triggerHaptic } = useHaptics();

      await triggerHaptic("impactMedium");

      expect(Haptics.impactAsync).toHaveBeenCalledWith(
        Haptics.ImpactFeedbackStyle.Medium
      );
    });

    it("should handle all haptic types correctly", async () => {
      const { triggerHaptic } = useHaptics();

      const hapticTypes: HapticType[] = [
        "impactLight",
        "impactMedium",
        "impactHeavy",
        "notificationSuccess",
        "notificationWarning",
        "notificationError",
        "selection",
      ];

      for (const type of hapticTypes) {
        jest.clearAllMocks();
        await triggerHaptic(type);

        if (type.startsWith("impact")) {
          expect(Haptics.impactAsync).toHaveBeenCalled();
        } else if (type.startsWith("notification")) {
          expect(Haptics.notificationAsync).toHaveBeenCalled();
        } else if (type === "selection") {
          expect(Haptics.selectionAsync).toHaveBeenCalled();
        }
      }
    });
  });

  describe("convenience methods", () => {
    beforeEach(() => {
    });

    it("impactLight should trigger light impact haptic", async () => {
      const { impactLight } = useHaptics();
      await impactLight();
      expect(Haptics.impactAsync).toHaveBeenCalledWith(
        Haptics.ImpactFeedbackStyle.Light
      );
    });

    it("impactMedium should trigger medium impact haptic", async () => {
      const { impactMedium } = useHaptics();
      await impactMedium();
      expect(Haptics.impactAsync).toHaveBeenCalledWith(
        Haptics.ImpactFeedbackStyle.Medium
      );
    });

    it("impactHeavy should trigger heavy impact haptic", async () => {
      const { impactHeavy } = useHaptics();
      await impactHeavy();
      expect(Haptics.impactAsync).toHaveBeenCalledWith(
        Haptics.ImpactFeedbackStyle.Heavy
      );
    });

    it("notificationSuccess should trigger success notification haptic", async () => {
      const { notificationSuccess } = useHaptics();
      await notificationSuccess();
      expect(Haptics.notificationAsync).toHaveBeenCalledWith(
        Haptics.NotificationFeedbackType.Success
      );
    });

    it("notificationWarning should trigger warning notification haptic", async () => {
      const { notificationWarning } = useHaptics();
      await notificationWarning();
      expect(Haptics.notificationAsync).toHaveBeenCalledWith(
        Haptics.NotificationFeedbackType.Warning
      );
    });

    it("notificationError should trigger error notification haptic", async () => {
      const { notificationError } = useHaptics();
      await notificationError();
      expect(Haptics.notificationAsync).toHaveBeenCalledWith(
        Haptics.NotificationFeedbackType.Error
      );
    });

    it("selection should trigger selection haptic", async () => {
      const { selection } = useHaptics();
      await selection();
      expect(Haptics.selectionAsync).toHaveBeenCalled();
    });
  });

  describe("error handling in hook", () => {
    beforeEach(() => {
    });

    it("should silently fail when haptics throw an error", async () => {
      (Haptics.impactAsync as jest.Mock).mockRejectedValue(
        new Error("Haptics error")
      );

      const { impactMedium } = useHaptics();

      // Should not throw
      await expect(impactMedium()).resolves.not.toThrow();
    });

    it("should silently fail for notification haptics errors", async () => {
      (Haptics.notificationAsync as jest.Mock).mockRejectedValue(
        new Error("Notification haptics error")
      );

      const { notificationSuccess } = useHaptics();

      await expect(notificationSuccess()).resolves.not.toThrow();
    });

    it("should silently fail for selection haptics errors", async () => {
      (Haptics.selectionAsync as jest.Mock).mockRejectedValue(
        new Error("Selection haptics error")
      );

      const { selection } = useHaptics();

      await expect(selection()).resolves.not.toThrow();
    });
  });
});

describe("IS_HAPTICS_SUPPORTED constant", () => {
  it("should be exported and be a boolean", () => {
    expect(typeof IS_HAPTICS_SUPPORTED).toBe("boolean");
  });

  it("should be true for iOS platform", () => {
    // The constant is evaluated at module load time
    // In test environment, Platform.OS is 'ios' by default
    expect(IS_HAPTICS_SUPPORTED).toBe(true);
  });
});
