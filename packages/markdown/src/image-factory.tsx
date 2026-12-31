import React from 'react';
import queryString from 'query-string';

import type {ExtraProps} from 'react-markdown';
import {getYoutubeId} from './youtube-url';

/** Props of an image or a video */
interface CommonProps extends React.HTMLAttributes<HTMLImageElement> {
  src?: string;
  style?: React.CSSProperties;
  alt?: string;
  imagePrefix?: string;
  /** Syntax tree node passed by react-markdown */
  node?: ExtraProps['node'];
}

/** A YouTube video */
function Youtube({src, style, alt, ...props}: CommonProps) {
  const youtubeId = getYoutubeId(String(src));
  const iframeProps = props as React.IframeHTMLAttributes<HTMLIFrameElement>;
  return (
    <iframe
     {...iframeProps}
     style={style}
     title={alt}
     src={`https://www.youtube.com/embed/${youtubeId}`}
     frameBorder="0"
     allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
     allowFullScreen />
  );
}

/** An image. `imagePrefix` is put before a relative address. */
function Image({src, style, alt, imagePrefix, ...props}: CommonProps) {
  const url = src && /^((https?:)?\/\/|data:)/i.test(src) ?
    src : `${imagePrefix ?? ''}${src}`;
  return <img {...props} alt={alt} src={String(url)} style={style} />;
}

/**
 * Create the component of images. The address can end with CSS properties, such
 * as "a.png#!width=20px". The address of a YouTube video shows the video.
 */
export default function ImageFactory({imagePrefix}: {imagePrefix?: string}) {
  return function Dispatcher({src, alt, node: _node, ...props}: CommonProps) {
    let style: React.CSSProperties | undefined;
    let source = String(src);
    const parts = source.split(/#!(?=[^#]+$)/);
    source = parts[0];
    if (parts[1]) {
      style = {...queryString.parse(parts[1])} as React.CSSProperties;
    }

    if (getYoutubeId(source)) {
      return <Youtube {...props} {...{src: source, style, alt}} />;
    }
    return <Image {...props} {...{src: source, style, alt, imagePrefix}} />;
  };
}
