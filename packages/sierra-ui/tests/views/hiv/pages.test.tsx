import {fireEvent, screen} from '@testing-library/react';
import {it, vi} from 'vitest';

import hivRoutes from '../../../src/views/hiv';
import {
  analyze, enterSequences, matchSavedReports, openPage, readData
} from '../../../../../tests/site';
import describeVirus from '../describe-virus';

describeVirus({
  routes: hivRoutes(),
  path: '/hiv/',
  mutations: ['PR:L90M', 'RT:M184V', 'RT:K65R', 'IN:N155H'],
  sequences: 'sequences.fasta',
  reads: 'DRR030302.codfreq.txt'
});

it('XML report', async () => {
  vi.useFakeTimers({toFake: ['Date'], now: Date.UTC(2026, 0, 2)});
  openPage(hivRoutes(), '/hiv/by-sequences/?legacyXML');
  await enterSequences(
    `>${readData('sequences.fasta').toString().split('>')[2]}`
  );
  fireEvent.click(screen.getByText(/Machine-readable data/));
  for (const option of screen.getAllByRole('checkbox')) {
    const {checked, id} = option as HTMLInputElement;
    const label = document.querySelector(`label[for="${id}"]`)!.textContent;
    if (checked && !label!.includes('XML') && id.includes('output')) {
      fireEvent.click(option);
    }
  }
  await analyze();
  await matchSavedReports();
  vi.useRealTimers();
});
