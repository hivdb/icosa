import {visit} from 'unist-util-visit';
import type {Node, PhrasingContent, Root} from 'mdast';

/** What tells remark-rehype to make an element of a node. */
interface RefElementData {
  hName: 'ref-link' | 'ref-definition';
  hProperties: {identifier: string};
}

/** What {@link footnoteReferencePlugin} puts in place of `[^id]` in a text */
interface RefLinkNode extends Node {
  type: 'refLinkNode';
  data: RefElementData;
}

declare module 'mdast' {
  interface PhrasingContentMap {
    refLinkNode: RefLinkNode;
  }
}

/** What makes an element with an identifier */
function refElementData(
  hName: RefElementData['hName'], identifier: string
): RefElementData {
  return {hName, hProperties: {identifier}};
}

/**
 * remark plugin that transforms GFM footnote references (e.g. `[^Abe21]` or
 * `[^Abe21#inline]`) into custom elements understood by react-markdown.
 *
 * It replaces `footnoteReference` nodes with an element named `ref-link` and
 * passes the original identifier via `hProperties.identifier`. Our `RefLink`
 * component consumes this and either renders a popup citation link or, when the
 * identifier ends with `#inline`, an inline reference expansion.
 *
 * Definitions (`[^Abe21]: Abe A...`) become `ref-definition` elements, which
 * give the text of the reference to the reference list.
 */
export default function footnoteReferencePlugin() {
  return function transformer(tree: Root) {
    // The nodes need a type which remark-rehype doesn't know: only for those it
    // makes the element from `data`

    // Convert GFM footnoteReference nodes to our ref-link elements
    visit(tree, 'footnoteReference', node => {
      Object.assign(node, {
        type: 'refLinkNode',
        data: refElementData('ref-link', node.label || node.identifier)
      });
    });

    visit(tree, 'footnoteDefinition', node => {
      Object.assign(node, {
        type: 'refDefinitionNode',
        data: refElementData('ref-definition', node.label || node.identifier)
      });
    });

    // Thorough inline transform: split text nodes across the entire tree
    // to replace [^id] with a ref-link node, while avoiding links.
    visit(tree, 'text', (node, index, parent) => {
      if (!parent || index === undefined || parent.type === 'link') {
        return undefined;
      }
      const {value} = node;
      const out: PhrasingContent[] = [];
      let last = 0;
      for (const match of value.matchAll(/\[\^([^\]\s]+)\]/g)) {
        const [raw, id] = match;
        if (match.index > last) {
          out.push({type: 'text', value: value.slice(last, match.index)});
        }
        out.push({
          type: 'refLinkNode',
          data: refElementData('ref-link', id)
        });
        last = match.index + raw.length;
      }
      if (out.length === 0) {
        return undefined;
      }
      if (last < value.length) {
        out.push({type: 'text', value: value.slice(last)});
      }
      parent.children.splice(index, 1, ...out);
      return index + out.length;
    });
  };
}
