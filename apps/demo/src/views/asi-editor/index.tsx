import {Route} from 'found';
import ASIFace from '@hivdb/asiface/asiface';
import JSONExtender from '@hivdb/asiface/json-extender';

import config from './config';

/**
 * Routes of the ASI editor. It fills the window, so it has no page layout.
 */
export default (
  <>
    <Route path="asi-editor/" render={() => <ASIFace config={config} />} />
    <Route
     path="json-extender/"
     render={() => <JSONExtender config={config} />} />
  </>
);
