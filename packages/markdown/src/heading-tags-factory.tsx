import React from 'react';
import {HeadingTag} from '@hivdb/ui/heading-tags';

export function MdHeadingTagAnchorDisabled(props: React.ComponentProps<typeof HeadingTag>) {
  return <HeadingTag disableAnchor {...props} />;
}

export function MdHeadingTag(disableAnchor?: boolean) {
  if (disableAnchor) {
    return MdHeadingTagAnchorDisabled;
  }
  else {
    return HeadingTag;
  }
}

/** What react-markdown passes to a heading */
export type MdHeadingProps =
  React.PropsWithChildren<
    Omit<React.ComponentProps<typeof HeadingTag>, 'level' | 'children'>
  >;

export default function MdHeadingTagFactory(level: 1 | 2 | 3 | 4 | 5 | 6, disableAnchor?: boolean) {
  const Component = MdHeadingTag(disableAnchor);
  return (props: MdHeadingProps) => (
    <Component level={level} {...props}>{props.children}</Component>
  );
}
