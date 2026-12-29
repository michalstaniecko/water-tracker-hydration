import mobileAds, { AdsConsentStatus } from "react-native-google-mobile-ads";
import firebaseConfig from "@/firebase.json";
import { ConsentInitializationStatus } from "@/constants/consent";
import {
  loadAndShowConsentFormIfRequired,
  requestConsentInfo,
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
    jest.clearAllMocks();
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
});
