import type {CurrentSelected, Pattern} from '../analysis-types';

export type {CurrentSelected, Pattern};

/**
 * Props for the PatternLoader component.
 */
export interface PatternLoaderProps {
  /**
   * Render prop function that receives patterns, loading state, and current selection.
   */
  children: (args: {
    patterns: Pattern[];
    isPending: boolean;
    currentSelected: CurrentSelected;
  }) => React.ReactElement;

  /**
   * Whether to lazy load patterns based on URL query parameters.
   */
  lazyLoad: boolean;
}
