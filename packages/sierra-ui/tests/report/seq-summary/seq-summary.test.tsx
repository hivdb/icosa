import React from 'react';
import {fireEvent, render, screen} from '@testing-library/react';
import '@testing-library/jest-dom';
import {vi} from 'vitest';

vi.mock('found', async () => {
  const actual = await vi.importActual<any>('found');
  return {
    ...actual,
    useRouter: () => ({match: {location: {query: {}}}, router: {push: vi.fn(), createHref: vi.fn()}}),
    Link: (props: any) => <a {...props} />
  };
});

vi.mock('../../../src/report/seq-summary/pango-lineage', async () => {
  const actual = await vi.importActual<any>('../../../src/report/seq-summary/pango-lineage');
  return {
    ...actual,
    usePangoLineage: () => ({data: {lineage: 'B.1', probability: 0.5, version: 'v1'}, error: null, isPending: false})
  };
});

import DownloadConsensus from '../../../src/report/seq-summary/download-consensus';
import GeneMutations from '../../../src/report/seq-summary/gene-mutations';
import Genotype from '../../../src/report/seq-summary/genotype';
import InlineGeneRange from '../../../src/report/seq-summary/inline-gene-range';
import MaxMixtureRate from '../../../src/report/seq-summary/max-mixture-rate';
import MedianReadDepth from '../../../src/report/seq-summary/median-read-depth';
import MinCodonReads from '../../../src/report/seq-summary/min-codon-reads';
import MinPositionReads from '../../../src/report/seq-summary/min-position-reads';
import MinPrevalence from '../../../src/report/seq-summary/min-prevalence';
import MultilineGeneRange from '../../../src/report/seq-summary/multiline-gene-range';
import OutbreakInfo from '../../../src/report/seq-summary/outbreak-info';
import PangoLineage from '../../../src/report/seq-summary/pango-lineage';
import {PrettyPairwiseButton, PrettyPairwiseList} from '../../../src/report/seq-summary/pretty-pairwise';
import {SDRMButton, SDRMList} from '../../../src/report/seq-summary/sdrm-list';
import Subtype from '../../../src/report/seq-summary/subtype';
import ThresholdNomogram from '../../../src/report/seq-summary/threshold-nomogram';
import SeqSummaryWrapper, {SeqSummary} from '../../../src/report/seq-summary';
import ConfigContext from '../../../src/config-context';

// Mock makeDownload
vi.mock('@hivdb/files/download', () => ({makeDownload: vi.fn()}));

// Mock Nomogram component used in ThresholdNomogram to avoid heavy rendering
vi.mock('../../../src/seqreads-threshold-nomogram', () => ({
  __esModule: true,
  CutoffKeyPoint: {} as any,
  default: () => <div data-testid="nomogram" />
}));

function renderWithConfig(ui: React.ReactElement, config: any = {}) {
  return render(<ConfigContext.Provider value={config}>{ui}</ConfigContext.Provider>);
}

describe('Seq Summary components', () => {
  test('DownloadConsensus renders', () => {
    render(<DownloadConsensus name="s" assembledConsensus="ACGT" maxMixtureRate={1} minPrevalence={0.1} minPositionReads={10} />);
    expect(screen.getByText('Consensus sequence')).toBeInTheDocument();
  });

  test('GeneMutations renders list', () => {
    render(<dl><GeneMutations config={{geneDisplay:{G:'GeneG'}}} geneSeq={{gene:{name:'G'}, mutations:[{isUnsequenced:false,text:'A1'}]}} /></dl>);
    expect(screen.getByText(/GeneG mutations/)).toBeInTheDocument();
  });

  test('Genotype renders', () => {
    render(<dl><Genotype config={{messages:{}}} bestMatchingSubtype={{display:'G1', referenceAccession:'V1'}} subtypes={[]} /></dl>);
    expect(screen.getByText(/G1/)).toBeInTheDocument();
  });

  test('InlineGeneRange lists genes', () => {
    render(<dl><InlineGeneRange config={{allGenes:['G'], geneDisplay:{G:'GeneG'}, highlightGenes:[]}} geneSeqs={[{gene:{name:'G'}, unsequencedRegions:{size:0, regions:[]}}]} includeGenes={['G']} /></dl>);
    expect(screen.getByText('GeneG')).toBeInTheDocument();
  });

  test('InlineGeneRange tells what is missing', () => {
    const config = {allGenes: ['G', 'H', 'I'], geneDisplay: {}, highlightGenes: ['G', 'H']};
    const geneSeq = {gene: {name: 'G'}, unsequencedRegions: {size: 4, regions: [{posStart: 1, posEnd: 3}, {posStart: 9, posEnd: 9}]}};
    const {container, rerender} = render(<dl><InlineGeneRange config={config} geneSeqs={[geneSeq]} /></dl>);
    expect(container.textContent).toBe('Sequence includes following gene:G (missing: 1-3, 9)Following genes are missing:HI');
    rerender(<dl><InlineGeneRange config={config} geneSeqs={[geneSeq, {...geneSeq, gene: {name: 'H'}}]} /></dl>);
    expect(container.textContent).toMatch(/following genes:.*Following gene is missing:I$/);
    rerender(<dl><InlineGeneRange config={config} geneSeqs={[]} includeGenes={['G']} /></dl>);
    expect(container.textContent).toBe('Following gene is missing:G');
    // a gene which is not expected does not make up for a missing one
    rerender(<dl><InlineGeneRange config={config} geneSeqs={[geneSeq]} includeGenes={['H']} /></dl>);
    expect(container.textContent).toMatch(/Following gene is missing:H$/);
  });

  test('SDRMs are only listed for the configured genes', () => {
    const geneSeqs = [
      {gene: {name: 'PR'}, sdrms: [{text: 'L90M'}, {text: 'V82A'}]},
      {gene: {name: 'RT'}, sdrms: []}
    ];
    const list = (displaySDRMs?: any) => render(
      <dl><SDRMList config={{displaySDRMs}} geneSeqs={geneSeqs} /></dl>
    ).container.textContent;
    expect(list(true)).toBe('PR SDRMs:L90M, V82ART SDRMs:None');
    expect(list(['PR'])).toBe('PR SDRMs:L90M, V82A');
    expect(list()).toBe('');
    const button = (displaySDRMs?: any) => render(
      <SDRMButton config={{displaySDRMs}} disableSDRMs={false} showSDRMs />
    ).container.textContent;
    expect(button(['PR'])).toBe(' SDRMs');
    expect(button([])).toBe('');
    expect(button()).toBe('');
  });

  test('MaxMixtureRate renders dropdown', () => {
    render(<dl><MaxMixtureRate config={{messages:{}, seqReadsDefaultParams:{maxMixtureRate:0.1}, seqReadsMaxMixtureRate:[{label:'0.1', value:0.1}]}} maxMixtureRate={0.1} /></dl>);
    expect(screen.getByText('0.1')).toBeInTheDocument();
  });

  test('MedianReadDepth shows value', () => {
    render(<dl><MedianReadDepth config={{geneDisplay:{G:'GeneG'}, listReadDepthByGene:['G']}} readDepthStats={{median:100}} geneSeqs={[{gene:{name:'G'}, readDepthStats:{median:50}}]} /></dl>);
    expect(screen.getByText(/100/)).toBeInTheDocument();
  });

  test('MedianReadDepth shows NA for a median without reads', () => {
    render(<dl><MedianReadDepth config={{listReadDepthByGene: ['G']}} readDepthStats={{median: null}} geneSeqs={[{gene: {name: 'G'}, readDepthStats: {median: null}}]} /></dl>);
    expect(screen.getByText('NA (whole genome)')).toBeInTheDocument();
    expect(screen.getByText('NA (G)')).toBeInTheDocument();
  });

  test('MinCodonReads renders dropdown', () => {
    render(<dl><MinCodonReads config={{seqReadsDefaultParams:{minCodonReads:10}, seqReadsMinCodonReadsOptions:[{label:'10', value:10}]}} minCodonReads={10} /></dl>);
    expect(screen.getByText('10')).toBeInTheDocument();
  });

  test('MinPositionReads renders dropdown', () => {
    render(<dl><MinPositionReads config={{messages:{}, seqReadsDefaultParams:{minPositionReads:10}, seqReadsMinPositionReadsOptions:[{label:'10', value:10}]}} minPositionReads={10} /></dl>);
    expect(screen.getByText('10')).toBeInTheDocument();
  });

  test('MinPrevalence renders dropdown', () => {
    render(<dl><MinPrevalence config={{messages:{}, seqReadsDefaultParams:{minPrevalence:0.1}, seqReadsMinPrevalenceOptions:[{label:'0.1', value:0.1}]}} minPrevalence={0.1} /></dl>);
    expect(screen.getByText('0.1')).toBeInTheDocument();
  });

  test('MultilineGeneRange renders', () => {
    render(<dl><MultilineGeneRange config={{geneDisplay:{G:'GeneG'}}} geneSeq={{firstAA:1,lastAA:5,gene:{name:'G'},unsequencedRegions:{size:0,regions:[]}}} /></dl>);
    expect(screen.getByText(/codons/)).toBeInTheDocument();
  });

  test('OutbreakInfo shows lineage', () => {
    render(
      <dl>
        <OutbreakInfo
          asyncResultsURI="url"
          config={{outbreakInfo: {lineages: {results: [{name: 'B.1', total_count: 1}]}}}}
        />
      </dl>
    );
    expect(screen.getByText(/B.1/)).toBeInTheDocument();
  });

  // test('PangoLineage renders lineage', () => {
  //   render(<dl><PangoLineage asyncResultsURI="url" /></dl>);
  //   expect(screen.getByText(/B.1/)).toBeInTheDocument();
  // });

  test('PrettyPairwise components render', () => {
    render(<PrettyPairwiseButton disablePrettyPairwise={false} showPrettyPairwise togglePrettyPairwise={() => {}} />);
    expect(screen.getByText(/Pretty pairwise/)).toBeInTheDocument();
    render(<PrettyPairwiseList geneSeqs={[{gene:{name:'G'}, prettyPairwise:{positionLine:[],refAALine:[],alignedNAsLine:[],mutationLine:[]}}]} />);
    expect(screen.getByText(/Pretty pairwise of/)).toBeInTheDocument();
  });

  test('SDRM components render', () => {
    render(<SDRMButton config={{displaySDRMs:true}} disableSDRMs={false} showSDRMs toggleSDRMs={() => {}} />);
    expect(screen.getByText(/SDRMs/)).toBeInTheDocument();
    render(<dl><SDRMList config={{displaySDRMs:true}} geneSeqs={[{gene:{name:'G'}, sdrms:[{text:'A1'}]}]} /></dl>);
    expect(screen.getByText(/G SDRMs/)).toBeInTheDocument();
  });

  test('Subtype renders', () => {
    render(<dl><Subtype bestMatchingSubtype={{display:'S1', referenceAccession:'V1'}} subtypes={[]} /></dl>);
    expect(screen.getByText(/S1/)).toBeInTheDocument();
  });

  test('ThresholdNomogram renders container', () => {
    render(<ThresholdNomogram cutoffKeyPoints={[]} maxMixtureRate={0.1} minPrevalence={0.1} mixtureRate={0.05} actualMinPrevalence={0.1} />);
    expect(screen.getByTestId('nomogram')).toBeInTheDocument();
  });

  test('SeqSummary renders with default children', () => {
    const config = {
      messages: {},
      geneDisplay: {G: 'GeneG'},
      allGenes: ['G'],
      highlightGenes: [],
      displaySDRMs: true
    };
    const mockMatch = {location: {query: {}}} as any;
    const mockRouter = {push: vi.fn()} as any;
    
    render(
      <SeqSummary
        config={config}
        match={mockMatch}
        router={mockRouter}
        cutoffKeyPoints={[]}
        includeGenes={['G']}
        availableGenes={['G']}
        headless={false}
      />
    );
    expect(screen.getByText('Sequence summary')).toBeInTheDocument();
  });

  test('SeqSummary renders headless mode', () => {
    const config = {geneDisplay: {}, allGenes: [], highlightGenes: []};
    const mockMatch = {location: {query: {}}} as any;
    const mockRouter = {push: vi.fn()} as any;
    
    render(
      <SeqSummary
        config={config}
        match={mockMatch}
        router={mockRouter}
        cutoffKeyPoints={[]}
        includeGenes={[]}
        availableGenes={[]}
        headless={true}
        children={[]}
      />
    );
    expect(screen.queryByText('Sequence summary')).not.toBeInTheDocument();
  });

  test('SeqSummary renders with gene sequences', () => {
    const config = {
      geneDisplay: {G: 'GeneG'},
      allGenes: ['G'],
      highlightGenes: []
    };
    const geneSeq = {
      gene: {name: 'G'},
      mutations: [],
      unsequencedRegions: {size: 0, regions: []}
    };
    const mockMatch = {location: {query: {}}} as any;
    const mockRouter = {push: vi.fn()} as any;
    
    render(
      <SeqSummary
        config={config}
        match={mockMatch}
        router={mockRouter}
        cutoffKeyPoints={[]}
        includeGenes={['G']}
        availableGenes={['G']}
        alignedGeneSequences={[geneSeq]}
        children={[
          <SeqSummaryWrapper.InlineGeneRange key="1" />
        ]}
      />
    );
    expect(screen.getByText('GeneG')).toBeInTheDocument();
  });
});

describe('details of the subtypes', () => {
  const best = {display: 'B (1.2%)', referenceAccession: 'K03455'};
  const subtypes = [
    {
      displayWithoutDistance: 'B', subtype: {displayName: 'B'},
      distancePcnt: '1.2%', referenceAccession: 'K03455',
      referenceCountry: 'France', referenceYear: 1983
    },
    {
      displayWithoutDistance: 'A + G', subtype: {displayName: 'CRF02_AG'},
      distancePcnt: '5.0%', referenceAccession: 'EPI_ISL_1',
      referenceCountry: 'Nigeria', referenceYear: 1999
    }
  ];

  test.each([
    ['subtype', <Subtype bestMatchingSubtype={best} subtypes={subtypes} />],
    ['genotype', (
      <Genotype
       config={{messages: {
         'seqsummary-header-genotype': 'Genotype of HBV',
         'seqsummary-header-genotype-link': '/page/genotype/'
       }}}
       bestMatchingSubtype={best} subtypes={subtypes} />
    )]
  ])('%s: shows the references on demand', (name, element) => {
    const {container} = render(<dl>{element}</dl>);
    expect(container.querySelectorAll('li')).toHaveLength(0);
    const toggle = container.querySelector(`a[href="#toggle-${name}-details"]`);
    fireEvent.click(toggle!);
    const texts = [...container.querySelectorAll('li')]
      .map(li => li.textContent);
    expect(texts).toEqual([
      'K03455: France (1983); B (1.2%); best match',
      'EPI_ISL_1: Nigeria (1999); A + G (CRF02_AG, 5.0%)'
    ]);
    fireEvent.click(toggle!);
    expect(container.querySelectorAll('li')).toHaveLength(0);
  });

  test('links the references of GISAID to GISAID', () => {
    const {container} = render(
      <dl>
        <Genotype
         config={{messages: {}}} bestMatchingSubtype={best}
         subtypes={[...subtypes, {...subtypes[0], subtype: undefined}]} />
      </dl>
    );
    fireEvent.click(container.querySelector('dd a')!);
    expect([...container.querySelectorAll('li a')]
      .map(a => a.getAttribute('href'))).toEqual([
      'https://www.ncbi.nlm.nih.gov/nuccore/K03455',
      'https://www.epicov.org/epi3/',
      'https://www.ncbi.nlm.nih.gov/nuccore/K03455'
    ]);
  });

  test('show nothing without a match', () => {
    const {container} = render(
      <>
        <Subtype bestMatchingSubtype={null} />
        <Genotype config={{messages: {}}} bestMatchingSubtype={null} />
      </>
    );
    expect(container.textContent).toBe('');
  });
});

describe('parts of the summary', () => {
  const config: any = {
    messages: {}, geneDisplay: {PR: 'Protease'}, allGenes: ['PR'],
    highlightGenes: [], displaySDRMs: true, listReadDepthByGene: [],
    outbreakInfo: {lineages: {results: []}},
    seqReadsDefaultParams: {
      minPrevalence: 0.1, minCodonReads: 1, minPositionReads: 1,
      maxMixtureRate: 0.1
    },
    seqReadsMinPrevalenceOptions: [], seqReadsMaxMixtureRate: [],
    seqReadsMinCodonReadsOptions: [], seqReadsMinPositionReadsOptions: []
  };
  const geneSeq = {
    gene: {name: 'PR'}, firstAA: 1, lastAA: 99,
    mutations: [{text: 'L90M', isUnsequenced: false}],
    sdrms: [{text: 'L90M'}],
    unsequencedRegions: {size: 0, regions: []},
    prettyPairwise: {
      positionLine: [], refAALine: [], alignedNAsLine: [], mutationLine: []
    },
    readDepthStats: {median: 5}
  };
  const {
    SDRMs, DownloadConsensus, PrettyPairwise, MultilineGeneRange,
    InlineGeneRange, GeneMutations, PangoLineage, OutbreakInfo,
    MedianReadDepth, MaxMixtureRate: MaxMixture, MinPrevalence: Prevalence,
    MinCodonReads: CodonReads, MinPositionReads: PositionReads,
    ThresholdNomogram: Nomogram, Subtype: SubtypePart, Genotype: GenotypePart
  } = SeqSummaryWrapper;

  test('shows each of them, without a value too', () => {
    const {container} = render(
      <SeqSummary
       config={config} availableGenes={[{name: 'PR'}]}
       allGeneSequenceReads={[geneSeq as any]}
       bestMatchingSubtype={{display: 'B', referenceAccession: 'K03455'}}
       pangolin={{asyncResultsURI: 'url'} as any}>
        <SDRMs /><DownloadConsensus /><PrettyPairwise /><MultilineGeneRange />
        <InlineGeneRange /><GeneMutations /><PangoLineage /><OutbreakInfo />
        <MedianReadDepth /><MaxMixture /><Prevalence /><CodonReads />
        <PositionReads /><Nomogram /><SubtypePart /><GenotypePart />
        {null}
      </SeqSummary>
    );
    const text = container.textContent;
    for (const part of [
      'Consensus sequence', 'Protease mutations', 'PANGO lineage:', 'Subtype:',
      'Genotype:', 'Mutation occurrence threshold:'
    ]) {
      expect(text).toContain(part);
    }
    expect(screen.getByTestId('nomogram')).toBeInTheDocument();
    expect(screen.queryByText(/PR SDRMs/)).toBeNull();
    fireEvent.click(screen.getByText('SDRMs'));
    expect(screen.getByText(/PR SDRMs/)).toBeInTheDocument();
    fireEvent.click(screen.getByText('Pretty pairwise'));
    expect(screen.getByText(/Pretty pairwise of/)).toBeInTheDocument();
  });

  test('takes a single part', () => {
    const {container} = render(
      <SeqSummary
       config={config} headless alignedGeneSequences={[geneSeq as any]}>
        <GeneMutations />
      </SeqSummary>
    );
    expect(container.textContent).toBe('Protease mutations:L90M');
  });
});
