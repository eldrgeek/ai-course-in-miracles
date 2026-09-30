import { describe, expect, it } from 'vitest';
import { safeNextPath } from '../../src/lib/safeNextPath.ts';

describe('safeNextPath', () => {
  it('allows relative paths', () => {
    expect(safeNextPath('/lesson/7')).toBe('/lesson/7');
    expect(safeNextPath('/practice')).toBe('/practice');
  });

  it('rejects absolute and protocol-relative URLs', () => {
    expect(safeNextPath('https://evil.example')).toBe('/');
    expect(safeNextPath('//evil.example')).toBe('/');
  });
});
