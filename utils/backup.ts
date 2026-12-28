import AsyncStorage from "@react-native-async-storage/async-storage";
import { logError, logWarning } from "./errorLogging";
import { HistoryRows } from "@/stores/water";
import dayjs from "@/plugins/dayjs";
import { DEFAULT_DATE_FORMAT } from "@/config/date";

export type BackupData = {
  waterData: HistoryRows;
  setupData: any;
  onboardingData: any;
  statisticsData?: any;
  exportDate: string;
  version: string;
};

const BACKUP_VERSION = "1.0.0";

// Possible date formats that might be in imported backup files
const POSSIBLE_DATE_FORMATS = [
  "YYYY-MM-DD",     // ISO format (most common in manual backups)
  DEFAULT_DATE_FORMAT, // DD/MM/YYYY (app's internal format)
  "MM/DD/YYYY",
  "DD/M/YYYY",
  "M/D/YYYY",
];

/**
 * Normalizes water data dates to the app's internal format (DD/MM/YYYY)
 * This ensures compatibility with manually created backup files that may use different date formats
 */
function normalizeWaterDataDates(waterData: HistoryRows): HistoryRows {
  if (!waterData || typeof waterData !== "object") {
    return waterData;
  }

  const normalized: HistoryRows = {};
  
  Object.entries(waterData).forEach(([date, data]) => {
    // Try to parse the date with various formats
    let parsedDate = null;
    
    for (const format of POSSIBLE_DATE_FORMATS) {
      const parsed = dayjs(date, format, true);
      if (parsed.isValid()) {
        parsedDate = parsed;
        break;
      }
    }
    
    if (parsedDate && parsedDate.isValid()) {
      // Convert to app's internal format
      const normalizedDate = parsedDate.format(DEFAULT_DATE_FORMAT);
      normalized[normalizedDate] = data;
    } else {
      // If we can't parse it, keep the original date
      // This prevents data loss for edge cases
      logWarning("Could not parse date during normalization, keeping original", {
        operation: "normalizeWaterDataDates",
        component: "BackupUtility",
        data: { date },
      });
      normalized[date] = data;
    }
  });
  
  return normalized;
}

/**
 * Creates a complete backup of all app data
 */
export async function createBackup(): Promise<BackupData | null> {
  try {
    const waterData = await AsyncStorage.getItem("waterData");
    const setupData = await AsyncStorage.getItem("setupData");
    const onboardingData = await AsyncStorage.getItem("onboardingData");

    const backup: BackupData = {
      waterData: waterData ? JSON.parse(waterData) : null,
      setupData: setupData ? JSON.parse(setupData) : null,
      onboardingData: onboardingData ? JSON.parse(onboardingData) : null,
      exportDate: new Date().toISOString(),
      version: BACKUP_VERSION,
    };

    return backup;
  } catch (error) {
    logError(error, {
      operation: "createBackup",
      component: "BackupUtility",
    });
    return null;
  }
}

/**
 * Restores app data from a backup
 */
export async function restoreBackup(backup: BackupData): Promise<boolean> {
  try {
    // Validate backup data
    if (!backup || !backup.version) {
      logWarning("Invalid backup data structure", {
        operation: "restoreBackup",
        component: "BackupUtility",
      });
      return false;
    }

    // Restore each data store
    if (backup.waterData) {
      // Normalize dates to app's internal format before saving
      const normalizedWaterData = normalizeWaterDataDates(backup.waterData);
      await AsyncStorage.setItem("waterData", JSON.stringify(normalizedWaterData));
    }
    if (backup.setupData) {
      await AsyncStorage.setItem("setupData", JSON.stringify(backup.setupData));
    }
    if (backup.onboardingData) {
      await AsyncStorage.setItem(
        "onboardingData",
        JSON.stringify(backup.onboardingData)
      );
    }

    return true;
  } catch (error) {
    logError(error, {
      operation: "restoreBackup",
      component: "BackupUtility",
    });
    return false;
  }
}

/**
 * Exports data to JSON format
 */
export async function exportToJSON(): Promise<string | null> {
  try {
    const backup = await createBackup();
    if (!backup) return null;

    return JSON.stringify(backup, null, 2);
  } catch (error) {
    logError(error, {
      operation: "exportToJSON",
      component: "BackupUtility",
    });
    return null;
  }
}

/**
 * Imports data from JSON format
 */
export async function importFromJSON(jsonContent: string): Promise<boolean> {
  try {
    const backup: BackupData = JSON.parse(jsonContent);
    return await restoreBackup(backup);
  } catch (error) {
    logError(error, {
      operation: "importFromJSON",
      component: "BackupUtility",
    });
    return false;
  }
}

/**
 * Deletes the daily backups that older versions kept on the device.
 * They could never be restored from the app and only took up storage.
 */
export async function removeLegacyAutoBackups(): Promise<void> {
  try {
    const allKeys = await AsyncStorage.getAllKeys();
    const backupKeys = allKeys.filter((key) => key.startsWith("autoBackup_"));
    if (backupKeys.length > 0) {
      await AsyncStorage.multiRemove(backupKeys);
    }
  } catch (error) {
    logError(error, {
      operation: "removeLegacyAutoBackups",
      component: "BackupUtility",
    });
  }
}
