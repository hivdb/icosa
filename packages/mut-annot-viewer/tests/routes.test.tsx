import React from 'react';
import {describe, it, expect, vi} from 'vitest';
import mutAnnotViewerRoutes from '../src';

vi.mock('../src/preset-selection', () => ({default: () => null}));
vi.mock('../src/viewer', () => ({default: () => null}));
vi.mock('../src/components/viewer-footer', () => ({default: () => null}));
vi.mock('@hivdb/ui/custom-colors', () => ({default: ({children}: any) => <div>{children}</div>}));
vi.mock('@hivdb/ui/loader', () => ({default: () => <div /> }));
vi.mock('@hivdb/ui/new-window', () => ({NewWindowRoute: () => null}));
vi.mock('../src/style.module.scss', () => ({default: {}}), {virtual: true});

describe('mutAnnotViewerRoutes', () => {
  it('returns a valid React element', () => {
    const route = mutAnnotViewerRoutes({presets: [{name: 'foo', display: 'Foo'}]});
    expect(React.isValidElement(route)).toBe(true);
  });
});
