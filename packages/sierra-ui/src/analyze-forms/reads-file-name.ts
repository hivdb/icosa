const SUFFIX_PATTERN =
  /(\.codfreq|\.codfish|\.aavf)?(\.(?:txt|csv|tsv))?(\.gz)?$/i;

/**
 * Get the name of a sample from the name of its file.
 *
 * @param fileName - Such as "sample1.codfreq.txt"
 * @returns The name without the suffixes, such as "sample1"
 */
export default function getSampleName(fileName: string): string {
  return fileName.replace(SUFFIX_PATTERN, '');
}
