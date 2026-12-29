import React from 'react';
import {describe, it, expect, vi} from 'vitest';
import mutAnnotViewerRoutes from '../../src/mut-annot-viewer';

vi.mock('../../src/mut-annot-viewer/preset-selection', () => ({default: () => null}));
vi.mock('../../src/mut-annot-viewer/viewer', () => ({default: () => null}));
vi.mock('../../src/mut-annot-viewer/components/viewer-footer', () => ({default: () => null}));
vi.mock('@hivdb/ui/custom-colors', () => ({default: ({children}: any) => <div>{children}</div>}));
vi.mock('@hivdb/ui/loader', () => ({default: () => <div /> }));
vi.mock('@hivdb/ui/new-window', () => ({NewWindowRoute: () => null}));
vi.mock('../../src/mut-annot-viewer/style.module.scss', () => ({default: {}}), {virtual: true});

describe('mutAnnotViewerRoutes', () => {
  it('returns a valid React element', () => {
    const route = mutAnnotViewerRoutes({presets: [{name: 'foo', display: 'Foo'}]});
    expect(React.isValidElement(route)).toBe(true);
  });
});
