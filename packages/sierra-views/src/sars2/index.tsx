import React from 'react';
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

// The `found` package ships with outdated React type definitions; cast
// Redirect to a generic component to satisfy React 19 typings.

const SeqAnaForms = lazy(() => import('./forms'));
const ReportByPatterns = lazy(() => import('./report-by-patterns'));
const ReportBySequences = lazy(() => import('./report-by-sequences'));
const ReportBySeqReads = lazy(() => import('./report-by-reads'));


/** Provide the settings to the pages. */
function Layout({
  children,
  data: {
    defaultConfig,
    config = {},
    className,
    colors
  }
}: VirusLayoutProps) {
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
 * Build the Found router configuration for SARS-CoV-2 analysis pages.
 *
 * @param options Optional routing and configuration settings.
 * @param options.pathPrefix Base path where the routes are mounted.
 * @param options.defaultForm The default form path to redirect to.
 * @param options.config Additional configuration overrides.
 * @param options.formProps Extra properties passed to the form components.
 * @param options.colors Optional color palette for `CustomColors`.
 * @param options.className Additional class name for the layout root.
 * @returns A `<Route>` element describing the analysis routes.
 */
export default function sars2Routes({
  pathPrefix = "sars2/",
  defaultForm = "by-patterns/",
  config = {},
  formProps,
  colors,
  className
}: VirusRoutesOptions = {}) {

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
    <Redirect to={({location}) => {
      const {pathname} = location;
      return `${pathname}${pathname.endsWith('/') ? '' : '/'}${defaultForm}`;
    }} />
    <Redirect
     from="by-mutations/"
     to={({location}) => {
       const {pathname} = location;
       return pathname.replace(/by-mutations\/?$/, 'by-patterns/');
     }} />
  </Route>;
}
