import React, {useState} from 'react';

import ConfigContext from '../../config-context';
import {CutoffKeyPoint} from '../../seqreads-threshold-nomogram';
import type {SierraConfig} from '../../sierra-config';

import style from './style.module.scss';
import parentStyle from '../style.module.scss';

import {SDRMButton, SDRMList, type SDRMListProps} from './sdrm-list';
import DownloadConsensusReal from './download-consensus';
import {
  PrettyPairwiseButton, PrettyPairwiseList, type PrettyPairwiseListProps
} from './pretty-pairwise';
import MultilineGeneRangeReal, {
  type MultilineGeneRangeProps
} from './multiline-gene-range';
import InlineGeneRangeReal, {
  type InlineGeneRangeProps
} from './inline-gene-range';
import GeneMutationsReal, {type GeneMutationsProps} from './gene-mutations';
import PangoLineageReal, {type PangoProps} from './pango-lineage';
import OutbreakInfoReal from './outbreak-info';
import SubtypeReal, {type SubtypeProps} from './subtype';
import MaxMixtureRateReal from './max-mixture-rate';
import MinPrevalenceReal from './min-prevalence';
import MinCodonReadsReal from './min-codon-reads';
import MinPositionReadsReal from './min-position-reads';
import MedianReadDepthReal, {
  type MedianReadDepthProps
} from './median-read-depth';
import ThresholdNomogramReal from './threshold-nomogram';
import GenotypeReal from './genotype';


// Children of SeqSummary. They render nothing but tell which parts to show.

/** The surveillance drug resistance mutations, and a button for them */
const SDRMs: React.FC = () => null;
/** A button which downloads the consensus sequence */
const DownloadConsensus: React.FC = () => null;
/** The alignment, and a button for it */
const PrettyPairwise: React.FC = () => null;
/** The genes and missing regions in one line */
const InlineGeneRange: React.FC = () => null;
/** The range of positions, for each gene */
const MultilineGeneRange: React.FC = () => null;
/** The mutations, for each gene */
const GeneMutations: React.FC = () => null;
/** The subtype */
const Subtype: React.FC = () => null;
/** The lineage found by pangolin */
const PangoLineage: React.FC = () => null;
/** Links to outbreak.info */
const OutbreakInfo: React.FC = () => null;
/** A menu for the mixture threshold */
const MaxMixtureRate: React.FC = () => null;
/** A menu for the mutation detection threshold */
const MinPrevalence: React.FC = () => null;
/** A menu for the reads that a codon needs */
const MinCodonReads: React.FC = () => null;
/** A menu for the reads that a position needs */
const MinPositionReads: React.FC = () => null;
/** The median read depth */
const MedianReadDepth: React.FC = () => null;
/** The nomogram of the thresholds */
const ThresholdNomogram: React.FC = () => null;
/** The genotype and subtype */
const Genotype: React.FC = () => null;

/** What the parts of the summary show of a gene */
type GeneSeq =
  & MultilineGeneRangeProps['geneSeq']
  & GeneMutationsProps['geneSeq']
  & InlineGeneRangeProps['geneSeqs'][number]
  & MedianReadDepthProps['geneSeqs'][number]
  & PrettyPairwiseListProps['geneSeqs'][number]
  & NonNullable<SDRMListProps['geneSeqs']>[number];

/** A gene as queried, with the fields of the parts that are shown */
export type SeqSummaryGeneSeq = Pick<GeneSeq, 'gene'> & Partial<GeneSeq>;

/** Props of {@link SeqSummary} */
interface SeqSummaryProps {
  config: Readonly<SierraConfig>;
  headless?: boolean;
  titleWidth?: string;
  output?: string;
  name?: string;
  cutoffKeyPoints?: CutoffKeyPoint[];
  maxMixtureRate?: number;
  minPrevalence?: number;
  minCodonReads?: number;
  assembledConsensus?: string;
  bestMatchingSubtype?: SubtypeProps['bestMatchingSubtype'];
  subtypes?: SubtypeProps['subtypes'];
  alignedGeneSequences?: SeqSummaryGeneSeq[];
  allGeneSequenceReads?: SeqSummaryGeneSeq[];
  availableGenes?: {name: string}[];
  pangolin?: PangoProps;
  /** Summary of read depth across all genes. */
  readDepthStats?: {median: number | null} | null;
  mixtureRate?: number;
  actualMinPrevalence?: number;
  minPositionReads?: number;
  /** Genes that a sequence may have, all by default */
  includeGenes?: string[];
  children?: React.ReactNode | React.ReactNode[];
}

/**
 * Render a summary section for sequence metadata and statistics.
 *
 * @param props - {@link SeqSummaryProps} including various summary elements.
 * @returns Sequence summary section.
 */
function SeqSummary({
  config,
  headless = false,
  titleWidth = '18rem',
  output = 'default',
  name,
  cutoffKeyPoints = [],
  maxMixtureRate,
  minPrevalence,
  minCodonReads,
  assembledConsensus,
  bestMatchingSubtype,
  subtypes,
  alignedGeneSequences,
  allGeneSequenceReads,
  availableGenes,
  pangolin,
  readDepthStats,
  mixtureRate,
  actualMinPrevalence,
  minPositionReads,
  includeGenes,
  children = [
    <SDRMs key="sdrms" />,
    <PrettyPairwise key="pretty-pairwise" />,
    <MultilineGeneRange key="multiline-gene-range" />,
    <Subtype key="subtype" />
  ]
}: SeqSummaryProps) {

  // The query of a report has the fields of the parts which that report shows
  const geneSeqs = (
    alignedGeneSequences || allGeneSequenceReads || []
  ) as GeneSeq[];

  const [showSDRMs, setShowSDRMs] = useState(output === 'printable');
  const [showPrettyPairwise, setShowPrettyPairwise] = useState(false);

  const disableSDRMs = !availableGenes || availableGenes.length === 0;
  const disablePrettyPairwise = disableSDRMs;
  const childArray = (
    children instanceof Array ? children : [children]
  ).filter(Boolean) as React.ReactElement[];

  const togglePrettyPairwise = React.useCallback(() => {
    setShowPrettyPairwise(!showPrettyPairwise);
  }, [showPrettyPairwise]);

  const toggleSDRMs = React.useCallback(() => {
    setShowSDRMs(!showSDRMs);
  }, [showSDRMs]);

  const body = <>
    <div className={style['desc-list']}>
      <dl style={{'--title-width': titleWidth} as React.CSSProperties}>
        {geneSeqs.map((geneSeq, idx) => {
          return <React.Fragment key={idx}>
            {childArray.some(child => child.type === MultilineGeneRange) && (
              <MultilineGeneRangeReal config={config} {...{geneSeq}} />
            )}
            {childArray.some(child => child.type === GeneMutations) && (
              <GeneMutationsReal config={config} {...{geneSeq}} />
            )}
          </React.Fragment>;
        })}
        {childArray.map((child, key) => {
          if (child.type === InlineGeneRange) {
            return (
              <InlineGeneRangeReal key={key} {...{config, geneSeqs, includeGenes}} />
            );
          }

          else if (child.type === Subtype) {
            return <SubtypeReal key={key} {...{bestMatchingSubtype, subtypes}} />;
          }

          else if (child.type === MedianReadDepth) {
            return (
              <MedianReadDepthReal
               key={key}
               config={config}
               readDepthStats={readDepthStats ?? {median: 0}}
               geneSeqs={geneSeqs} />
            );
          }

          else if (child.type === PangoLineage) {
            return (
              <PangoLineageReal key={key} {...pangolin!} />
            );
          }

          else if (child.type === Genotype) {
            return (
              <GenotypeReal
               key={key}
               {...{config, bestMatchingSubtype, subtypes}} />
            );
          }

          else if (child.type === OutbreakInfo) {
            return (
              <OutbreakInfoReal
               key={key}
               config={config}
               {...pangolin!} />
            );
          }

          else if (child.type === MaxMixtureRate) {
            return (
              <MaxMixtureRateReal
               key={key}
               config={config}
               {...{maxMixtureRate, mixtureRate}} />
            );
          }

          else if (child.type === MinPrevalence) {
            return (
              <MinPrevalenceReal
               key={key}
               config={config}
               {...{minPrevalence, actualMinPrevalence}} />
            );
          }

          else if (child.type === MinCodonReads) {
            return (
              <MinCodonReadsReal
               key={key}
               config={config}
               {...{minCodonReads}} />
            );
          }

          else if (child.type === MinPositionReads) {
            return (
              <MinPositionReadsReal
               key={key}
               config={config}
               {...{minPositionReads}} />
            );
          }

          else if (showSDRMs && child.type === SDRMs) {
            return <SDRMList key={key} {...{geneSeqs, config}} />;
          }

          return null;
        })}
      </dl>
    </div>
    {showPrettyPairwise &&
      childArray.some(child => child.type === PrettyPairwise) &&
      <PrettyPairwiseList {...{geneSeqs}} />}
    {childArray.some(child => child.type === ThresholdNomogram) &&
      <ThresholdNomogramReal {...{
        cutoffKeyPoints,
        maxMixtureRate: maxMixtureRate ?? 0,
        minPrevalence: minPrevalence ?? 0,
        mixtureRate: mixtureRate ?? 0,
        actualMinPrevalence: actualMinPrevalence ?? 0
      }} />}
  </>;

  return <>
    {headless ? body : <section className={style['seq-summary']}>
      <h2>Sequence summary</h2>
      <div className={parentStyle['buttons-right']}>
        {childArray.some(child => child.type === SDRMs) && (
          <SDRMButton {...{disableSDRMs, showSDRMs, toggleSDRMs, config}} />
        )}
        {childArray.some(child => child.type === PrettyPairwise) && (
          <PrettyPairwiseButton {...{
            disablePrettyPairwise,
            showPrettyPairwise,
            togglePrettyPairwise
          }} />
        )}
        {childArray.some(child => child.type === DownloadConsensus) && (
          <DownloadConsensusReal {...{
            name: name ?? '',
            assembledConsensus: assembledConsensus ?? '',
            maxMixtureRate: maxMixtureRate ?? 0,
            minPrevalence: minPrevalence ?? 0,
            minPositionReads: minPositionReads ?? 0
          }} />
        )}
      </div>
      {body}
    </section>}
  </>;

}

/**
 * The children are new elements at every render, but they only tell which parts
 * are shown and this never changes. Compare the other props.
 */
const MemoSeqSummary = React.memo(
  SeqSummary,
  (prev, next) => (
    Object.keys({...prev, ...next}) as (keyof typeof prev)[]
  ).every(prop => prop === 'children' || Object.is(prev[prop], next[prop]))
);

/** Props of {@link SeqSummaryWrapper} */
interface SeqSummaryWrapperProps
  extends Omit<SeqSummaryProps, 'config'> {}

/** The component, with those that choose the parts to show */
interface SeqSummaryWrapperComponent
  extends React.FC<SeqSummaryWrapperProps> {
  SDRMs: React.FC;
  DownloadConsensus: React.FC;
  PrettyPairwise: React.FC;
  MultilineGeneRange: React.FC;
  InlineGeneRange: React.FC;
  GeneMutations: React.FC;
  Subtype: React.FC;
  PangoLineage: React.FC;
  OutbreakInfo: React.FC;
  MedianReadDepth: React.FC;
  MaxMixtureRate: React.FC;
  MinPrevalence: React.FC;
  MinCodonReads: React.FC;
  MinPositionReads: React.FC;
  ThresholdNomogram: React.FC;
  Genotype: React.FC;
}

/**
 * Wrapper around {@link SeqSummary} that injects configuration and routing
 * context.
 */
const SeqSummaryWrapper: SeqSummaryWrapperComponent = (props) => {
  return <ConfigContext.Consumer>
    {config => (
      <MemoSeqSummary
       {...props}
       config={config} />
    )}
  </ConfigContext.Consumer>;
};

SeqSummaryWrapper.SDRMs = SDRMs;
SeqSummaryWrapper.DownloadConsensus = DownloadConsensus;
SeqSummaryWrapper.PrettyPairwise = PrettyPairwise;
SeqSummaryWrapper.MultilineGeneRange = MultilineGeneRange;
SeqSummaryWrapper.InlineGeneRange = InlineGeneRange;
SeqSummaryWrapper.GeneMutations = GeneMutations;
SeqSummaryWrapper.Subtype = Subtype;
SeqSummaryWrapper.PangoLineage = PangoLineage;
SeqSummaryWrapper.OutbreakInfo = OutbreakInfo;
SeqSummaryWrapper.MedianReadDepth = MedianReadDepth;
SeqSummaryWrapper.MaxMixtureRate = MaxMixtureRate;
SeqSummaryWrapper.MinPrevalence = MinPrevalence;
SeqSummaryWrapper.MinCodonReads = MinCodonReads;
SeqSummaryWrapper.MinPositionReads = MinPositionReads;
SeqSummaryWrapper.ThresholdNomogram = ThresholdNomogram;
SeqSummaryWrapper.Genotype = Genotype;

export default SeqSummaryWrapper;
export {SeqSummary};
