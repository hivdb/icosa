import {ReportSection} from '@hivdb/sierra-ui/report';
import DRMutationByTypes from
  '@hivdb/sierra-ui/report/dr-interpretation/dr-mutation-by-types';
import {mutationGroups} from './drm';
import type {HCVGeneMutations, HCVMutation} from './types';
import style from './style.module.scss';

/** The mutations of a gene, those with drug resistance highlighted */
export function GeneMutations({
  geneName, mutations
}: {
  geneName: string;
  mutations: (HCVMutation & {isDRM: boolean})[];
}) {
  return <div className={style['gene-mutations']}>
    <h3>{geneName}</h3>
    {mutations.length === 0 ? <p>No mutations reported.</p> :
    <ul>{mutations.map((mutation, idx) => (
      <li key={idx}>
        {mutation.text}
        {mutation.isDRM ? ' (reported resistance mutation)' : ''}
        {mutation.isUnusual ? ' (unusual)' : ''}
      </li>
    ))}</ul>}
  </div>;
}


/** The major and other mutations of each gene */
export function ResistanceSummary({
  geneSequences
}: {geneSequences: HCVGeneMutations[]}) {
  return geneSequences.map(({gene, mutations}) => (
    <ReportSection
     key={gene.name}
     title={`Drug resistance interpretation: ${gene.name}`}
     titleAnnotation="HCV RAS list">
      <DRMutationByTypes
       gene={gene}
       mutationsByTypes={mutationGroups(gene.name, mutations)} />
    </ReportSection>
  ));
}
