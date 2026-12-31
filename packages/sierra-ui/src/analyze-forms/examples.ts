import {getFullLink} from '@hivdb/cms';
import type {CMSConfig} from '@hivdb/cms';

import type {ExampleFile} from '../sierra-config';

/**
 * Turn the addresses of the example sequence reads into absolute ones.
 *
 * @param examples - Paths of files on the CMS
 * @param config - Where the CMS is
 */
export function loadExampleCodonReads(
  examples: string[] = [],
  config: CMSConfig
): string[] {
  return examples.map(url => getFullLink(url, config));
}

/**
 * Turn the addresses of the example sequences into absolute ones.
 *
 * @param examples - Files on the CMS, with their titles
 * @param config - Where the CMS is
 */
export function loadExampleFasta(
  examples: ExampleFile[] = [],
  config: CMSConfig
): ExampleFile[] {
  return examples.map(({url, title}) => ({
    url: getFullLink(url, config),
    title
  }));
}
