import ebvRoutes from '../../src/ebv';
import PrintHeader from '../../src/ebv/print-header';
import useExtendVariables from '../../src/ebv/use-extend-variables';
import ebvConfig from '@hivdb/sierra-ui/config';
import {describe, it, expect} from 'vitest';

describe('EBV modules', () => {
  it('exports expected functions', () => {
    expect(typeof ebvRoutes).toBe('function');
    expect(typeof PrintHeader).toBe('function');
    expect(typeof useExtendVariables).toBe('function');
    expect(ebvConfig).toBeTruthy();
  });
});
