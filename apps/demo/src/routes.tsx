import {Route} from 'found';

import Layout from '@hivdb/ui/layout';
import Home from './views/home';
import SARS2Routes from '@hivdb/sierra-ui/views/sars2';
import HIVRoutes from '@hivdb/sierra-ui/views/hiv';
import EBVRoutes from '@hivdb/sierra-ui/views/ebv';
import HBVRoutes from '@hivdb/sierra-ui/views/hbv';
import HCVRoutes from '@hivdb/sierra-ui/views/hcv';
import MutAnnotViewerRoutes from '@hivdb/viewers/mut-annot-viewer';
import GenomeViewerRoutes from '@hivdb/viewers/genome-viewer';
import NGS2CodFreqDev from './views/ngs2codfreq-dev';
import MarkdownDebugger from './views/markdown-debugger';
import MarkdownDebugger2 from './views/markdown-debugger2';
import SelectDebugger from './views/select-debugger';
import DebugRefDataLoader from '@hivdb/sierra-ui/debug-ref-data-loader';
import SeqReadsThresholdNomogramDebugger from
  './views/seqreads-threshold-nomogram-debugger';
import ProteinViewerDev from './views/protein-viewer-dev';
import asiEditorRoutes from './views/asi-editor';
import config from '@hivdb/sierra-ui/config';

/**
 * Application route tree.
 *
 * @returns JSX elements describing all application routes.
 */
const routes = (
  <Route path="/">
    <Route Component={Layout}>
      <Route Component={Home} />
      <Route Component={NGS2CodFreqDev} path="ngs2codfreq" />
      <Route Component={ProteinViewerDev} path="protein-viewer" />
      <Route Component={MarkdownDebugger} path="markdown-debugger" />
      <Route Component={MarkdownDebugger2} path="markdown-debugger2" />
      <Route Component={SelectDebugger} path="select-debugger" />
      <Route
       Component={SeqReadsThresholdNomogramDebugger}
       path="seqreads-threshold-nomogram-debugger" />
      {SARS2Routes({
        config: {refDataLoader: DebugRefDataLoader}
      })}
      {HIVRoutes({
        config: {refDataLoader: DebugRefDataLoader}
      })}
      {HIVRoutes({
        defaultForm: 'by-sequences/',
        pathPrefix: 'hivca/',
        config: {
          configFromURL: (
            'https://s3-us-west-2.amazonaws.com/cms.hivdb.org/localhost/' +
            'pages/sierra-hivca.json'
          ),
          refDataLoader: DebugRefDataLoader
        }
      })}
      {HIVRoutes({
        pathPrefix: 'hivseq/',
        config: {
          configFromURL: (
            'https://s3-us-west-2.amazonaws.com/cms.hivdb.org/localhost/' +
            'pages/sierra-hivseq.json'
          ),
          refDataLoader: DebugRefDataLoader
        }
      })}
      {HIVRoutes({
        pathPrefix: 'hivalg/',
        config: {
          configFromURL: (
            'https://s3-us-west-2.amazonaws.com/cms.hivdb.org/localhost/' +
            'pages/sierra-hivalg.json'
          ),
          refDataLoader: DebugRefDataLoader
        }
      })}
      {HIVRoutes({
        pathPrefix: 'hiv2/',
        config: {
          graphqlURI: 'http://localhost:8111/sierra/rest/hiv2/graphql',
          configFromURL: (
            'https://s3-us-west-2.amazonaws.com/cms.hivdb.org/localhost/' +
            'pages/sierra-hiv2.json'
          ),
          refDataLoader: DebugRefDataLoader
        }
      })}
      {EBVRoutes({
        config: {refDataLoader: DebugRefDataLoader}
      })}
      {HBVRoutes()}
      {HCVRoutes()}
      {MutAnnotViewerRoutes(config.mutAnnotViewer)}
      {GenomeViewerRoutes(config.genomeViewer)}
    </Route>
    {asiEditorRoutes}
  </Route>
);

export default routes;
