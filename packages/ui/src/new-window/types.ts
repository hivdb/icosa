/**
 * Type definitions for the new-window component.
 *
 * This component manages popup windows for rendering components in separate browser windows,
 * with bidirectional communication between parent and child windows.
 */

import type React from 'react';
import type {RouteObjectBase, RouteRenderArgs} from 'found';

/** A popup window whose component gets its props from the opener */
export interface PopupWindow<P extends object> extends Window {
  setProps?: (props: P) => void;
}

/**
 * Props for the NewWindowPropsProvider internal component.
 *
 * @internal
 */
export interface NewWindowPropsProviderProps<P extends object> {
  /** Props passed from the route */
  routeProps?: RouteRenderArgs['props'];
  /** Optional props to override route props */
  overrideProps?: Partial<P>;
  /** Component to render in the new window */
  Component: React.ComponentType<P>;
}

/**
 * Props for the NewWindowRoute component.
 */
export interface NewWindowRouteProps<P extends object> extends Pick<
  RouteObjectBase, 'data' | 'getData' | 'defer'
> {
  /** Optional prefix used to build the popup path. */
  pathPrefix?: string;
  /** Props injected into the rendered component inside the popup. */
  overrideProps?: Partial<P>;
  /** Component rendered within the new window route. */
  Component: React.ComponentType<P>;
}

/**
 * Options for the useNewWindow hook.
 */
export interface UseNewWindowOptions {
  /** Name identifier for the popup window */
  name: string;
  /** Callback invoked when the popup window is closed */
  onUnload?: () => void;
  /** Window features string (e.g., 'width=800,height=600') */
  features?: string;
}

/**
 * Return value from the useNewWindow hook.
 */
export interface UseNewWindowResult {
  /** True if this is the parent/opener window */
  isOpener: boolean;
  /** True if this is the child/popup window */
  isChild: boolean;
}
