import { create } from "zustand";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import * as DocumentPicker from "expo-document-picker";
import { exportToJSON, importFromJSON } from "@/utils/backup";
import { logError } from "@/utils/errorLogging";
import { useWaterStore } from "./water";
import { useSetupStore } from "./setup";

type BackupStore = {
  isLoading: boolean;
  exportDataAsJSON: () => Promise<boolean>;
  importDataFromJSON: () => Promise<boolean>;
};

export const useBackupStore = create<BackupStore>((set) => ({
  isLoading: false,

  exportDataAsJSON: async () => {
    set({ isLoading: true });
    try {
      const jsonContent = await exportToJSON();
      if (!jsonContent) {
        set({ isLoading: false });
        return false;
      }

      // Create a file and share it
      const fileName = `hydration_backup_${new Date().toISOString().split("T")[0]}.json`;
      const fileUri = `${FileSystem.documentDirectory}${fileName}`;

      await FileSystem.writeAsStringAsync(fileUri, jsonContent);

      // Share the file
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(fileUri, {
          mimeType: "application/json",
          dialogTitle: "Export Backup",
          UTI: "public.json",
        });
      }

      set({ isLoading: false });
      return true;
    } catch (error) {
      logError(error, {
        operation: "exportDataAsJSON",
        component: "BackupStore",
      });
      set({ isLoading: false });
      return false;
    }
  },

  importDataFromJSON: async () => {
    set({ isLoading: true });
    try {
      // Pick a document
      const result = await DocumentPicker.getDocumentAsync({
        type: "application/json",
        copyToCacheDirectory: true,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) {
        set({ isLoading: false });
        return false;
      }

      // Read the file
      const fileContent = await FileSystem.readAsStringAsync(result.assets[0].uri);

      // Import the data
      const success = await importFromJSON(fileContent);

      // If import was successful, reload stores to reflect the new data
      if (success) {
        await useWaterStore.getState().fetchOrInitData();
        await useSetupStore.getState().fetchOrInitData();
      }

      set({ isLoading: false });
      return success;
    } catch (error) {
      logError(error, {
        operation: "importDataFromJSON",
        component: "BackupStore",
      });
      set({ isLoading: false });
      return false;
    }
  },
}));
