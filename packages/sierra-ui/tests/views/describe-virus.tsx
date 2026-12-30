import type {ReactElement} from 'react';
import {fireEvent, screen} from '@testing-library/react';
import {describe, expect, it} from 'vitest';

import {
  analyze, enterMutations, enterSequences, matchSavedReports, openPage,
  readData, reportText, uploadReads
} from '../../../../tests/site';

interface Virus {
  routes: ReactElement;
  /** Address of the pages */
  path: string;
  mutations?: string[];
  /** Files of e2e/data */
  sequences?: string;
  reads?: string;
}

/**
 * Tests the reports and the machine-readable data of a virus for every kind of
 * input. Review a changed snapshot like a changed report.
 */
export default function describeVirus({
  routes, path, mutations, sequences, reads
}: Virus) {
  const machineReadable = () => fireEvent.click(
    screen.getByText(/Machine-readable data/)
  );

  describe.runIf(mutations)('mutations', () => {
    it('report', async () => {
      const {container} = openPage(routes, `${path}by-patterns/`);
      await enterMutations(mutations!);
      await analyze();
      expect(await reportText(container)).toMatchSnapshot();
    });
  });

  describe.runIf(sequences)('sequences', () => {
    const fasta = () => readData(sequences!).toString();

    it('report', async () => {
      const {container} = openPage(routes, `${path}by-sequences/`);
      await enterSequences(fasta());
      await analyze();
      expect(await reportText(container)).toMatchSnapshot();
    });

    it('machine-readable data', async () => {
      openPage(routes, `${path}by-sequences/`);
      await enterSequences(fasta());
      machineReadable();
      await analyze();
      await matchSavedReports();
    });
  });

  describe.runIf(reads)('sequence reads', () => {
    it('report', async () => {
      const {container} = openPage(routes, `${path}by-reads/`);
      await uploadReads('sample.codfreq.txt', readData(reads!));
      await analyze();
      expect(await reportText(container)).toMatchSnapshot();
    });

    it('machine-readable data', async () => {
      openPage(routes, `${path}by-reads/`);
      await uploadReads('sample.codfreq.txt', readData(reads!));
      machineReadable();
      await analyze();
      await matchSavedReports();
    });
  });
}
