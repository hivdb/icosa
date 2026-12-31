import ConfigContext from '@hivdb/sierra-ui/config-context';
import setTitle from '@hivdb/hooks/set-title';
import type {SierraConfig} from '@hivdb/sierra-ui/sierra-config';
import AnalyzeForms from '@hivdb/sierra-ui/analyze-forms';
import {loadExampleFasta} from '@hivdb/sierra-ui/analyze-forms/examples';
import useBasePath from '@hivdb/sierra-ui/analyze-forms/use-base-path';
import Intro, {IntroHeader} from '@hivdb/ui/intro';
import type {FormsPageProps} from '../types';
import HCVTabularReportBySequences, {
  subOptions as sequenceSubOptions
} from './tabular-report-by-sequences';

/** The input forms, and where these lead to */
function Forms({
  config,
  curAnalysis,
  match,
  router
}: FormsPageProps & {config: Readonly<SierraConfig>}) {
  const basePath = useBasePath(match.location);
  const title = config.messages[`${curAnalysis}-form-title`];
  setTitle(title);

  return <>
    <Intro>
      <IntroHeader><h1>{title}</h1></IntroHeader>
      <p>{config.messages[`${curAnalysis}-form-desc`]}</p>
    </Intro>
    <AnalyzeForms
     basePath={basePath}
     match={match}
     router={router}
     enableTabs={['patterns', 'sequences']}
     patternsTo={`${basePath}/by-patterns/report/`}
     sequencesTo={`${basePath}/by-sequences/report/`}
     sequencesOutputOptions={{
       __printable: {
         label: 'Printable HTML'
       },
       csv: {
         label: 'Machine-readable data (CSV/JSON)',
         subOptions: sequenceSubOptions,
         defaultSubOptions: sequenceSubOptions.map((_, idx) => idx),
         renderer: props => <HCVTabularReportBySequences
          patternsTo={`${basePath}/by-patterns/report/`}
          {...props} />
       }
     }}
     exampleFasta={loadExampleFasta(config.sequenceExamples, config)} />
  </>;
}


/** The page with the input forms */
export default function FormsWithConfig(props: FormsPageProps) {
  return <ConfigContext.Consumer>
    {config => <Forms {...props} config={config} />}
  </ConfigContext.Consumer>;
}
