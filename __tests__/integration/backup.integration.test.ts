import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createBackup,
  restoreBackup,
  exportToJSON,
  importFromJSON,
  removeLegacyAutoBackups,
  BackupData,
} from '@/utils/backup';
import { useWaterStore } from '@/stores/water';

describe('Backup Integration Tests', () => {
  beforeEach(async () => {
    // Clear AsyncStorage before each test
    await AsyncStorage.clear();
  });

  afterEach(async () => {
    // Clean up after each test
    await AsyncStorage.clear();
  });

  describe('Full backup and restore flow', () => {
    it('should create and restore a complete backup', async () => {
      // Setup initial data using YYYY-MM-DD format (simulating manual backup)
      const waterData = {
        '2024-01-01': { water: '2000' },
        '2024-01-02': { water: '2500' },
      };
      const setupData = { dailyGoal: '2000', unit: 'ml' };
      const onboardingData = { completed: true };

      await AsyncStorage.setItem('waterData', JSON.stringify(waterData));
      await AsyncStorage.setItem('setupData', JSON.stringify(setupData));
      await AsyncStorage.setItem('onboardingData', JSON.stringify(onboardingData));

      // Create backup
      const backup = await createBackup();
      expect(backup).not.toBeNull();
      expect(backup?.waterData).toEqual(waterData);
      expect(backup?.setupData).toEqual(setupData);
      expect(backup?.onboardingData).toEqual(onboardingData);

      // Clear storage
      await AsyncStorage.clear();

      // Restore backup
      const restored = await restoreBackup(backup!);
      expect(restored).toBe(true);

      // Verify restored data - dates should be normalized to DD/MM/YYYY
      const restoredWaterData = JSON.parse(await AsyncStorage.getItem('waterData') || '{}');
      const restoredSetupData = JSON.parse(await AsyncStorage.getItem('setupData') || '{}');
      
      expect(restoredWaterData).toEqual({
        '01/01/2024': { water: '2000' },
        '02/01/2024': { water: '2500' },
      });
      expect(restoredSetupData).toEqual(setupData);
    });

    it('should handle JSON export and import', async () => {
      // Setup initial data using YYYY-MM-DD format (simulating manual backup)
      const waterData = {
        '2024-01-01': { water: '2000' },
        '2024-01-02': { water: '2500' },
      };
      await AsyncStorage.setItem('waterData', JSON.stringify(waterData));

      // Export to JSON
      const jsonExport = await exportToJSON();
      expect(jsonExport).not.toBeNull();
      
      const parsedExport = JSON.parse(jsonExport!);
      expect(parsedExport.waterData).toEqual(waterData);
      expect(parsedExport.version).toBe('1.0.0');

      // Clear storage
      await AsyncStorage.clear();

      // Import from JSON
      const imported = await importFromJSON(jsonExport!);
      expect(imported).toBe(true);

      // Verify imported data - dates should be normalized to DD/MM/YYYY
      const restoredWaterData = JSON.parse(await AsyncStorage.getItem('waterData') || '{}');
      expect(restoredWaterData).toEqual({
        '01/01/2024': { water: '2000' },
        '02/01/2024': { water: '2500' },
      });
    });

    it('should reload stores after importing backup', async () => {
      // Clear stores first
      await AsyncStorage.clear();

      // Initialize water store with no data
      await useWaterStore.getState().fetchOrInitData();
      expect(useWaterStore.getState().hasHistory()).toBe(true); // Will have today with 0

      // Create a backup with water history using YYYY-MM-DD format (simulating manual backup)
      const waterData = {
        '2024-01-01': { water: '2000' },
        '2024-01-02': { water: '2500' },
        '2024-01-03': { water: '1800' },
      };
      const setupData = { minimumWater: '2000' };

      const backup: BackupData = {
        waterData,
        setupData,
        onboardingData: null,
        exportDate: new Date().toISOString(),
        version: '1.0.0',
      };

      // Restore the backup and verify stores are reloaded
      const restored = await restoreBackup(backup);
      expect(restored).toBe(true);

      // Manually reload stores (simulating what the backup store does)
      await useWaterStore.getState().fetchOrInitData();

      // Verify water data was loaded - dates should be normalized to DD/MM/YYYY
      const history = useWaterStore.getState().history;
      expect(history).not.toBeNull();
      expect(history?.['01/01/2024']?.water).toBe('2000');
      expect(history?.['02/01/2024']?.water).toBe('2500');
    });
  });

  describe('Error handling', () => {
    it('should handle invalid backup data gracefully', async () => {
      const invalidBackup = { invalid: 'data' } as unknown as BackupData;
      const result = await restoreBackup(invalidBackup);
      expect(result).toBe(false);
    });

    it('should handle invalid JSON import', async () => {
      const result = await importFromJSON('invalid json');
      expect(result).toBe(false);
    });

  });

  describe('Backups from older versions', () => {
    it('should restore the rest of a backup that contains achievements', async () => {
      const oldBackup = {
        waterData: { '01/01/2024': { water: '2000' } },
        setupData: { minimumWater: '2500' },
        gamificationData: { achievements: [{ id: 'first_glass' }] },
        onboardingData: 'completed',
        exportDate: '2024-01-01T00:00:00.000Z',
        version: '1.0.0',
      };

      expect(await importFromJSON(JSON.stringify(oldBackup))).toBe(true);
      expect(JSON.parse((await AsyncStorage.getItem('waterData'))!)).toEqual(oldBackup.waterData);
      expect(await AsyncStorage.getItem('gamificationData')).toBeNull();
    });

    it('should delete hidden daily backups and nothing else', async () => {
      await AsyncStorage.setItem('autoBackup_2026-01-01', '{}');
      await AsyncStorage.setItem('waterData', '{}');

      await removeLegacyAutoBackups();

      expect(await AsyncStorage.getAllKeys()).toEqual(['waterData']);
    });
  });
});
