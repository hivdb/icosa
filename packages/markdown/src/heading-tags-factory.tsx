import React from 'react';
import type {ExtraProps} from 'react-markdown';
import {HeadingTag} from '@hivdb/ui/heading-tags';

/** A heading without a link to itself */
export function MdHeadingTagAnchorDisabled(props: React.ComponentProps<typeof HeadingTag>) {
  return <HeadingTag disableAnchor {...props} />;
}

/** The component of headings, with or without a link to themselves */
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
    Omit<React.ComponentProps<typeof HeadingTag>, 'level' | 'children'> &
    ExtraProps
  >;

/** Create the component of the headings of a level */
export default function MdHeadingTagFactory(level: 1 | 2 | 3 | 4 | 5 | 6, disableAnchor?: boolean) {
  const Component = MdHeadingTag(disableAnchor);
  return ({node: _node, children, ...props}: MdHeadingProps) => (
    <Component level={level} {...props}>{children}</Component>
  );
}
