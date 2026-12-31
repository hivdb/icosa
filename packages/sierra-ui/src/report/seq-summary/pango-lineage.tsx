import {useCallback} from 'react';
import memoize from 'lodash/memoize';
import sleep from 'sleep-promise';

import Loader from '@hivdb/ui/loader';
import useSmartAsync from '@hivdb/hooks/use-smart-async';
import type {PromiseFn} from '@hivdb/hooks/use-smart-async';


/**
 * Fetch asynchronous pangolin results and cache by URL. The file does not exist
 * before pangolin has finished, so keep trying. After another failure, such as
 * no connection, the next call starts again.
 */
const fetchPangolinResult = memoize(
  async (url: string): Promise<PangoResult> => {
    do {
      let resp: Response;
      try {
        resp = await fetch(url);
      }
      catch (error) {
        fetchPangolinResult.cache.delete(url);
        throw error;
      }
      if (resp.status !== 200) {
        await sleep(5000);
        continue;
      }
      const {
        version,
        reports: [{lineage, probability}]
      } = await resp.json() as {
        version: string;
        reports: Array<{lineage: string; probability: number | null}>;
      };
      return {loaded: true, version, lineage, probability};
    }
    while (true); // eslint-disable-line no-constant-condition
  }
);

export {fetchPangolinResult};

/** The lineage that pangolin assigned to a sequence */
interface PangoResult {
  lineage?: string | null;
  probability?: number | null;
  version?: string | null;
  loaded?: boolean;
}

/** The result of pangolin if it is `loaded`, or the file it will be in */
export interface PangoProps extends PangoResult {
  asyncResultsURI: string | null;
}

/**
 * Resolve PANGO lineage information via asynchronous results or remote fetch.
 *
 * @param args - PANGO query parameters and cached result data.
 * @returns Asynchronous state containing lineage data.
 */
export function usePangoLineage({
  lineage,
  probability,
  version,
  loaded,
  asyncResultsURI
}: PangoProps) {
  const asyncFetch = useCallback<PromiseFn<PangoResult, {url: string | null}>>(
    async ({url}) => {
      if (loaded || !url) {
        return {
          loaded,
          version,
          lineage,
          probability
        };
      }
      return await fetchPangolinResult(url);
    },
    [loaded, version, lineage, probability]
  );
  return useSmartAsync({
    promiseFn: asyncFetch,
    url: asyncResultsURI
  });
}

/** Props of {@link PangoLineage} */
interface PangoLineageComponentProps extends PangoProps {
  bestMatchingSubtype?: {display: string};
}

/**
 * Present the inferred PANGO lineage with probability and version details.
 *
 * @param pangolin - {@link PangoLineageComponentProps} containing lineage
 *   information and query options.
 * @returns Definition list entries displaying lineage information.
 */
export default function PangoLineage({
  ...pangolin
}: PangoLineageComponentProps) {
  const {data, isPending} = usePangoLineage(pangolin);

  let child;
  if (isPending) {
    child = <Loader inline />;
  }
  else {
    const {lineage, probability, version} = data ?? {};
    child = lineage ? `${lineage} (Prob=${
      typeof probability === 'number' ? probability.toFixed(1) : 'NA'
    }; ${version})` : 'Not available';
  }
  return <>
    <dt>PANGO lineage:</dt>
    <dd>{child}</dd>
  </>;

}
