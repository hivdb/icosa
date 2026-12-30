/**
 * Type definitions for genome viewer components.
 */

import type {DropdownOption} from '@hivdb/ui/dropdown';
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

/**
 * Props for the PresetSelection component.
 */
export interface PresetSelectionProps {
  className?: string;
  options: DropdownOption[];
  as?:
    | keyof React.JSX.IntrinsicElements
    | React.ComponentType<React.PropsWithChildren<{className?: string}>>;
}

/**
 * Props for the GenomeViewer component.
 */
export interface GenomeViewerProps {
  options: DropdownOption[];
  preset: Preset;
}

/**
 * Props for the GenomeViewerLoader component.
 */
export interface GenomeViewerLoaderProps {
  presetLoader: () => Promise<Preset & {presets: {name: string; label: React.ReactNode}[]}>;
}

/**
 * Props for the GenomeViewerRoutes component.
 */
export interface GenomeViewerRoutesProps {
  pathPrefix?: string;
  indexLoader: () => Promise<{presets: PresetSummary[]}>;
  makePresetLoader: (name: string) => GenomeViewerLoaderProps['presetLoader'];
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
