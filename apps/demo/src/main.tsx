import {createRoot} from 'react-dom/client';
import {
  BrowserProtocol,
  queryMiddleware
} from 'farce';
import {
  createFarceRouter,
  createRender,
  makeRouteConfig,
  resolver
} from 'found';

import 'typeface-source-sans-pro';

import {setSiteTitle} from '@hivdb/hooks/set-title';
import routes from './routes';
import './index.scss';

// The name that the version before the upgrade always used, see e2e
setSiteTitle('Stanford Coronavirus Antiviral & Resistance Database (CoVDB)');

const Router = createFarceRouter({
  historyProtocol: new BrowserProtocol(),
  historyMiddlewares: [queryMiddleware],
  routeConfig: makeRouteConfig(routes),
  render: createRender({})
});

/**
 * Be aware of the double rendering side effect caused by StrictMode:
 * https://bit.ly/35g6Fip
 *
 * In a nutshell, the double rendering behavior only happens under
 * development mode. You can temprarily disable the StrictMode to
 * ensure it's the cause of your problem. However, StrictMode helps
 * us locate problems. Don't disable it permanently!
 *
 */
const container = document.getElementById('root') as HTMLElement;
const root = createRoot(container);
root.render(<Router resolver={resolver} />);
