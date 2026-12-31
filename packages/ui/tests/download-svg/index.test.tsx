import {render, fireEvent} from '@testing-library/react';
import {describe, it, expect, vi} from 'vitest';
import '@testing-library/jest-dom';

import DownloadSVG from '../../src/download-svg';

vi.mock('svg-crowbar/dist/esm/inputProcessor', () => ({
  default: vi.fn(() => ({source: '<svg></svg>'})),
  __esModule: true
}));

vi.mock('@hivdb/files/download', () => ({
  makeDownload: vi.fn()
}));

import {makeDownload} from '@hivdb/files/download';

describe('DownloadSVG', () => {
  it('downloads svg when clicked', async () => {
    const svg = document.createElement('svg');
    document.body.appendChild(svg);
    const {getByRole} = render(
      <DownloadSVG target={svg} fileName="test.svg">Download</DownloadSVG>
    );
    await fireEvent.click(getByRole('button'));
    expect(makeDownload).toHaveBeenCalledWith('test.svg', 'image/svg+xml', '<svg></svg>');
    document.body.removeChild(svg);
  });
});
