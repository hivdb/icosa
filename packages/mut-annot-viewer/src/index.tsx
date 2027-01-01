import React from 'react';
import {Route} from 'found';
import type {RouteRenderArgs} from 'found';
import makeClassNames from 'classnames';
import lazy from '@hivdb/ui/lazy';
import type {MutAnnotViewerRoutesOptions} from './types';

import CustomColors from '@hivdb/ui/custom-colors';
import type {CustomColorsProps} from '@hivdb/ui/custom-colors';
import {NewWindowRoute} from '@hivdb/ui/new-window';

import style from './style.module.scss';

const PresetSelection = lazy(() => import('@hivdb/ui/preset-selection'));
const MutAnnotViewer = lazy(() => import('./viewer'));
const ViewerFooter = lazy(() => import('./components/viewer-footer'));

/**
 * Generate the route configuration for mutation annotation viewer.
 *
 * @param options - Configuration options such as presets and colors.
 * @returns A {@link Route} element tree used by `found` router.
 */
export default function mutAnnotViewerRoutes({
  pathPrefix = 'mut-annot-viewer/',
  presets = [],
  colors,
  className,
  refDataLoader
}: MutAnnotViewerRoutesOptions = {}): React.ReactElement {
  const wrapperClassName = makeClassNames(style['mut-annot-viewer'], className);

  const presetOptions = presets.map(({name, display}) => ({
    value: name,
    label: display
  }));

  return (
    <Route path={pathPrefix} Component={wrapper}>
      <Route
        render={({props}: RouteRenderArgs) => props ? (
          <PresetSelection
            placeholder="Choose a gene to view..."
            options={presetOptions}
          />
        ) : null}
      />
      {presets.map(({name, ...preset}, idx) => (
        <Route
          key={idx}
          path={`${name}/`}
          render={({props, match}: RouteRenderArgs) => props ? (
            <MutAnnotViewer
              {...props}
              match={match}
              preset={{name, ...preset}}
              refDataLoader={refDataLoader}
            />
          ) : null}
        />
      ))}
      {presets.map(({name}, idx) => (
        <NewWindowRoute
          key={idx}
          pathPrefix={`${name}`}
          overrideProps={{refDataLoader}}
          Component={ViewerFooter}
        />
      ))}
    </Route>
  );

  /**
   * Top-level wrapper applied to all routes ensuring required context providers
   * are in place while data is lazily loaded.
   */
  function wrapper(props: CustomColorsProps): React.ReactElement {
    return (
      <CustomColors {...props} className={wrapperClassName} colors={colors} />
    );
  }
}
