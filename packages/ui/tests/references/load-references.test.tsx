import {render} from '@testing-library/react';
import {describe, expect, it, vi} from 'vitest';
import {LoadExternalRefData} from '../../src/references';

describe('LoadExternalRefData', () => {
  it('is complete at once when there is nothing to load', () => {
    const handleLoad = vi.fn();
    const {rerender} = render(<LoadExternalRefData onLoad={handleLoad} />);
    rerender(<LoadExternalRefData onLoad={handleLoad} />);
    expect(handleLoad).toHaveBeenCalledOnce();
  });
});
