/** What the user should know about an error. */
export interface Explanation {
  /** What happened. */
  title: string;
  /** What the user can do, the most useful first. */
  advice: string[];
  /** The problem is not in the files, so the task key helps to find it. */
  isOurs?: boolean;
}

/** Beginning of an advice to use other options. */
const OPTIONS_START = (
  'If the reads are expected to look like this, start a new task and '
);

/** The first pattern that is found in the message counts. */
const EXPLANATIONS: [RegExp, Explanation][] = [
  [/this is not a FASTQ file|not a valid gzip file|has no "\+"/, {
    title: 'We could not read one of your files as FASTQ.',
    advice: [
      'Check that you selected FASTQ files (.fastq or .fastq.gz).',
      'If a program or a spreadsheet has changed the file, use the original ' +
      'file from the sequencer.'
    ]
  }],
  [/^Damaged FASTQ file/, {
    title: 'One of your FASTQ files is incomplete or damaged.',
    advice: [
      'This often happens when a copy or a download was interrupted. Compare ' +
      'the size of your file with the original file.',
      'Copy or download the file again, then start a new task with it.'
    ]
  }],
  [/different numbers of reads/, {
    title: 'The two FASTQ files of a pair do not belong together.',
    advice: [
      'Check that the R1 and R2 files come from the same sample and the same ' +
      'run.',
      'If the files were filtered before, use the original files: both must ' +
      'have the same reads in the same order.',
      'If they are not a pair, separate them before you submit them.'
    ]
  }],
  [/no read pairs overlap/, {
    title: 'The reads of your paired files do not overlap.',
    advice: [
      'Start a new task and set "Unpaired reads" to "Include".',
      'Check that the R1 and R2 files come from the same sample.'
    ]
  }],
  [/no reads are left after filtering \([\d,]+ low quality/, {
    title: 'All reads were removed because of their low quality.',
    advice: [
      'Some files, for example from PacBio or Nanopore, have no quality ' +
      `scores or only low ones. ${OPTIONS_START}set "Quality filtering" ` +
      'to "No".',
      'Otherwise, check the quality of the sequencing run.'
    ]
  }],
  [/no reads are left after filtering \([\d,]+ too (short|long)/, {
    title: 'All reads were removed because of their length.',
    advice: [
      `${OPTIONS_START}change "Min read length" and "Max read length".`,
      'If your reads have become too short, check the "Adapter sequence", or ' +
      'set "Adapter trimming" to "No".'
    ]
  }],
  [/no reads are left after filtering/, {
    title: 'No reads were left after filtering.',
    advice: [
      'Check the quality of the sequencing run.',
      `${OPTIONS_START}change the filtering options.`
    ]
  }],
  [/the FASTQ file has no reads/, {
    title: 'Your FASTQ file is empty.',
    advice: [
      'Check the size of the file, then copy or download it again.'
    ]
  }],
  [/task is expired|taskKey not found/, {
    title: 'This task is no longer available.',
    advice: [
      'Results are only kept for a limited time. Start a new task to process ' +
      'your files again.'
    ]
  }],
  [/^(Network Error|Failed to fetch|Load failed|NetworkError|timeout of)/, {
    title: 'We lost the connection to the server.',
    advice: [
      'Check your internet connection.',
      'If your files were already uploaded, reload this page to see the ' +
      'progress. Otherwise, start a new task.'
    ]
  }]
];

const UNKNOWN: Explanation = {
  title: 'Something went wrong while we processed your files.',
  advice: [
    'Your files may be fine. Please start a new task and try again.',
    'If it fails again, please contact us and include the details below.'
  ],
  isOurs: true
};

/**
 * Explain an error in words that do not need knowledge of the pipeline.
 *
 * @param message - The message of the runner, the server or the browser.
 */
export default function explainError(message: string): Explanation {
  const found = EXPLANATIONS.find(([pattern]) => pattern.test(message));
  return found ? found[1] : UNKNOWN;
}

/**
 * Find the files or samples that an error is about.
 *
 * @param message - The message of the runner.
 */
export function findAffected(message: string): string[] {
  const files = message.match(/[\w.()-]+\.fastq(\.gz)?\b/gi);
  const samples = Array.from(
    message.matchAll(/([\w.()-]+): (?:no reads are left|the FASTQ file has)/g),
    ([, name]) => name
  );
  return Array.from(new Set(files ?? samples));
}

/** Get the text of something that was thrown. */
export function getMessage(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}
