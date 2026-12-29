import {
  AdsConsent,
  AdsConsentStatus,
  AdsConsentInfo,
  AdsConsentPrivacyOptionsRequirementStatus,
} from "react-native-google-mobile-ads";
import { logError, logInfo } from "@/utils/errorLogging";

export type ConsentInfoResult = {
  status: AdsConsentStatus;
  canRequestAds: boolean;
  isConsentFormAvailable: boolean;
  privacyOptionsRequired: boolean;
};

/**
 * Request consent info update from UMP SDK
 * This checks if consent is required and what the current status is
 */
export async function requestConsentInfo(): Promise<ConsentInfoResult> {
  try {
    logInfo("Requesting consent info update", {
      operation: "requestConsentInfo",
      component: "ConsentService",
    });

    const consentInfo: AdsConsentInfo = await AdsConsent.requestInfoUpdate();

    logInfo("Consent info received", {
      operation: "requestConsentInfo",
      component: "ConsentService",
      data: {
        status: consentInfo.status,
        canRequestAds: consentInfo.canRequestAds,
        isConsentFormAvailable: consentInfo.isConsentFormAvailable,
      },
    });

    return {
      status: consentInfo.status,
      canRequestAds: consentInfo.canRequestAds,
      isConsentFormAvailable: consentInfo.isConsentFormAvailable,
      privacyOptionsRequired:
        consentInfo.privacyOptionsRequirementStatus ===
        AdsConsentPrivacyOptionsRequirementStatus.REQUIRED,
    };
  } catch (error) {
    logError(error, {
      operation: "requestConsentInfo",
      component: "ConsentService",
    });
    throw error;
  }
}

/**
 * Show consent form if required
 * Returns the consent info after form is dismissed
 */
export async function loadAndShowConsentFormIfRequired(): Promise<ConsentInfoResult> {
  try {
    logInfo("Showing consent form if required", {
      operation: "loadAndShowConsentFormIfRequired",
      component: "ConsentService",
    });

    const consentInfo: AdsConsentInfo =
      await AdsConsent.loadAndShowConsentFormIfRequired();

    logInfo("Consent form completed", {
      operation: "loadAndShowConsentFormIfRequired",
      component: "ConsentService",
      data: {
        status: consentInfo.status,
        canRequestAds: consentInfo.canRequestAds,
      },
    });

    return {
      status: consentInfo.status,
      canRequestAds: consentInfo.canRequestAds,
      isConsentFormAvailable: consentInfo.isConsentFormAvailable,
      privacyOptionsRequired:
        consentInfo.privacyOptionsRequirementStatus ===
        AdsConsentPrivacyOptionsRequirementStatus.REQUIRED,
    };
  } catch (error) {
    logError(error, {
      operation: "loadAndShowConsentFormIfRequired",
      component: "ConsentService",
    });
    throw error;
  }
}

/**
 * Show privacy options form to let user change consent
 * Only available if privacyOptionsRequired is true
 */
export async function showPrivacyOptionsForm(): Promise<ConsentInfoResult> {
  try {
    logInfo("Showing privacy options form", {
      operation: "showPrivacyOptionsForm",
      component: "ConsentService",
    });

    const consentInfo: AdsConsentInfo =
      await AdsConsent.showPrivacyOptionsForm();

    logInfo("Privacy options form completed", {
      operation: "showPrivacyOptionsForm",
      component: "ConsentService",
      data: {
        status: consentInfo.status,
        canRequestAds: consentInfo.canRequestAds,
      },
    });

    return {
      status: consentInfo.status,
      canRequestAds: consentInfo.canRequestAds,
      isConsentFormAvailable: consentInfo.isConsentFormAvailable,
      privacyOptionsRequired:
        consentInfo.privacyOptionsRequirementStatus ===
        AdsConsentPrivacyOptionsRequirementStatus.REQUIRED,
    };
  } catch (error) {
    logError(error, {
      operation: "showPrivacyOptionsForm",
      component: "ConsentService",
    });
    throw error;
  }
}

// TCF purposes (1-based) the user must accept before Firebase may run:
// 1 - store and/or access information on a device
// 10 - develop and improve services
const FIREBASE_TCF_PURPOSES = [1, 10];

/**
 * Whether the choices saved by the consent form allow Firebase Analytics and
 * Crashlytics. `canRequestAds` can't answer this: it is also true after the
 * user refuses. Where GDPR doesn't apply, no consent is needed.
 */
export async function isFirebaseAllowedByUserChoices(): Promise<boolean> {
  try {
    if (!(await AdsConsent.getGdprApplies())) {
      return true;
    }

    // One "0"/"1" character per purpose; iOS returns null when nothing is saved
    const purposeConsents = (await AdsConsent.getPurposeConsents()) ?? "";
    return FIREBASE_TCF_PURPOSES.every(
      (purpose) => purposeConsents[purpose - 1] === "1",
    );
  } catch (error) {
    logError(error, {
      operation: "isFirebaseAllowedByUserChoices",
      component: "ConsentService",
    });
    return false;
  }
}

/**
 * Reset consent info (for testing purposes)
 */
export function resetConsent(): void {
  try {
    logInfo("Resetting consent info", {
      operation: "resetConsent",
      component: "ConsentService",
    });

    AdsConsent.reset();

    logInfo("Consent info reset successfully", {
      operation: "resetConsent",
      component: "ConsentService",
    });
  } catch (error) {
    logError(error, {
      operation: "resetConsent",
      component: "ConsentService",
    });
    throw error;
  }
}
