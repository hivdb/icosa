import React, {useState} from 'react';
import classNames from 'classnames';
import {Tab, Tabs, TabList, TabPanel} from 'react-tabs';

import {H3} from '@hivdb/ui/heading-tags';
import CheckboxInput from '@hivdb/ui/checkbox-input';
import GenomeMap from '@hivdb/markdown/genome-map';
import verticalTabsStyle, {useToggleTabs} from '@hivdb/ui/vertical-tabs-style';
import ConfigContext from '../../config-context';
import createPersistedReducer from '@hivdb/hooks/use-persisted-reducer';

import ReportSection from '../report-section';
import type {
  MutationViewerProps,
  MutationViewerLoaderProps,
  ExtendedPreset
} from './types';

import {
  getUnsequencedRegions,
  getGenomeMapPositions,
  getCoverages
} from './funcs';
import style from './style.module.scss';

const useViewReducer = createPersistedReducer<
  NonNullable<MutationViewerProps['defaultView']>, React.ChangeEvent
>(
  '--sierra-report-genome-map-view-opt'
);


/**
 * Render genome mutation maps with optional collapse/expansion.
 *
 * @param props - {@link MutationViewerProps} properties controlling display
 * @returns Rendered mutation viewer section
 */
export function MutationViewer({
  title = 'Mutation map',
  children,
  defaultView = 'collapse',
  hideViewToggler = false,
  viewCheckboxLabel = 'Collapse mutation maps',
  strain,
  output,
  noUnseqRegions = false,
  defaultPresetIndex = 0,
  regionPresets,
  allGeneSeqs,
  coverages,
  coverageUpperLimit,
  highlightUnusualMutation = true,
  highlightDRM = true
}: MutationViewerProps) {
  const {presets: origPresets, genes} = regionPresets;
  const [lastSelectedIndex, setSelectedIndex] = useState(defaultPresetIndex);
  const [view, toggleView] = useViewReducer(
    v => v === 'expansion' ? 'collapse' : 'expansion',
    defaultView
  );
  const presets = React.useMemo(
    () =>
      origPresets.filter(
        (
          { strainOnly }: { strainOnly?: string[] }
        ) => !strainOnly || strainOnly.includes(strain ?? '')
      ),
    [origPresets, strain]
  );


  const payloads: ExtendedPreset[] = React.useMemo(
    () =>
      presets.map(({
        name: curName,
        highlightGenes,
        preset: { minHeight, regions, ...otherPreset }
      }) => {
        const presetPosStart = Math.min(
          ...regions.map(({ posStart }: { posStart: number }) => posStart)
        );
        const presetPosEnd = Math.max(
          ...regions.map(({ posEnd }: { posEnd: number }) => posEnd)
        );
        const unseqRegions = noUnseqRegions
          ? []
            : getUnsequencedRegions({
              strain: strain ?? '',
              allGeneSeqs,
              geneDefs: genes,
              knownRegions: regions,
              minPos: presetPosStart,
              maxPos: presetPosEnd
            });
        const positions = getGenomeMapPositions({
          strain: strain ?? '',
          allGeneSeqs,
          geneDefs: genes,
          highlightGenes: highlightGenes ?? [],
          highlightUnusualMutation,
          highlightDRM,
          minPos: presetPosStart,
          maxPos: presetPosEnd
        });
        const unseqPosCount = unseqRegions.reduce(
          (
            acc: number,
            { posStart, posEnd }: { posStart: number; posEnd: number }
          ) =>
            posStart <= presetPosEnd && posEnd >= presetPosStart
              ? acc + 1 + Math.min(posEnd, presetPosEnd) - Math.max(posStart, presetPosStart)
              : acc,
          0
        );
        return {
          name: curName,
          label: '',
          hasCoverage: noUnseqRegions
            ? positions.some(
                ({ pos }: { pos: number }) => pos >= presetPosStart && pos <= presetPosEnd
              )
            : unseqPosCount < 1 + presetPosEnd - presetPosStart,
          ...otherPreset,
          regions: [...regions, ...unseqRegions],
          height: minHeight,
          positionGroups: [
            {
              name: 'NA',
              label: '',
              positions
            }
          ],
          coverages: getCoverages({
            strain: strain ?? '',
            coverages,
            geneDefs: genes,
            minPos: presetPosStart,
            maxPos: presetPosEnd,
            coverageUpperLimit
          })
        };
      }),
    [
      strain,
      allGeneSeqs,
      coverageUpperLimit,
      coverages,
      genes,
      noUnseqRegions,
      presets,
      highlightUnusualMutation,
      highlightDRM
    ]
  );

  // Another strain may have fewer presets
  const selectedIndex = lastSelectedIndex < payloads.length ?
    lastSelectedIndex : 0;

  const showAll = React.useMemo(
    () => payloads.every(({ hasCoverage }: { hasCoverage: boolean }) => !hasCoverage),
    [payloads]
  );

  React.useEffect(
    () => {
      if (!showAll && !payloads[selectedIndex].hasCoverage) {
        setSelectedIndex(
          payloads.findIndex(({ hasCoverage }: { hasCoverage: boolean }) => hasCoverage)
        );
      }
    },
    [showAll, payloads, selectedIndex]
  );

  const [tabsExpanded, togglerNode, resetExpansion] = useToggleTabs();

  const handleSelect = React.useCallback(
    (idx: number) => {
      resetExpansion();
      setSelectedIndex(idx);
    },
    [resetExpansion, setSelectedIndex]
  );

  return (
    <ReportSection
     title={title}
     titleAnnotation={output === 'printable' || hideViewToggler ?
       null :
       <CheckboxInput
        id="genome-map-view"
        name="genome-map-view"
        className={style['genome-map-view-checkbox']}
        value="collapse"
        onChange={toggleView}
        checked={view === 'collapse'}>
         {viewCheckboxLabel}
       </CheckboxInput>}
    >
      {output !== 'printable' && view === 'collapse' ?
        <Tabs
         data-tabs-expanded={tabsExpanded}
         className={classNames(
           style['sierra-genome-map-tabs'],
           verticalTabsStyle['vertical-tabs']
         )}
         onSelect={handleSelect}
         selectedIndex={selectedIndex}>
          <TabList>
            {presets.map((
              {name, label}: {name: string; label: string},
              idx: number
            ) => (
              <Tab
               data-hide={!showAll && !payloads[idx].hasCoverage}
               key={`tab-${name}`}>
                {label && label !== name ? `${label} (${name})` : name}
              </Tab>
            ))}
          </TabList>
          {togglerNode}
          {payloads.map((payload: ExtendedPreset) => (
            <TabPanel
             data-hide={!showAll && !payload.hasCoverage}
             key={`tabpanel-${payload.name}`}>
              <GenomeMap
               key={`genome-map-${payload.name}`}
               preset={payload}
               className={style['sierra-genome-map']} />
            </TabPanel>
          ))}
        </Tabs> :
        presets.map(
          (
            {name, label}: {name: string; label: string},
            idx: number
          ) => (
          <section
           key={`section=${name}`}
           data-hide={!showAll && !payloads[idx].hasCoverage}
           className={style['genome-map-expanded']}>
            <H3 disableAnchor>
              {label && label !== name ? `${label} (${name})` : name}
            </H3>
            <GenomeMap
             key={`genome-map-${name}`}
             preset={payloads[idx]}
             className={style['sierra-genome-map']} />
          </section>
        ))}
      {children}
    </ReportSection>
  );
}


/**
 * Loader component that injects configuration context into MutationViewer.
 *
 * @param props - {@link MutationViewerProps} without context-supplied fields
 * @returns MutationViewer component wrapped with context values
 */
export default function MutationViewerLoader(props: MutationViewerLoaderProps) {

  return <ConfigContext.Consumer>
    {({
      regionPresets,
      hideMutationViewToggler: hideViewToggler,
      highlightUnusualMutation,
      highlightDRM
    }) => (
      <MutationViewer
       {...props}
       {...{
         regionPresets,
         hideViewToggler,
         highlightUnusualMutation,
         highlightDRM
       }} />
    )}
  </ConfigContext.Consumer>;
}
