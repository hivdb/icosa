import React from 'react';

import type {Pattern, PatternAnalysisArgs} from '@hivdb/sierra-ui/analysis-types';
import ConfigContext from '@hivdb/sierra-ui/config-context';
import PatternLoader from '@hivdb/sierra-ui/pattern-loader';
import PatternAnalysisLayout from '@hivdb/sierra-ui/pattern-analysis-layout';
import {
  ReportHeader,
  ReportSection,
  MutationViewer,
  ValidationReport,
  RefContextWrapper,
  useReportPaginator
} from
  '@hivdb/sierra-ui/report';
import PageBreak from '@hivdb/ui/page-break';
import setTitle from '@hivdb/hooks/set-title';
import useApolloClient from '@hivdb/sierra-ui/use-apollo-client';
import PrintHeader from './print-header';
import {hasCriticalProblem, useBackToForm} from '../helpers';
import type {ReportContainerProps, ReportPageProps} from '../types';
import query from './pattern-query.graphql';
import type {HCVPatternReport} from './pattern-query.graphql.types';
import {GeneMutations, ResistanceSummary} from './report-sections';
import {classifyGeneMutations} from './drm';
import {allGenes} from './region-presets';
import style from './style.module.scss';

/** Props of {@link PatternResults} */
type PatternResultsProps = PatternAnalysisArgs<HCVPatternReport> & {output: string};

/** The reports about the mutation lists */
function PatternResults({
  patterns, patternAnalysis, currentSelected, loaded, fetchAnother, output
}: PatternResultsProps) {
  setTitle('HCV Mutations Analysis Report');
  const {onObserve, onDisconnect, paginator} = useReportPaginator({
    inputObjs: patterns,
    loaded,
    output,
    currentSelected,
    fetchAnother
  });
  const byName: Record<string, HCVPatternReport | undefined> = Object.fromEntries(
    patternAnalysis.map(result => [result.name, result])
  );
  return <>
    {output === 'printable' ?
      <PrintHeader curAnalysis="pattern-analysis" /> : paginator}
    <main className={style.main} data-loaded={loaded}>
      {patterns.map(({name}, idx) => {
        const result = byName[name];
        const geneMutations = classifyGeneMutations(
          result?.allGeneMutations || []
        );
        const resistanceGenes = geneMutations.filter(
          ({gene}) => allGenes.includes(gene.name)
        );
        const otherGenes = geneMutations.filter(
          ({gene}) => !allGenes.includes(gene.name)
        );
        const isCritical = hasCriticalProblem(result);
        return <React.Fragment key={idx}>
          <article
           data-loaded={!!result}
           className={style['pattern-article']}>
            <ReportHeader
             output={output}
             name={name}
             index={idx}
             onObserve={onObserve}
             onDisconnect={onDisconnect} />
            {result ? <RefContextWrapper>
              <MutationViewer
               title="Mutation map & quality assessment"
               noUnseqRegions
               strain="HCV1"
               allGeneSeqs={resistanceGenes}
               output={output}>
                <ValidationReport
                 validationResults={result.validationResults} />
              </MutationViewer>
              {!isCritical &&
                <ResistanceSummary geneSequences={resistanceGenes} />}
              {otherGenes.length > 0 ?
                <ReportSection title="Other gene mutations">
                  {otherGenes.map(({gene, mutations}) => (
                    <GeneMutations
                     key={gene.name}
                     geneName={gene.name}
                     mutations={mutations} />
                  ))}
                </ReportSection> : null}
            </RefContextWrapper> : null}
          </article>
          {idx + 1 < patterns.length ? <PageBreak /> : null}
        </React.Fragment>;
      })}
    </main>
  </>;
}

/** Props of {@link AnalyzePatterns} */
interface AnalyzePatternsProps extends Pick<
  ReportContainerProps,
  'config' | 'currentSelected' | 'output' | 'match' | 'router'
> {
  patterns: Pattern[];
}

/** Request the analysis of the mutation lists and show the reports. */
function AnalyzePatterns({
  config, patterns, currentSelected, output, match, router
}: AnalyzePatternsProps) {
  const isMissing = patterns.length === 0;
  useBackToForm(isMissing, {match, router});
  const client = useApolloClient({config, payload: patterns});
  const lazyLoad = output !== 'printable';
  if (isMissing) {
    return null;
  }
  return <PatternAnalysisLayout
   query={query}
   client={client}
   patterns={patterns}
   currentSelected={currentSelected}
   renderPartialResults={lazyLoad}
   lazyLoad={lazyLoad}>
    {props => <PatternResults {...props} output={output} />}
  </PatternAnalysisLayout>;
}

/** The page with the reports about the mutations of the input form */
export default function PatternReport({match, router}: ReportPageProps) {
  const {output = 'default'} = match.location.query || {};
  return <ConfigContext.Consumer>
    {config => <PatternLoader lazyLoad={output !== 'printable'}>
      {({patterns, currentSelected, isPending}) => isPending ? <></> : (
        <AnalyzePatterns
         config={config}
         patterns={patterns}
         currentSelected={currentSelected}
         match={match}
         router={router}
         output={output} />
      )}
    </PatternLoader>}
  </ConfigContext.Consumer>;
}
