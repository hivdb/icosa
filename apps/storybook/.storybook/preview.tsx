import React from 'react';
import type {Decorator, Preview} from '@storybook/react-vite';
import {MemoryProtocol, queryMiddleware} from 'farce';
import {
  createFarceRouter,
  createRender,
  makeRouteConfig,
  resolver,
  Route
} from 'found';

import 'typeface-source-sans-pro';
import './preview.scss';

const StoryContext = React.createContext<React.ReactNode>(null);

/** Every address shows the story, so links in it can be followed */
function StoryPage() {
  return <>{React.useContext(StoryContext)}</>;
}

/** Links and some hooks of the components need a router */
function StoryRouter({children}: {children: React.ReactNode}) {
  const [Router] = React.useState(() => createFarceRouter({
    historyProtocol: new MemoryProtocol('/'),
    historyMiddlewares: [queryMiddleware],
    routeConfig: makeRouteConfig(<Route path="/:path*" Component={StoryPage} />),
    render: createRender({})
  }));
  return (
    <StoryContext.Provider value={children}>
      <Router resolver={resolver} />
    </StoryContext.Provider>
  );
}

const withRouter: Decorator = Story => <StoryRouter><Story /></StoryRouter>;

const preview: Preview = {
  tags: ['autodocs'],
  decorators: [withRouter],
  parameters: {
    options: {
      storySort: {order: ['UI', 'Sierra', 'Viewers', 'ASI editor']}
    }
  }
};

export default preview;
