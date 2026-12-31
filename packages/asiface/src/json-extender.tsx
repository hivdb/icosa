import React from 'react';
import maxBy from 'lodash/maxBy';
import fetchText from '@hivdb/files/fetch-text';
import readFile from '@hivdb/files/read-file';
import FileInput from '@hivdb/ui/file-input';
import Button from '@hivdb/ui/button';
import {makeDownload} from '@hivdb/files/download';
import useMounted from '@hivdb/hooks/use-mounted';

import Header from './header';
import type {AlgorithmChange, ASIFaceConfig} from './types';
import ASIJs from './vendor/asi-interpreter';

/** What a JSON file may hold */
type JSONValue =
  string | number | boolean | null | JSONValue[] | {[key: string]: JSONValue};

/** Mutations of one drug class, as in the JSON files of HIVDB */
interface JSONPattern {
  gene: string;
  drug_class: string;
  /** Such as "M41L+T215Y" */
  pattern: string;
  [column: string]: JSONValue | undefined;
}


/** Read an algorithm, or tell what is wrong with it. */
function parseASI(asiXml: string | null): {asi?: ASIJs, error?: string} {
  if (!asiXml) {
    return {error: 'ASI XML is empty'};
  }
  try {
    const asi = new ASIJs(asiXml);
    asi.getAlgorithmInfo();
    return {asi};
  }
  catch (err) {
    return {error: (err as Error).message};
  }
}


/** Add the score of each drug to the patterns */
export function extendPatterns(
  asi: ASIJs,
  patterns: JSONPattern[]
): JSONPattern[] {
  const extendedPatterns = [];
  for (const pattern of patterns) {
    const mutations = pattern.pattern.split(/\s*\+\s*/g)
      .map(mut => `${pattern.gene}:${
        mut.replace('-', 'd').replace('_', 'i')
          .replace('*', 'Z')
      }`);
    for (const geneResult of asi.evaluate(mutations)) {
      const dcResult = geneResult.drugClasses
        .find(({drugClassName: dc}) => dc === pattern.drug_class);
      if (!dcResult) {
        continue;
      }
      const extendedPattern: JSONPattern = {...pattern};
      for (const {drugName, conditions} of dcResult.drugs) {
        extendedPattern[drugName] = maxBy(conditions, 'result')?.result;
      }
      extendedPatterns.push(extendedPattern);
    }
  }
  return extendedPatterns;
}


/** Props of {@link JSONExtender} */
interface JSONExtenderProps {
  config: Pick<ASIFaceConfig, 'preloads'>;
}

/** Tool that adds the scores of an algorithm to a JSON file of patterns */
export default function JSONExtender({config}: JSONExtenderProps) {
  const isMounted = useMounted();
  const [defaultPreload] = config.preloads;
  const [asiXml, setAsiXml] = React.useState<string | null>(null);
  const [patterns, setPatterns] = React.useState<JSONPattern[] | null>(null);
  const [fileName, setFileName] = React.useState('');

  const handleAsiChange = React.useCallback(
    async ({url, asiXml}: AlgorithmChange) => {
      if (url) {
        try {
          const xml = await fetchText(url);
          if (isMounted()) {
            setAsiXml(xml);
          }
        }
        catch (error) {
          alert((error as Error).message);
        }
      }
      else if (asiXml !== undefined) {
        setAsiXml(asiXml);
      }
    },
    [isMounted]
  );

  React.useEffect(
    () => {
      void handleAsiChange({url: defaultPreload.url});
    },
    [defaultPreload.url, handleAsiChange]
  );

  const handleFileSelect = React.useCallback(
    async ([file]: File[]) => {
      if (
        !file ||
        !(/^text\/.+$|^application\/(json|(x-)?gzip)$|^$/.test(file.type))
      ) {
        return;
      }
      try {
        const patterns = JSON.parse(await readFile(file)) as JSONPattern[];
        if (isMounted()) {
          setPatterns(patterns);
          setFileName(file.name);
        }
      }
      catch (error) {
        alert(`Unable to open ${file.name}: ${(error as Error).message}`);
      }
    },
    [isMounted]
  );

  const {asi, error} = React.useMemo(() => parseASI(asiXml), [asiXml]);
  const algInfo = asi?.getAlgorithmInfo().ALGNAME_ALGVERSION;

  const handleDownload = React.useCallback(
    () => {
      if (asi && patterns) {
        void makeDownload(
          fileName,
          'application/json',
          JSON.stringify(extendPatterns(asi, patterns))
        );
      }
    },
    [asi, fileName, patterns]
  );

  return <main>
    <Header
     asiXml={asiXml}
     preloads={config.preloads}
     onChange={handleAsiChange} />
    <br /><br />
    <div>
      {error ? `Error: ${error}` : 'ASI XML loaded: '}
      {algInfo ?
        `${algInfo.ALGNAME} ${algInfo.ALGVERSION} (${algInfo.ALGDATE})` :
        null}
    </div>
    <br />
    <div>
      <FileInput
       name="patterns-json"
       accept="application/json"
       onChange={handleFileSelect} />
    </div>
    <br />
    <div>
      <Button onClick={handleDownload} disabled={!asi || !patterns}>
        Extend JSON
      </Button>
    </div>
    <div>{fileName}</div>
    <pre>
      {JSON.stringify(patterns, null, 2)}
    </pre>
  </main>;
}
