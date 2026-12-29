import { create } from "zustand";
import mobileAds, { AdsConsentStatus } from "react-native-google-mobile-ads";
import {
  isFirebaseAllowedByUserChoices,
  requestConsentInfo,
  loadAndShowConsentFormIfRequired,
  showPrivacyOptionsForm,
} from "@/services/consentService";
import { initializeFirebaseAnalytics } from "@/services/firebaseAnalytics";
import { initializeCrashlytics } from "@/services/crashlytics";
import { logError, logInfo } from "@/utils/errorLogging";
import {
  ConsentInitializationStatus,
  initialConsentState,
} from "@/constants/consent";

type ConsentState = {
  status: AdsConsentStatus | null;
  canRequestAds: boolean;
  isInitialized: boolean;
  initializationStatus: ConsentInitializationStatus;
  isMobileAdsInitialized: boolean;
  privacyOptionsRequired: boolean;
};

type ConsentActions = {
  initializeConsent: () => Promise<void>;
  showPrivacyOptions: () => Promise<void>;
  reset: () => void;
};

const setFirebaseEnabled = async (enabled: boolean) => {
  await initializeFirebaseAnalytics(enabled);
  await initializeCrashlytics(enabled);
};

export const useConsentStore = create<ConsentState & ConsentActions>(
  (set, get) => ({
    ...initialConsentState,

    initializeConsent: async () => {
      const currentStatus = get().initializationStatus;

      // Prevent re-initialization
      if (
        currentStatus === ConsentInitializationStatus.IN_PROGRESS ||
        currentStatus === ConsentInitializationStatus.COMPLETED
      ) {
        logInfo("Consent initialization already in progress or completed", {
          operation: "initializeConsent",
          component: "ConsentStore",
          data: { currentStatus },
        });
        return;
      }

      set({ initializationStatus: ConsentInitializationStatus.IN_PROGRESS });

      try {
        logInfo("Starting consent initialization", {
          operation: "initializeConsent",
          component: "ConsentStore",
        });

        // Firebase remembers its last state between launches, and versions up to
        // 1.8.0 enabled it even after a refusal. Apply a saved refusal first,
        // so it also holds when the steps below fail (e.g. offline).
        if (!(await isFirebaseAllowedByUserChoices())) {
          await setFirebaseEnabled(false);
        }

        // Step 1: Request consent info update
        const consentInfo = await requestConsentInfo();

        // When the user has to be asked (again), keep Firebase off until they
        // answer.
        if (consentInfo.status === AdsConsentStatus.REQUIRED) {
          await setFirebaseEnabled(false);
        }

        // Step 2: Show consent form if required (for EU users who haven't consented)
        const consentResult = await loadAndShowConsentFormIfRequired();

        set({
          status: consentResult.status,
          canRequestAds: consentResult.canRequestAds,
          privacyOptionsRequired: consentResult.privacyOptionsRequired,
          isInitialized: true,
        });

        logInfo("Consent status determined", {
          operation: "initializeConsent",
          component: "ConsentStore",
          data: {
            status: consentResult.status,
            canRequestAds: consentResult.canRequestAds,
            privacyOptionsRequired: consentResult.privacyOptionsRequired,
          },
        });

        // Step 3: Enable Firebase only if the user agreed to it
        await setFirebaseEnabled(
          consentResult.canRequestAds &&
            (await isFirebaseAllowedByUserChoices()),
        );

        // Step 4: Initialize Mobile Ads SDK if we can request ads
        if (consentResult.canRequestAds) {
          logInfo("Initializing Mobile Ads SDK", {
            operation: "initializeConsent",
            component: "ConsentStore",
          });

          await mobileAds().initialize();

          set({ isMobileAdsInitialized: true });

          logInfo("Mobile Ads SDK initialized successfully", {
            operation: "initializeConsent",
            component: "ConsentStore",
          });
        } else {
          logInfo("Skipping Mobile Ads initialization - cannot request ads", {
            operation: "initializeConsent",
            component: "ConsentStore",
          });
        }

        set({ initializationStatus: ConsentInitializationStatus.COMPLETED });

        logInfo("Consent initialization completed", {
          operation: "initializeConsent",
          component: "ConsentStore",
        });
      } catch (error) {
        logError(error, {
          operation: "initializeConsent",
          component: "ConsentStore",
        });

        set({
          initializationStatus: ConsentInitializationStatus.FAILED,
          isInitialized: true,
          canRequestAds: false,
        });
      }
    },

    showPrivacyOptions: async () => {
      try {
        logInfo("Showing privacy options", {
          operation: "showPrivacyOptions",
          component: "ConsentStore",
        });

        const result = await showPrivacyOptionsForm();

        set({
          status: result.status,
          canRequestAds: result.canRequestAds,
          privacyOptionsRequired: result.privacyOptionsRequired,
        });

        // Update Firebase services based on new consent
        await setFirebaseEnabled(
          result.canRequestAds && (await isFirebaseAllowedByUserChoices()),
        );

        // If user changed consent to allow ads and SDK not initialized
        if (result.canRequestAds && !get().isMobileAdsInitialized) {
          logInfo("Initializing Mobile Ads SDK after consent change", {
            operation: "showPrivacyOptions",
            component: "ConsentStore",
          });

          await mobileAds().initialize();
          set({ isMobileAdsInitialized: true });
        }

        logInfo("Privacy options completed", {
          operation: "showPrivacyOptions",
          component: "ConsentStore",
          data: {
            status: result.status,
            canRequestAds: result.canRequestAds,
          },
        });
      } catch (error) {
        logError(error, {
          operation: "showPrivacyOptions",
          component: "ConsentStore",
        });
      }
    },

    reset: () => {
      set(initialConsentState);
    },
  }),
);
