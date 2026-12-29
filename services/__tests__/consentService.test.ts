import { AdsConsent } from "react-native-google-mobile-ads";
import { isFirebaseAllowedByUserChoices } from "../consentService";

jest.mock("react-native-google-mobile-ads", () => ({
  AdsConsent: { getGdprApplies: jest.fn(), getPurposeConsents: jest.fn() },
  AdsConsentPrivacyOptionsRequirementStatus: { REQUIRED: "REQUIRED" },
}));
jest.mock("@/utils/errorLogging");

const gdprApplies = jest.mocked(AdsConsent.getGdprApplies);
const purposeConsents = jest.mocked(AdsConsent.getPurposeConsents);

describe("isFirebaseAllowedByUserChoices", () => {
  it("allows Firebase where GDPR does not apply", async () => {
    gdprApplies.mockResolvedValue(false);
    await expect(isFirebaseAllowedByUserChoices()).resolves.toBe(true);
  });

  it.each([
    ["all purposes accepted", "11111111111", true],
    ["only purposes 1 and 10 accepted", "10000000010", true],
    ["everything refused", "00000000000", false],
    ["everything refused, empty string", "", false],
    ["device storage (1) refused", "01111111111", false],
    ["service improvement (10) refused", "11111111101", false],
    ["nothing saved on iOS", null as unknown as string, false],
  ])("under GDPR: %s", async (_name, saved, allowed) => {
    gdprApplies.mockResolvedValue(true);
    purposeConsents.mockResolvedValue(saved);
    await expect(isFirebaseAllowedByUserChoices()).resolves.toBe(allowed);
  });

  it("does not allow Firebase when the choices can't be read", async () => {
    gdprApplies.mockRejectedValue(new Error("native"));
    await expect(isFirebaseAllowedByUserChoices()).resolves.toBe(false);
  });
});
