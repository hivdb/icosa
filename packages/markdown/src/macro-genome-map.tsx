import React from 'react';

import macroPlugin from './macro-plugin';
import type {MacroProps} from './vendor/remark-macro/types';
import GenomeMap from './genome-map';
import type {Preset} from './genome-map/types';

/**
 * Build an AST node descriptor for the `genomemap` macro.
 *
 * @param content - Macro content containing the name of the genome map.
 * @param props - Additional properties to pass to the GenomeMap component.
 * @returns Node descriptor consumed by the macro plugin.
 */
export function genomemapMacro(content: string, props: MacroProps) {
  return {
    type: 'GenomeMapNode',
    mapName: content.trim(),
    props
  };
}

macroPlugin.addMacro('genomemap', genomemapMacro);

/** Options of {@link GenomeMapNodeWrapper} */
interface GenomeMapNodeWrapperProps {
  /** Mapping of genome map name to preset configuration. */
  genomeMaps: Record<string, Preset>;
}

/** The fields of a node that {@link genomemapMacro} has created */
interface GenomeMapNodeProps {
  /** Name of the genome map preset. */
  mapName: string;
  /** Arbitrary props passed from the markdown macro. */
  props: Omit<React.ComponentProps<typeof GenomeMap>, 'preset'>;
}

/**
 * Wraps a genome map node returned from markdown macros.
 * It renders a GenomeMap component when the preset exists
 * otherwise an error message is shown.
 */
export default function GenomeMapNodeWrapper({genomeMaps}: GenomeMapNodeWrapperProps) {
  return ({mapName, props}: GenomeMapNodeProps) => {
    if (mapName in genomeMaps) {
      const preset = genomeMaps[mapName];
      return <GenomeMap {...props} preset={preset} />;
    }
    return <div>
      <strong>Error</strong>: genome-map data of {mapName} is not found.
    </div>;
  };
}

