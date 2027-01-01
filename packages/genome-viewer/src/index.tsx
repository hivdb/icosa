import {Route, RouteRenderArgs} from 'found';
import makeClassNames from 'classnames';
import lazy from '@hivdb/ui/lazy';

import CustomColors from '@hivdb/ui/custom-colors';
import type {CustomColorsProps} from '@hivdb/ui/custom-colors';
import type {GenomeViewerRoutesProps} from './types';
import style from './style.module.scss';

const PresetIndex = lazy(() => import('./preset-index'));
const GenomeViewer = lazy(() => import('./viewer'));

/**
 * Defines Found routes and lazy-loaded components for the genome viewer.
 *
 * The root route fetches available presets while the `:name/` route
 * loads a specific preset on demand. All children are wrapped with a
 * suspense boundary and optional custom colors.
 */
export default function GenomeViewerRoutes({
  pathPrefix = 'genome-viewer/',
  indexLoader,
  makePresetLoader,
  colors,
  className
}: GenomeViewerRoutesProps) {
  const wrapperClassName = makeClassNames(style['genome-viewer'], className);

  return (
    <Route path={pathPrefix} Component={wrapper}>
      <Route render={() => <PresetIndex indexLoader={indexLoader} />} />
        <Route
          path=":name/"
          render={({props, match}: RouteRenderArgs) => {
            if (!props) {
              return null;
            }
            return (
              <GenomeViewer
                makePresetLoader={makePresetLoader}
                name={match.params.name}
              />
            );
          }}
        />
    </Route>
  );

  /**
   * Wrapper component that provides color overrides and a suspense fallback.
   */
  function wrapper(props: CustomColorsProps) {
    return (
      <CustomColors
        {...props}
        className={wrapperClassName}
        colors={colors}
      />
    );
  }
}

