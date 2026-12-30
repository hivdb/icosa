import React from 'react';
import {render, screen} from '@testing-library/react';
import {describe, it, expect} from 'vitest';
import '@testing-library/jest-dom/vitest';

import TaskError from '../../src/ngs2codfreq/task-error';

const FILTERED = 'a: no reads are left after filtering';

describe('TaskError', () => {
  it.each([
    [
      'Damaged FASTQ file. a.fastq: read 3,000 contains empty (NUL) bytes, ' +
      'the file is probably incomplete, copy or upload it again.',
      /incomplete or damaged/, /Copy or download the file again/
    ],
    [
      'Damaged FASTQ file. a.fastq: read 1 does not start with "@", this is ' +
      'not a FASTQ file or a line is missing.',
      /could not read one of your files/, /selected FASTQ files/
    ],
    [
      'The paired FASTQ files have different numbers of reads: a_1.fastq has ' +
      '100, a_2.fastq has 90.',
      /do not belong together/, /same sample/
    ],
    [
      'a: no reads are left because no read pairs overlap, include the ' +
      'unmerged reads.',
      /do not overlap/, /"Unpaired reads" to "Include"/
    ],
    [`${FILTERED} (10,000 low quality, 2 too short).`, /low quality/, /"Quality filtering" to "No"/],
    [`${FILTERED} (200 too short); check it.`, /their length/, /"Min read length"/],
    [`${FILTERED} (200 too many N).`, /No reads were left/, /filtering options/],
    ['a: the FASTQ file has no reads.', /is empty/, /size of the file/],
    ['Server rejected our request: this task is expired', /no longer available/, /new task/],
    ['Network Error', /lost the connection/, /reload this page/]
  ])('explains "%s"', (message, title, advice) => {
    const {container} = render(<TaskError message={message} taskKey="key" />);
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent(title);
    expect(alert).toHaveTextContent(advice);
    // the original message is there, but closed
    const details = container.querySelector('details')!;
    expect(details).toHaveTextContent(message);
    expect(details.open).toBe(false);
  });

  it.each([
    ['Damaged FASTQ file. a_R1.fastq.gz: read 3 is bad; a_R2.FASTQ: bad.', 'a_R1.fastq.gz, a_R2.FASTQ'],
    ['The paired FASTQ files have different numbers of reads: a_1.fastq has 9, a_2.fastq has 8.', 'a_1.fastq, a_2.fastq'],
    ['a.1: no reads are left after filtering (9 low quality). b: the FASTQ file has no reads.', 'a.1, b']
  ])('names the files of "%s"', (message, names) => {
    render(<TaskError message={message} />);
    expect(screen.getByText(`Affected: ${names}`)).toBeInTheDocument();
  });

  it.each([
    'The CodFreq runner stopped unexpectedly (unknown reason).',
    'fastp failed: error: it crashed (SIGSEGV)'
  ])('shows the details to report "%s"', message => {
    const {container} = render(<TaskError message={message} taskKey="key-1" />);
    expect(screen.getByRole('alert')).toHaveTextContent(/Something went wrong/);
    const details = container.querySelector('details')!;
    expect(details.open).toBe(true);
    expect(screen.queryByText(/^Affected/)).not.toBeInTheDocument();
    expect(details).toHaveTextContent(message);
    expect(details).toHaveTextContent('Task: key-1');
  });
});
