import {type ReactNode} from 'react';
import {Route, Redirect} from 'found';
import lazy from '@hivdb/ui/lazy';
import ConfigContext, {useConfigLoader} from '@hivdb/sierra-ui/config-context';
import type {ConfigOverrides, PackageConfig} from '@hivdb/sierra-ui/sierra-config';
import defaultConfig from './config';
import style from './style.module.scss';

const Forms = lazy(() => import('./forms'));
const PatternReport = lazy(() => import('./report-by-patterns'));
const SequenceReport = lazy(() => import('./report-by-sequences'));

/** Props of {@link Layout} */
interface LayoutProps {
  children?: ReactNode;
  data: {config: PackageConfig};
}

/** Provide the settings to the pages. */
function Layout({children, data: {config}}: LayoutProps) {
  const loadConfig = useConfigLoader(config);
  return <div className={style['sierra-webui']}>
    <ConfigContext.Provider value={loadConfig}>
      {children}
    </ConfigContext.Provider>
  </div>;
}


/** Create the routes of the HCV pages. */
export default function hcvRoutes({
  pathPrefix = 'hcv/',
  config = {}
}: {pathPrefix?: string; config?: ConfigOverrides} = {}) {
  return <Route
   path={pathPrefix}
   data={{config: {...defaultConfig, ...config}}}
   Component={Layout}>
    <Route path="by-patterns/">
      <Route render={({match, props}) => props && (
        <Forms match={match} router={props.router} curAnalysis="pattern-analysis" />
      )} />
      <Route path="report/" Component={PatternReport} />
    </Route>
    <Route path="by-sequences/">
      <Route render={({match, props}) => props && (
        <Forms match={match} router={props.router} curAnalysis="sequence-analysis" />
      )} />
      <Route path="report/" Component={SequenceReport} />
    </Route>
    <Redirect to={({location: {pathname}}) => (
      `${pathname}${pathname.endsWith('/') ? '' : '/'}by-patterns/`
    )} />
    <Redirect
     from="by-mutations/"
     to={({location: {pathname}}) => (
       pathname.replace(/by-mutations\/?$/, 'by-patterns/')
     )} />
  </Route>;
}
