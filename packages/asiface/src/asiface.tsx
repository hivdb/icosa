import React from 'react';
import fetchText from '@hivdb/files/fetch-text';
import useMounted from '@hivdb/hooks/use-mounted';
import createLocationState from '@hivdb/hooks/use-location-state';
import createPersistedState from '@hivdb/hooks/use-persisted-state';

import Header from './header';
import XMLEditor from './xml-editor';
import usePatternsLoader from './patterns-loader';
import ScoreComparator from './score-comparator';
import ResizeBar from './resize-bar';

import type {AlgorithmChange, ASIFaceConfig} from './types';
import style from './style.module.scss';

const useVerticalPcnt = createLocationState<number>('vertical-pcnt');
const useHorizontalPcnt = createLocationState<number>('horizontal-pcnt');
const useAsiXml = createPersistedState<string | null>('asi-xml');
const useAsiFileName = createPersistedState<string | null>('asi-file-name');
const useAutoSave = createPersistedState<boolean>('asi-auto-save');


/** Get the last part of the path. */
function getFileName(url: string) {
  return url.split('/').slice(-1)[0];
}


/** Props of {@link ASIFace} */
interface ASIFaceProps {
  config: ASIFaceConfig;
  /** CSS height of the editor */
  height?: string;
}

/**
 * Editor of drug resistance interpretation algorithms in the ASI XML format,
 * which also compares the results of two algorithms.
 */
export default function ASIFace({height = '100vh', config}: ASIFaceProps) {
  const [defaultPreload] = config.preloads;
  const [
    patterns,
    patternsLoader
  ] = usePatternsLoader(config.defaultPatternsURL);
  const [verticalPcnt, setVerticalPcnt] = useVerticalPcnt(0.05);
  const [horizontalPcnt, setHorizontalPcnt] = useHorizontalPcnt(0.618);
  const [mobilePcnt1, setMobilePcnt1] = useVerticalPcnt(0.3);
  const [mobilePcnt2, setMobilePcnt2] = useHorizontalPcnt(0.5);

  const [autoSave, setAutoSave] = useAutoSave(true);
  const [asiXml, setAsiXml] = useAsiXml(null);
  const [asiFileName, setAsiFileName] = useAsiFileName(null);

  const isMounted = useMounted();

  const fetchAndSet = React.useCallback(
    async (url: string) => {
      try {
        const xml = await fetchText(url);
        if (isMounted()) {
          setAsiXml(xml);
          setAsiFileName(getFileName(url));
        }
      }
      catch (error) {
        alert((error as Error).message);
      }
    },
    [isMounted, setAsiXml, setAsiFileName]
  );

  React.useEffect(
    () => {
      if (!autoSave || !asiXml) {
        void fetchAndSet(defaultPreload.url);
      }
    },
    [/* eslint-disable-line react-hooks/exhaustive-deps */]
  );

  const handleChange = React.useCallback(
    ({url, asiXml, asiFileName, autoSave}: AlgorithmChange) => {
      if (url) {
        void fetchAndSet(url);
      }
      else if (autoSave !== undefined) {
        setAutoSave(autoSave);
      }
      else {
        if (asiXml !== undefined) {
          setAsiXml(asiXml);
        }
        if (asiFileName !== undefined) {
          setAsiFileName(asiFileName);
        }
      }
    },
    [fetchAndSet, setAsiXml, setAsiFileName, setAutoSave]
  );

  const handleXmlChange = React.useCallback(
    (asiXml: string) => setAsiXml(asiXml),
    [setAsiXml]
  );

  return (
    <div
     className={style['asiface-grid']}
     style={{
       '--height': height,
       '--vertical-pcnt': `${verticalPcnt * 100}%`,
       '--horizontal-pcnt': `${horizontalPcnt * 100}%`,
       '--mobile-pcnt-1': `${mobilePcnt1 * 100}%`,
       '--mobile-pcnt-2': `${mobilePcnt2 * 100}%`
     } as React.CSSProperties}>
      <Header
       autoSave={autoSave}
       asiXml={asiXml}
       asiFileName={asiFileName}
       preloads={config.preloads}
       onChange={handleChange} />
      <XMLEditor fileName={asiFileName} onChange={handleXmlChange}>
        {asiXml}
      </XMLEditor>
      {patternsLoader}
      <ScoreComparator
       preloads={config.preloads}
       asiXml={asiXml}
       patterns={patterns} />
      <ResizeBar
       name="row-divider"
       onChange={setVerticalPcnt}
       direction="vertical" />
      <ResizeBar
       name="col-divider"
       onChange={setHorizontalPcnt}
       direction="horizontal" />
      <ResizeBar
       name="mobile-divider-1"
       onChange={setMobilePcnt1}
       direction="vertical" />
      <ResizeBar
       name="mobile-divider-2"
       onChange={setMobilePcnt2}
       direction="vertical" />
    </div>
  );
}
