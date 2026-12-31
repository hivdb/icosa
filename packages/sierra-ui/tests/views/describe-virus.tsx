import type {ReactElement} from 'react';
import {fireEvent, screen, waitFor} from '@testing-library/react';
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

  /** A printable report shows all inputs at once, without the paginator. */
  async function checkPrintable(container: HTMLElement) {
    await waitFor(() => {
      const articles = [...container.querySelectorAll('article')];
      expect(articles).not.toEqual([]);
      expect(articles.map(({dataset}) => dataset.loaded))
        .toEqual(articles.map(() => 'true'));
    });
    expect(await reportText(container)).toMatch(
      /Report\nPrint\nGenerated at\n/
    );
  }

  it.each([
    [path, `${path}by-`],
    [path.replace(/\/$/, ''), `${path}by-`],
    [`${path}by-mutations/`, `${path}by-patterns/`]
  ])('%s redirects to a form', async (from, to) => {
    const {location} = openPage(routes, from);
    await screen.findByRole('button', {name: 'Analyze'});
    expect(location().pathname).toContain(to);
  });

  describe.runIf(mutations)('mutations', () => {
    it('report', async () => {
      const {container} = openPage(routes, `${path}by-patterns/`);
      await enterMutations(mutations!);
      await analyze();
      expect(await reportText(container)).toMatchSnapshot();
    });

    it('printable report', async () => {
      const {container} = openPage(
        routes,
        `${path}by-patterns/report/?output=printable&mutations=${mutations}`
      );
      await checkPrintable(container);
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

    it('printable report', async () => {
      const {container} = openPage(routes, `${path}by-sequences/`);
      await enterSequences(fasta());
      fireEvent.click(screen.getByText(/Printable HTML/));
      await analyze();
      await checkPrintable(container);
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

    it('printable report', async () => {
      const {container} = openPage(routes, `${path}by-reads/`);
      await uploadReads('sample.codfreq.txt', readData(reads!));
      fireEvent.click(screen.getByText(/Printable HTML/));
      await analyze();
      await checkPrintable(container);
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
