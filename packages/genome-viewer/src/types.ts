/**
 * Type definitions for genome viewer components.
 */

import type {
  Domain,
  Position,
  PositionGroup,
  Preset
} from '@hivdb/markdown/genome-map/types';

/**
 * Summary information for a genome viewer preset.
 */
export interface PresetSummary {
  name: string;
  label: React.ReactNode;
}

/** A genome map, together with the list of all maps */
export type PresetWithIndex = Preset & {presets: PresetSummary[]};

/** Get the function which loads a map. */
export type MakePresetLoader = (name: string) => () => Promise<PresetWithIndex>;

/** Props for the GenomeViewer component. */
export interface GenomeViewerProps {
  makePresetLoader: MakePresetLoader;
  /** Name of the map. */
  name: string;
}

/** Props for the PresetIndex component. */
export interface PresetIndexProps {
  indexLoader: () => Promise<{presets: PresetSummary[]}>;
}

/**
 * Props for the GenomeViewerRoutes component.
 */
export interface GenomeViewerRoutesProps extends PresetIndexProps {
  pathPrefix?: string;
  makePresetLoader: MakePresetLoader;
  colors?: Record<string, string>;
  className?: string;
}

export type {
  Region,
  Regions,
  Position,
  Domain,
  PositionAxis,
  PositionGroup
} from '@hivdb/markdown/genome-map/types';

/** List of {@link Position} annotations. */
export type Positions = Position[];

/** List of {@link Domain} entries. */
export type Domains = Domain[];

/** List of {@link PositionGroup} entries. */
export type PositionGroups = PositionGroup[];
