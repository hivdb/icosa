vi.mock('../../src/report/dr-interpretation', () => ({}));
vi.mock('../../src/report/dr-mutation-scores', () => ({}));
vi.mock('../../src/report/report-paginator', () => ({}));
vi.mock('../../src/report/mutation-stats', () => ({default: () => 'ms'}));
vi.mock('../../src/report/seq-summary', () => ({}));
vi.mock('../../src/report/seq-mutation-prevalence', () => ({}));
vi.mock('../../src/report/alg-comparison', () => ({}));
vi.mock('../../src/report/validation-report', () => ({}));
vi.mock('../../src/report/mutation-viewer', () => ({}));
vi.mock('../../src/report/report-header', () => ({}));
vi.mock('../../src/report/report-section', () => ({}));
vi.mock('../../src/report/mutation-list', () => ({}));
vi.mock('../../src/config-context', () => ({}));
vi.mock('../../src/report/references', () => ({default: {}, RefContextWrapper: {}}));
vi.mock('../../src/report/download-codfreqs', () => ({}));

import {MutationStats} from '../../src/report';

test('exports MutationStats component', () => {
  expect(MutationStats).toBeDefined();
});
