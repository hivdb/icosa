import React from 'react';
import ReactMarkdown from 'react-markdown';
import classNames from 'classnames';

import macroPlugin from './macro-plugin';
import type {MacroProps} from './vendor/remark-macro/types';
import BasicTOC from '@hivdb/ui/toc';

/**
 * Build an AST node descriptor for the `toc` macro.
 *
 * @param content - Inner markdown content of the TOC block.
 * @param props - Additional properties for the TOC component.
 * @returns Node descriptor consumed by the macro plugin carrying a `markdown` field.
 */
export function tocMacro(
  content: string,
  props: MacroProps
) {
  // Pass raw markdown through as a prop; we’ll render it at component time
  return {
    type: 'TOCNode',
    props,
    markdown: content,
  } as const;
}

macroPlugin.addMacro('toc', tocMacro);

/** Options of {@link TOCNodeWrapper} */
interface TOCNodeWrapperProps {
  className?: string;
}

/** The fields of a node that {@link tocMacro} has created */
interface TOCNodeProps {
  markdown?: string;
  props: Omit<React.ComponentProps<typeof BasicTOC>, 'children'>;
  children?: React.ReactNode;
}

/** Create the component of the `toc` macro */
export default function TOCNodeWrapper({className: globalClassName}: TOCNodeWrapperProps) {
  return ({ markdown = '', props: { className, ...props } }: TOCNodeProps) => (
    <BasicTOC {...props} className={classNames(className, globalClassName)}>
      <ReactMarkdown>{markdown}</ReactMarkdown>
    </BasicTOC>
  );
}
