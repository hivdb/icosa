import React from 'react';
import {Route} from 'found';
import {useMountedCallback} from '@hivdb/hooks/use-mounted';
import type {RouteRenderArgs} from 'found';
import type {
  PopupWindow,
  NewWindowPropsProviderProps,
  NewWindowRouteProps,
  UseNewWindowOptions,
  UseNewWindowResult
} from './types';

const READY_EVENT = '_newwindowready';

/**
 * Render `Component` in the new window as soon as the page that opened it has
 * sent the props
 */
function NewWindowPropsProvider<P extends object>({
  routeProps,
  overrideProps,
  Component
}: NewWindowPropsProviderProps<P>) {
  const touched = React.useRef(false);
  const [props, setProps] = React.useState<P>();
  // expose a setter to the child window
  (window as PopupWindow<P>).setProps = useMountedCallback((p: P) => {
    touched.current = true;
    setProps(p);
  }, [setProps]);
  React.useEffect(() => {
    window.dispatchEvent(new Event(READY_EVENT));
  }, []);

  // The props are complete once the opener has sent them
  const allProps = {...routeProps, ...props, ...overrideProps} as P;
  return <>{touched.current ? <Component {...allProps} /> : null}</>;
}

/**
 * Route wrapper that opens the target component in a separate browser window.
 *
 * The route path is automatically suffixed with `popup/` and the rendered
 * component receives its props via the {@link NewWindowPropsProvider}.
 */
export class NewWindowRoute<P extends object> extends Route {
  declare readonly props: NewWindowRouteProps<P>;

  // `found` creates JSX routes with `new Type(props)` and reads their fields,
  // so this must be a class. A function component would never be matched.
  constructor({
    pathPrefix,
    overrideProps,
    Component,
    ...props
  }: NewWindowRouteProps<P>) {
    const path = pathPrefix ?
      pathPrefix.replace(/\/*$/, '/') + 'popup/' :
      'popup/';
    super({
      ...props,
      path,
      render: ({props: routeProps}: RouteRenderArgs) => (
        <NewWindowPropsProvider
          routeProps={routeProps}
          overrideProps={overrideProps}
          Component={Component}
        />
      )
    });
  }
}

/**
 * Hook of a page that shows a part of it in a window of its own.
 *
 * The window is opened with the first render and shows the {@link
 * NewWindowRoute} below the current path. It is closed when the component is
 * removed.
 *
 * @param props - Props for the component of the route. Changes are passed on.
 * @param options - Name of the window, its features, and what to do when it is
 *   closed.
 */
export function useNewWindow<P extends object>(
  props: P,
  {name, onUnload, features}: UseNewWindowOptions
): UseNewWindowResult {
  const childWindowRef = React.useRef<PopupWindow<P> | null>(null);
  const isChild = window.name === name;

  if (!isChild && !childWindowRef.current) {
    const to = window.location.pathname.replace(/\/*$/, '/') + 'popup/';
    childWindowRef.current = window.open(to, name, features);
  }

  React.useEffect(() => {
    return isChild ? undefined : () => childWindowRef.current?.close();
  }, [isChild]);

  const handleClose = React.useCallback(() => {
    onUnload && onUnload();
  }, [onUnload]);

  React.useEffect(() => {
    if (!isChild && childWindowRef.current) {
      const childWin = childWindowRef.current;
      if (childWin.setProps) {
        childWin.setProps(props);
      }

      const handleReady = () => childWin.setProps?.(props);
      childWin.addEventListener(READY_EVENT, handleReady, false);
      childWin.addEventListener('beforeunload', handleClose, false);

      const closeCheckerInterval = setInterval(
        () => childWin.closed && handleClose(),
        50
      );

      return () => {
        childWin.removeEventListener(READY_EVENT, handleReady, false);
        childWin.removeEventListener('beforeunload', handleClose, false);
        clearInterval(closeCheckerInterval);
      };
    }
    return undefined;
  }, [props, isChild, name, features, handleClose]);

  return {
    isOpener: !isChild,
    isChild
  };
}

export type {
  PopupWindow,
  NewWindowPropsProviderProps,
  NewWindowRouteProps,
  UseNewWindowOptions,
  UseNewWindowResult
} from './types';
