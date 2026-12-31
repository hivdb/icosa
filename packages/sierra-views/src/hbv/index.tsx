import React, {ReactElement} from 'react';
import {Route, Redirect} from 'found';
import makeClassNames from 'classnames';
import lazy from '@hivdb/ui/lazy';

import style from './style.module.scss';
import defaultConfig from './config';

import ConfigContext, {
  useConfigLoader
} from '@hivdb/sierra-ui/config-context';
import type {VirusLayoutProps, VirusRoutesOptions} from '../types';
import CustomColors from '@hivdb/ui/custom-colors';

const SeqAnaForms = lazy(() => import('./forms'));
const ReportByPatterns = lazy(() => import('./report-by-patterns'));
const ReportBySequences = lazy(() => import('./report-by-sequences'));
const ReportBySeqReads = lazy(() => import('./report-by-reads'));

/**
 * Layout component wrapping HBV views with configuration and styles.
 *
 * @param props - {@link VirusLayoutProps} to configure the layout.
 * @returns Rendered layout container.
 */
function Layout({
  children,
  data: {defaultConfig, config, className, colors}
}: VirusLayoutProps): ReactElement {
  const combinedConfig = React.useMemo(
    () => ({...defaultConfig, ...config}),
    [defaultConfig, config]
  );
  const configContextLoader = useConfigLoader(combinedConfig);
  const layoutClassName = makeClassNames(style['sierra-webui'], className);
  return <CustomColors className={layoutClassName} colors={colors}>
    <ConfigContext.Provider value={configContextLoader}>
      {children}
    </ConfigContext.Provider>
  </CustomColors>;
}

/**
 * Generate the HBV route subtree.
 *
 * @param options - {@link VirusRoutesOptions} for path and configuration.
 * @returns A {@link Route} element describing HBV routes.
 */
export default function hbvRoutes({
  pathPrefix = 'hbv/',
  defaultForm = 'by-patterns/',
  config = {},
  formProps,
  colors,
  className
}: VirusRoutesOptions = {}): ReactElement {
  return <Route
   path={pathPrefix}
   data={{defaultConfig, config, className, colors}}
   Component={Layout}>
    <Route path="by-patterns/">
      <Route render={({match, props}) => props && (
        <SeqAnaForms
         match={match}
         router={props.router}
         {...formProps}
         curAnalysis="pattern-analysis" />
      )}/>
      <Route path="report/" Component={ReportByPatterns} />
    </Route>
    <Route path="by-sequences/">
      <Route render={({match, props}) => props && (
        <SeqAnaForms
         match={match}
         router={props.router}
         {...formProps}
         curAnalysis="sequence-analysis" />
      )}/>
      <Route path="report/" Component={ReportBySequences} />
    </Route>
    <Route path="by-reads/">
      <Route render={({match, props}) => props && (
        <SeqAnaForms
         match={match}
         router={props.router}
         {...formProps}
         curAnalysis="seqreads-analysis" />
      )}/>
      <Route path="report/" Component={ReportBySeqReads} />
    </Route>
    <Route
     path="ngs2codfreq/"
     render={({match, props}) => props && (
       <SeqAnaForms
        match={match}
        router={props.router}
        {...formProps}
        curAnalysis="ngs2codfreq" />
     )} />
    <Redirect to={({location: {pathname}}) => (
      `${pathname}${pathname.endsWith('/') ? '' : '/'}${defaultForm}`
    )} />
    <Redirect
     from="by-mutations/"
     to={({location: {pathname}}) => (
       pathname.replace(/by-mutations\/?$/, 'by-patterns/')
     )} />
  </Route>;
}

