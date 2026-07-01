import { describe, it, expect } from 'vitest';
import { formatCurrency, formatDate, formatFileSize } from '../utils/helpers';

describe('Client Helper Utility Tests', () => {
  
  describe('formatCurrency', () => {
    it('should format numbers to USD format', () => {
      expect(formatCurrency(1500)).toBe('$1,500.00');
      expect(formatCurrency(0)).toBe('$0.00');
      expect(formatCurrency(123456.78)).toBe('$123,456.78');
    });
  });

  describe('formatDate', () => {
    it('should format ISO strings into readable local dates', () => {
      expect(formatDate('2026-06-29T00:00:00.000Z')).toBe('Jun 29, 2026');
      expect(formatDate(new Date('2026-12-25'))).toBe('Dec 25, 2026');
    });

    it('should return default hyphen if date is invalid or null', () => {
      expect(formatDate('')).toBe('-');
      expect(formatDate('invalid-date-string')).toBe('-');
    });
  });

  describe('formatFileSize', () => {
    it('should format raw bytes into human readable scales', () => {
      expect(formatFileSize(0)).toBe('0 Bytes');
      expect(formatFileSize(512)).toBe('512 Bytes');
      expect(formatFileSize(1024)).toBe('1 KB');
      expect(formatFileSize(1048576)).toBe('1 MB');
      expect(formatFileSize(2560000)).toBe('2.44 MB');
    });
  });

});
