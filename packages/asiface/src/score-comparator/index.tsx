import React from 'react';
import Button from '@hivdb/ui/button';
import fetchText from '@hivdb/files/fetch-text';
import useMounted from '@hivdb/hooks/use-mounted';

import ASIJs, {type AlgorithmInfo as Info} from '../vendor/asi-interpreter';
import type {AlgorithmChange, Pattern, Preload} from '../types';
import style from '../style.module.scss';
import ASILoader from '../asi-loader';

import AlgorithmInfo from './algorithm-info';
import compareASIs, {type PatternComparison} from './compare-asis';
import ASIComparison from './asi-comparison';


/** Props of {@link ScoreComparator} */
interface ScoreComparatorProps {
  preloads: Preload[];
  patterns: Pattern[];
  asiXml: string | null;
}

/** Compares the results of the edited algorithm with those of another one */
export default function ScoreComparator({
  preloads,
  patterns,
  asiXml
}: ScoreComparatorProps) {

  const isMounted = useMounted();
  const [oldAsiXml, setOldAsiXml] = React.useState<string | null>(null);
  const [algorithmInfo, setAlgorithmInfo] = React.useState<Info | null>(null);
  const [
    oldAlgorithmInfo,
    setOldAlgorithmInfo
  ] = React.useState<Info | null>(null);
  const [comparison, setComparison] = React.useState<{
    id: number,
    results: PatternComparison[]
  }>();
  const [error, setError] = React.useState<string | null>(null);

  const handleOldAsiChange = React.useCallback(
    async ({asiXml, url}: AlgorithmChange) => {
      if (asiXml !== undefined) {
        setOldAsiXml(asiXml);
      }
      else if (url) {
        try {
          const xml = await fetchText(url);
          if (isMounted()) {
            setOldAsiXml(xml);
          }
        }
        catch (err) {
          setError(`(Original ASI) ${(err as Error).message}`);
        }
      }
    },
    [isMounted]
  );

  const handleRefresh = React.useCallback(
    () => {
      if (!asiXml) {
        setError('ASI XML is empty');
        return;
      }
      if (!oldAsiXml) {
        setError('Old ASI XML is empty');
        return;
      }
      let errorTitle = 'New ASI';
      try {
        const asi = new ASIJs(asiXml);
        setAlgorithmInfo(asi.getAlgorithmInfo());
        errorTitle = 'Original ASI';
        const oldAsi = new ASIJs(oldAsiXml);
        setOldAlgorithmInfo(oldAsi.getAlgorithmInfo());
        errorTitle = 'Comparison';
        const results = compareASIs(oldAsi, asi, patterns);
        setComparison(last => ({id: (last?.id ?? 0) + 1, results}));
        setError(null);
      }
      catch (err) {
        setError(`(${errorTitle}) ${(err as Error).message}`);
        setAlgorithmInfo(null);
        setOldAlgorithmInfo(null);
      }
    },
    [asiXml, oldAsiXml, patterns]
  );

  return <div className={style['asiface-cell-evaluator']}>
    {error ? <div className={style['evaluator-error']}>
      {error}
    </div> : null}
    <div className={style['old-asi-loader']}>
      <label>Original ASI:</label>
      <ASILoader allowClear preloads={preloads} onChange={handleOldAsiChange} />
      <Button
       btnStyle="primary"
       onClick={handleRefresh}>
        Compare
      </Button>
    </div>
    {oldAlgorithmInfo ?
      <AlgorithmInfo
       oldInfo={oldAlgorithmInfo?.ALGNAME_ALGVERSION}
       newInfo={algorithmInfo?.ALGNAME_ALGVERSION} /> : null}
    {comparison ?
      <ASIComparison
       cacheKey={`${comparison.id}`}
       comparisonResults={comparison.results} /> : null}
  </div>;
}
