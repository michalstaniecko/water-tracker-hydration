import { roundToTen } from '../numbers';

describe('Numbers Utils', () => {
  describe('roundToTen', () => {
    it('should round numbers to nearest ten', () => {
      expect(roundToTen(0)).toBe(0);
      expect(roundToTen(5)).toBe(10);
      expect(roundToTen(14)).toBe(10);
      expect(roundToTen(15)).toBe(20);
      expect(roundToTen(25)).toBe(30);
      expect(roundToTen(44)).toBe(40);
      expect(roundToTen(45)).toBe(50);
      expect(roundToTen(95)).toBe(100);
    });

    it('should handle negative numbers', () => {
      expect(roundToTen(-5)).toBe(-0); // -5 / 10 = -0.5, rounds to -0
      expect(roundToTen(-14)).toBe(-10);
      expect(roundToTen(-15)).toBe(-10); // -15 / 10 = -1.5, rounds to -1, * 10 = -10
      expect(roundToTen(-16)).toBe(-20);
      expect(roundToTen(-6)).toBe(-10);
    });

    it('should handle already rounded numbers', () => {
      expect(roundToTen(10)).toBe(10);
      expect(roundToTen(20)).toBe(20);
      expect(roundToTen(100)).toBe(100);
    });
  });
});
