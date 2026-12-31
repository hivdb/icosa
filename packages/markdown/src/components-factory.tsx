import React from 'react';

import { RefDefinition, RefLink } from '@hivdb/ui/references';
import Collapsable from '@hivdb/ui/collapsable';
import MarkdownLink from './link';
import { BadMacroNode } from './macro-plugin';
import { StaticRefsNode } from './references';
import TableNodeWrapper from './macro-table';
import GenomeMapNodeWrapper from './macro-genome-map';
import TOCNodeWrapper from './macro-toc';
import MdHeadingTagFactory from './heading-tags-factory';
import ImageFactory from './image-factory';
import { withMacroRawProps } from './vendor/remark-macro';

import type {Preset} from './genome-map/types';
import type {ExtraProps} from 'react-markdown';
import type {MarkdownTablePreset, MarkdownRendererProps, MarkdownComponentsMap} from './types';

/** The references must not store the syntax tree node of react-markdown */
function MdRefLink({
  node: _node, ...props
}: React.ComponentProps<typeof RefLink> & ExtraProps) {
  return <RefLink {...props} />;
}

/** See {@link MdRefLink} */
function MdRefDefinition({
  node: _node, ...props
}: React.ComponentProps<typeof RefDefinition> & ExtraProps) {
  return <RefDefinition {...props} />;
}

/** Options of {@link buildMarkdownComponents} */
export interface BuildComponentsOptions {
  inline: boolean;
  imagePrefix: string;
  noHeadingStyle: boolean;
  disableHeadingTagAnchor: boolean;
  tocClassName?: string;
  tables: Record<string, MarkdownTablePreset>;
  mdProps: MarkdownRendererProps;
  cmsPrefix?: string;
  genomeMaps?: Record<string, Preset>;
  addComponents?: MarkdownComponentsMap;
}

/**
 * Build the components mapping for react-markdown consistently in one place.
 *
 * This keeps the main Markdown component small, and makes it easy to evolve
 * the element overrides without touching core rendering.
 */
export function buildMarkdownComponents({
  inline,
  imagePrefix,
  noHeadingStyle,
  disableHeadingTagAnchor,
  tocClassName,
  tables,
  mdProps,
  cmsPrefix,
  genomeMaps,
  addComponents = {}
}: BuildComponentsOptions): MarkdownComponentsMap {
  // Table cells are Markdown too, with the same components
  const cellProps: MarkdownRendererProps = {...mdProps};
  const generalComponents: MarkdownComponentsMap = {
    a: MarkdownLink,
    img: ImageFactory({ imagePrefix }),
    'macro-bad-macro-node': withMacroRawProps(BadMacroNode),
    'macro-static-refs-node': withMacroRawProps(StaticRefsNode),
    'macro-table-node': withMacroRawProps(TableNodeWrapper({ tables, mdProps: cellProps, cmsPrefix })),
    'macro-genome-map-node': withMacroRawProps(GenomeMapNodeWrapper({ genomeMaps: genomeMaps ?? {} })),
    'macro-toc-node': withMacroRawProps(TOCNodeWrapper({ className: tocClassName })),
    // Custom element for footnote references handled via reference context
    'ref-link': MdRefLink,
    'ref-definition': MdRefDefinition,
    ...(noHeadingStyle
      ? {}
      : {
          // Return the heading component directly so section grouping
          // in rehype-sectionize can detect HeadingTag elements reliably.
          h1: MdHeadingTagFactory(1, disableHeadingTagAnchor),
          h2: MdHeadingTagFactory(2, disableHeadingTagAnchor),
          h3: MdHeadingTagFactory(3, disableHeadingTagAnchor),
          h4: MdHeadingTagFactory(4, disableHeadingTagAnchor),
          h5: MdHeadingTagFactory(5, disableHeadingTagAnchor),
          h6: MdHeadingTagFactory(6, disableHeadingTagAnchor)
        }),
    ...addComponents
  };
  cellProps.components = generalComponents;

  return {
    ...generalComponents,
    // Map custom md-section tag produced by rehype-sectionize to our
    // Collapsable.Section React component.
    'md-section': ({ level, children }: {level: number; children?: React.ReactNode}) => (
      <Collapsable.Section level={level}>{children}</Collapsable.Section>
    ),
    ...(inline ? { p: ({ children }: {children?: React.ReactNode}) => <>{children}</> } : null)
  };
}

export default buildMarkdownComponents;
