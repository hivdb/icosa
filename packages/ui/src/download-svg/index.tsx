import React from 'react';
import getSource from 'svg-crowbar/dist/esm/inputProcessor';
import Button from '../button';
import type {ButtonProps} from '../button';
import {makeDownload} from '@hivdb/files/download';
import style from './style.module.scss';

/** Props of {@link DownloadSVG} */
export interface DownloadSVGProps extends Omit<
  ButtonProps, 'name' | 'target' | 'children' | 'onClick'
> {
  name?: string;
  target?: Element | React.RefObject<Element | null> | null;
  fileName?: string;
  css?: 'internal' | 'inline' | 'none';
  children?: React.ReactNode;
}

/**
 * Provide a button that downloads an SVG element as a file.
 *
 * @param props - {@link DownloadSVGProps} describing target and options.
 * @returns Button element triggering the download.
 */
export default function DownloadSVG({
  name = 'download-svg',
  target,
  fileName,
  css = 'inline',
  children = 'Download SVG',
  ...props
}: DownloadSVGProps) {
  const handleClick = React.useCallback(
    async (e?: React.MouseEvent) => {
      e && e.preventDefault();
      const tgt = target && 'current' in target ? target.current : target;
      if (tgt instanceof Element) {
        const cloned = tgt.cloneNode(true) as SVGElement;
        const container = document.createElement('div');
        container.className = style['svg-download-container'];
        container.appendChild(cloned);
        for (const elem of container.querySelectorAll('*[id]')) {
          elem.id = `sd-${elem.id}`;
        }
        document.body.appendChild(container);
        const {source} = getSource(cloned, {css});
        void makeDownload(fileName ?? 'download.svg', 'image/svg+xml', source);
        setTimeout(() => document.body.removeChild(container));
      }
    },
    [target, fileName, css]
  );

  return (
    <Button {...props} name={name} onClick={handleClick}>
      {children}
    </Button>
  );
}
