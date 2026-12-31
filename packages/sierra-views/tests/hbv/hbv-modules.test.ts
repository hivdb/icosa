import hbvRoutes from '../../src/hbv';
import PrintHeader from '../../src/hbv/print-header';
import useExtendVariables from '../../src/hbv/use-extend-variables';
import hbvConfig from '@hivdb/sierra-ui/config';
import useApolloClient from '@hivdb/sierra-ui/use-apollo-client';
import {seqLevel, geneSeqLevel} from '../../src/hbv/common-query.graphql';

import {describe, it, expect} from 'vitest';

describe('HBV core modules', () => {
  it('export basic functions', () => {
    expect(typeof hbvRoutes).toBe('function');
    expect(typeof PrintHeader).toBe('function');
    expect(typeof useExtendVariables).toBe('function');
    expect(typeof useApolloClient).toBe('function');
    expect(hbvConfig).toBeTruthy();
    expect(seqLevel).toBeTypeOf('string');
    expect(geneSeqLevel).toBeTypeOf('string');
  });
});

