import {render} from '@testing-library/react';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

vi.mock('found', () => ({
  Link: ({children}: {children: React.ReactNode}) => <a>{children}</a>
}));

/** Lets the browser know only one value of the CSS property "position" */
function supportPosition(supported: string | null) {
  const createElement = document.createElement.bind(document);
  vi.spyOn(document, 'createElement').mockImplementation(
    (...args: Parameters<typeof createElement>) => {
      const elem = createElement(...args);
      let position = '';
      Object.defineProperty(elem.style, 'position', {
        get: () => position,
        set: value => { position = value === supported ? value : position; }
      });
      return elem;
    }
  );
}

async function renderSidebar() {
  const {default: Sidebar, SidebarItem} = await import('../../src/sidebar');
  const {default: style} =
    await import('../../src/sidebar/style.module.scss');
  const {container} = render(
    <Sidebar title="Title">
      <SidebarItem name="a" href="/a">Item A</SidebarItem>
    </Sidebar>
  );
  expect(container.querySelectorAll('li')).toHaveLength(1);
  return {
    isSticky: container.firstElementChild!.className ===
      style['sidebar-sticky-container'],
    isFixed: container.firstElementChild!.className ===
      style['sidebar-fixed-container']
  };
}

describe('position of the sidebar', () => {
  beforeEach(() => vi.resetModules());
  afterEach(() => {
    vi.restoreAllMocks();
    delete window.__SERVER_RENDERING;
  });

  it.each(['sticky', '-webkit-sticky'])('sticks with %s', async position => {
    supportPosition(position);
    expect(await renderSidebar()).toEqual({isSticky: true, isFixed: false});
  });

  it('is fixed in a browser without sticky elements', async () => {
    supportPosition(null);
    expect(await renderSidebar()).toEqual({isSticky: false, isFixed: true});
  });

  it('sticks in pages rendered by the server', async () => {
    window.__SERVER_RENDERING = true;
    supportPosition(null);
    expect(await renderSidebar()).toEqual({isSticky: true, isFixed: false});
  });
});
