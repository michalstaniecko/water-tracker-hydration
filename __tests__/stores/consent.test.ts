import mobileAds, { AdsConsentStatus } from "react-native-google-mobile-ads";
import firebaseConfig from "@/firebase.json";
import { ConsentInitializationStatus } from "@/constants/consent";
import {
  isFirebaseAllowedByUserChoices,
  loadAndShowConsentFormIfRequired,
  requestConsentInfo,
  showPrivacyOptionsForm,
} from "@/services/consentService";
import { initializeCrashlytics } from "@/services/crashlytics";
import { initializeFirebaseAnalytics } from "@/services/firebaseAnalytics";
import { useConsentStore } from "@/stores/consent";

jest.mock("react-native-google-mobile-ads", () => ({
  __esModule: true,
  default: jest.fn(() => ({ initialize: jest.fn() })),
  AdsConsentStatus: {
    UNKNOWN: "UNKNOWN",
    REQUIRED: "REQUIRED",
    NOT_REQUIRED: "NOT_REQUIRED",
    OBTAINED: "OBTAINED",
  },
}));
jest.mock("@/services/consentService");
jest.mock("@/services/firebaseAnalytics");
jest.mock("@/services/crashlytics");
jest.mock("@/utils/errorLogging");

const request = jest.mocked(requestConsentInfo);
const showForm = jest.mocked(loadAndShowConsentFormIfRequired);
const showOptions = jest.mocked(showPrivacyOptionsForm);
const isAllowed = jest.mocked(isFirebaseAllowedByUserChoices);
const firebaseServices = [
  jest.mocked(initializeFirebaseAnalytics),
  jest.mocked(initializeCrashlytics),
];

const consentInfo = (status: AdsConsentStatus, canRequestAds: boolean) => ({
  status,
  canRequestAds,
  isConsentFormAvailable: true,
  privacyOptionsRequired: true,
});

describe("Firebase and the consent step", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    jest.mocked(mobileAds).mockReturnValue({ initialize: jest.fn() } as never);
    isAllowed.mockResolvedValue(true);
    useConsentStore.getState().reset();
  });

  it("does not let the native SDKs collect data on their own", () => {
    expect(firebaseConfig["react-native"]).toMatchObject({
      analytics_auto_collection_enabled: false,
      crashlytics_auto_collection_enabled: false,
    });
  });

  it("keeps Firebase off while the form is open and enables it after the answer", async () => {
    let answer!: () => void;
    request.mockResolvedValue(consentInfo(AdsConsentStatus.REQUIRED, false));
    showForm.mockReturnValue(
      new Promise((resolve) => {
        answer = () => resolve(consentInfo(AdsConsentStatus.OBTAINED, true));
      }),
    );

    const done = useConsentStore.getState().initializeConsent();
    await new Promise((resolve) => setImmediate(resolve));

    expect(showForm).toHaveBeenCalled();
    firebaseServices.forEach((init) => {
      expect(init.mock.calls).toEqual([[false]]);
    });

    answer();
    await done;

    firebaseServices.forEach((init) => {
      expect(init.mock.calls).toEqual([[false], [true]]);
    });
    expect(mobileAds).toHaveBeenCalled();
  });

  it("does not switch Firebase off when no answer is needed", async () => {
    const info = consentInfo(AdsConsentStatus.NOT_REQUIRED, true);
    request.mockResolvedValue(info);
    showForm.mockResolvedValue(info);

    await useConsentStore.getState().initializeConsent();

    firebaseServices.forEach((init) => {
      expect(init.mock.calls).toEqual([[true]]);
    });
  });

  it("does not enable Firebase when the consent step fails", async () => {
    request.mockRejectedValue(new Error("offline"));

    await useConsentStore.getState().initializeConsent();

    firebaseServices.forEach((init) => {
      expect(init).not.toHaveBeenCalledWith(true);
    });
    expect(useConsentStore.getState().initializationStatus).toBe(
      ConsentInitializationStatus.FAILED,
    );
  });

  it("keeps Firebase off after a refusal, while ads still start", async () => {
    request.mockResolvedValue(consentInfo(AdsConsentStatus.REQUIRED, false));
    showForm.mockResolvedValue(consentInfo(AdsConsentStatus.OBTAINED, true));
    isAllowed.mockResolvedValue(false);

    await useConsentStore.getState().initializeConsent();

    firebaseServices.forEach((init) => {
      expect(init).toHaveBeenLastCalledWith(false);
      expect(init).not.toHaveBeenCalledWith(true);
    });
    expect(useConsentStore.getState().isMobileAdsInitialized).toBe(true);
  });

  it("applies a saved refusal even when the consent step fails", async () => {
    request.mockRejectedValue(new Error("offline"));
    isAllowed.mockResolvedValue(false);

    await useConsentStore.getState().initializeConsent();

    firebaseServices.forEach((init) => {
      expect(init.mock.calls).toEqual([[false]]);
    });
  });

  it.each([true, false])(
    "follows a change made in privacy options (allowed: %s)",
    async (allowed) => {
      showOptions.mockResolvedValue(
        consentInfo(AdsConsentStatus.OBTAINED, true),
      );
      isAllowed.mockResolvedValue(allowed);

      await useConsentStore.getState().showPrivacyOptions();

      firebaseServices.forEach((init) => {
        expect(init.mock.calls).toEqual([[allowed]]);
      });
    },
  );
});
