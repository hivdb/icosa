import {Suspense, lazy, type ReactNode} from 'react';
import {Route, Redirect} from 'found';
import Loader from '../../components/loader';
import ConfigContext, {useConfigLoader} from '../../utils/config-context';
import defaultConfig from './config';
import style from './style.module.scss';

const Forms = lazy(() => import('./forms'));
const PatternReport = lazy(() => import('./report-by-patterns'));
const SequenceReport = lazy(() => import('./report-by-sequences'));

interface LayoutProps {
  children?: ReactNode;
  data: {config: Record<string, unknown>};
}

function Layout({children, data: {config}}: LayoutProps) {
  const loadConfig = useConfigLoader(config);
  return <Suspense fallback={<Loader />}>
    <div className={style['sierra-webui']}>
      <ConfigContext.Provider value={loadConfig}>
        {children}
      </ConfigContext.Provider>
    </div>
  </Suspense>;
}


export default function hcvRoutes({
  pathPrefix = 'hcv/',
  config = {}
}: {pathPrefix?: string; config?: Record<string, unknown>} = {}) {
  return <Route
   path={pathPrefix}
   data={{config: {...defaultConfig, ...config}}}
   Component={Layout}>
    <Route path="by-patterns/">
      <Route render={({props}: any) => <Forms {...props} curAnalysis="pattern-analysis" />} />
      <Route path="report/" Component={PatternReport} />
    </Route>
    <Route path="by-sequences/">
      <Route render={({props}: any) => <Forms {...props} curAnalysis="sequence-analysis" />} />
      <Route path="report/" Component={SequenceReport} />
    </Route>
    <Redirect to={({location: {pathname}}: any) => (
      `${pathname}${pathname.endsWith('/') ? '' : '/'}by-patterns/`
    )} />
    <Redirect
     from="by-mutations/"
     to={({location: {pathname}}: any) => (
       pathname.replace(/by-mutations\/?$/, 'by-patterns/')
     )} />
  </Route>;
}
