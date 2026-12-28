import { Alert } from "react-native";
import { useTranslation } from "react-i18next";
import LoadingOverlay from "@/components/ui/LoadingOverlay";
import { SettingsRow, SettingsSection } from "@/components/ui/SettingsList";
import { useBackupStore } from "@/stores/backup";

export default function DataSection() {
  const { t } = useTranslation(["setup", "errors"]);
  const { isLoading, exportDataAsJSON, importDataFromJSON } = useBackupStore();

  const handleExport = async () => {
    const success = await exportDataAsJSON();
    Alert.alert(t(success ? "errors:exportSuccess" : "errors:exportError"));
  };

  const handleImport = async () => {
    const success = await importDataFromJSON();
    Alert.alert(t(success ? "errors:importSuccess" : "errors:importError"));
  };

  return (
    <>
      <SettingsSection title={t("backup")} footer={t("backupDescription")}>
        <SettingsRow
          label={t("exportData")}
          icon="upload"
          onPress={handleExport}
          disabled={isLoading}
        />
        <SettingsRow
          label={t("importData")}
          icon="download"
          onPress={handleImport}
          disabled={isLoading}
        />
      </SettingsSection>
      <LoadingOverlay
        visible={isLoading}
        message={t("processingBackup")}
        testID="backup-loading-overlay"
      />
    </>
  );
}
