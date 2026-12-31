import React from 'react';
import { render, act } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import ReferenceContext from '../../src/references/reference-context';
import useAutoUpdate from '../../src/references/use-auto-update';

describe('useAutoUpdate', () => {
  it('registers listener and forces re-render on update', () => {
    let updateListener: (() => void) | undefined;
    let version = 0;
    const context = {
      listenOnUpdate: (cb: () => void) => {
        updateListener = cb;
        return () => { updateListener = undefined; };
      },
      getVersion: () => version
    } as any;

    let renderCount = 0;
    function Component() {
      renderCount += 1;
      useAutoUpdate();
      return <div>count:{renderCount}</div>;
    }

    const { unmount } = render(
      <ReferenceContext.Provider value={context}>
        <Component />
      </ReferenceContext.Provider>
    );

    expect(renderCount).toBe(1);
    act(() => {
      version++;
      updateListener?.();
    });
    expect(renderCount).toBe(2);
    unmount();
    expect(updateListener).toBeUndefined();
  });
});
