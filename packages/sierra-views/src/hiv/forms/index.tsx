import { useCallback, useMemo } from 'react';
import type {Match} from 'found';

import setTitle from '@hivdb/hooks/set-title';
import AnalyzeForms from '@hivdb/sierra-ui/analyze-forms';
import type {FormSubmitState} from '@hivdb/sierra-ui/analyze-forms/types';
import {
  loadExampleCodonReads, loadExampleFasta
} from '@hivdb/sierra-ui/analyze-forms/examples';
import useBasePath from '@hivdb/sierra-ui/analyze-forms/use-base-path';
import Intro, {IntroHeader} from '@hivdb/ui/intro';
import {ConfigContext} from '@hivdb/sierra-ui/report';
import Markdown from '@hivdb/markdown';
/* import AlgVerSelect, {
  getLatestVersion
} from '@hivdb/sierra-ui/algver-select'; */

import SeqTabularReports, {
  subOptions as seqAllSubOptions
} from '../tabular-report-by-sequences';
import ReadsTabularReports, {
  subOptions as readsAllSubOptions
} from '../tabular-report-by-reads';
import type {SierraConfig} from '@hivdb/sierra-ui/sierra-config';
import type {FormsPageProps} from '../../types';

import useDrugDisplayOptions from './drug-display-options';
import useAlgorithmSelector from './algorithm-selector';

import style from './style.module.scss';

interface TabularReportOptionsArgs {
  config: Pick<SierraConfig, 'formEnableTabularReportOptions'>;
  match: Pick<Match, 'location'>;
  /** Labels of the reports which exist */
  allSubOptions: string[];
}

/**
 * Determine available tabular report options based on configuration and
 * query parameters.
 */
function useTabularReportOptions({
  config,
  match,
  allSubOptions
}: TabularReportOptionsArgs): string[] {
  const {formEnableTabularReportOptions} = config;
  return useMemo(
    () => {
      const options = [...(formEnableTabularReportOptions || [])];
      if (
        options.length > 0 &&
        match.location.query?.legacyXML !== undefined
      ) {
        options.push('Raw XML report (deprecated)');
      }
      return options.filter(
        opt => allSubOptions.includes(opt)
      );
    },
    [
      match.location.query?.legacyXML,
      formEnableTabularReportOptions,
      allSubOptions
    ]
  );
}

interface SierraFormsProps extends FormsPageProps {
  config: Readonly<SierraConfig>;
}

/**
 * Main form component for the HIV views.
 */
function SierraForms({
  config,
  curAnalysis,
  match,
  router
}: SierraFormsProps) {
  const basePath = useBasePath(match.location);
  const title = (
    config.messages[`${curAnalysis}-form-title`] ||
    `<${curAnalysis}-form-title>`
  );
  const patternsTo = `${basePath}/by-patterns/report/`;
  const sequencesTo = `${basePath}/by-sequences/report/`;
  const readsTo = `${basePath}/by-reads/report/`;

  const {
    // species,
    formEnableTabs
  } = config;

  const [
    drugDisplayOptionsNode,
    getDrugSubmitState
  ] = useDrugDisplayOptions(config);

  const [
    algorithmSelectorNode,
    getAlgSubmitState
  ] = useAlgorithmSelector(config);

  const getSubmitState = useCallback(
    async () => ({
      ...await getDrugSubmitState(),
      ...await getAlgSubmitState()
    }),
    [getDrugSubmitState, getAlgSubmitState]
  );

  // const [algorithm, setAlgorithm] = React.useState(
  //   getLatestVersion('HIVDB', species)
  // );
  // const showAlgOpt = true;

  const handleSubmit = useCallback(
    async (): Promise<[boolean, FormSubmitState]> => {
      return [true, await getSubmitState()];
    },
    [getSubmitState]
  );

  setTitle(title);

  const seqSubOptions = useTabularReportOptions({
    config,
    match,
    allSubOptions: seqAllSubOptions
  });

  const readsSubOptions = useTabularReportOptions({
    config,
    match,
    allSubOptions: readsAllSubOptions
  });

  return <>
    <Intro>
      <IntroHeader>
        <h1>{title}</h1>
      </IntroHeader>
    </Intro>
    <div className={style['analyze-form-desc']}>
      <Markdown
       escapeHtml={false}>
        {config.messages[`${curAnalysis}-form-desc`] ||
          `&lt;${curAnalysis}-form-desc&gt;`}
      </Markdown>
    </div>
    {drugDisplayOptionsNode}
    {algorithmSelectorNode}
    {/*showAlgOpt ?
      <fieldset className={style['algorithm-options']}>
        <legend>
          {config.messages['alg-options-title']}
        </legend>
        <p className={style['first-para']}>
          <Markdown inline>
            {config.messages['alg-options-desc']}
          </Markdown>
        </p>
        <AlgVerSelect
         name="algver-select"
         value={algorithm}
         species={species}
         onChange={setAlgorithm} />
      </fieldset> : null*/}
    <AnalyzeForms
     basePath={basePath}
     enableTabs={formEnableTabs}
     onSubmit={handleSubmit}
     match={match}
     router={router}
     ngsRunners={[{
       profile: 'HIV1.json'
     }]}
     ngs2codfreqSide={<Markdown escapeHtml={false}>
       {config.messages['codfreq-example'] ||
         `&lt;codfreq-example&gt;`}
     </Markdown>}
     patternsTo={patternsTo}
     sequencesTo={sequencesTo}
     readsTo={readsTo}
     exampleFasta={loadExampleFasta(config.sequenceExamples, config)}
     exampleCodonReads={loadExampleCodonReads(config.seqReadsExamples, config)}
     sequencesOutputOptions={{
       __printable: {
         label: 'Printable HTML'
       },
       ...(seqSubOptions.length > 0 ? {
         csv: {
           label: "Machine-readable data (CSV/JSON)",
           subOptions: seqSubOptions,
           defaultSubOptions: seqSubOptions.map((_, idx) => idx),
           renderer: props => (
             <SeqTabularReports
              patternsTo={patternsTo}
              getSubmitState={getSubmitState}
              {...props} />
           )
         }
       } : {})
     }}
     seqReadsOutputOptions={{
       __printable: {
         label: 'Printable HTML'
       },
       ...(readsSubOptions.length > 0 ? {
         csv: {
           label: "Machine-readable data (FASTA/CSV/JSON)",
           children: readsSubOptions,
           defaultChildren: readsSubOptions.map((_, idx) => idx),
           renderer: props => (
             <ReadsTabularReports
              patternsTo={patternsTo}
              getSubmitState={getSubmitState}
              {...props} />
           )
         }
       } : {})
     }}
    />
  </>;
}

/**
 * Wrapper component injecting configuration from context.
 */
export default function SierraFormsWithConfig(props: FormsPageProps) {
  return (
    <ConfigContext.Consumer>
      {config => <SierraForms {...props} config={config} />}
    </ConfigContext.Consumer>
  );
}
