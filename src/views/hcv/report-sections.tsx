import React from 'react';
import {ReportSection, ValidationReport} from '../../components/report';
import DRMutationByTypes from
  '../../components/report/dr-interpretation/dr-mutation-by-types';
import {mutationGroups} from './drm';
import type {HCVGeneMutations, HCVMutation} from './types';
import style from './style.module.scss';

export function ValidationMessages({results = []}: {results?: any[]}) {
  return <ValidationReport validationResults={results || []} />;
}


export function GeneMutations({
  geneName, mutations = []
}: {geneName?: string; mutations?: HCVMutation[]}) {
  const geneMutations = mutations || [];
  return <div className={style['gene-mutations']}>
    {geneName ? <h3>{geneName}</h3> : null}
    {geneMutations.length === 0 ? <p>No mutations reported.</p> :
    <ul>{geneMutations.map((mutation, idx) => (
      <li key={idx}>
        {mutation.text}
        {mutation.isDRM ? ' (reported resistance mutation)' : ''}
        {mutation.isUnusual ? ' (unusual)' : ''}
      </li>
    ))}</ul>}
  </div>;
}


export function ResistanceSummary({
  geneSequences = []
}: {geneSequences?: HCVGeneMutations[]}) {
  return (geneSequences || []).map(({gene, mutations}) => (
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
