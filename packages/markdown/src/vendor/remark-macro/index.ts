import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { visit } from 'unist-util-visit';
import type { Node, Parent, Point } from 'unist';
import type { Paragraph } from 'mdast';
import type { VFile } from 'vfile';
import { parseProps } from './types';
import type {
  BadMacroNode,
  MacroDef,
  MacroFn,
  MacroHelpers,
  MacroNode,
  MacroRegistry,
  MacroTreeNode,
} from './types';
import { attachRawProps } from './raw-store';

// Matches lines that start with optional two spaces, then [macroName props?]\n
const macroRegex = /^(\s{2})?\[(\w+)(.*)?\](?!\()\n?/;

/** Create the node that shows an error */
function makeBadNode(message: string, ruleId?: string): BadMacroNode {
  return {
    type: 'BadMacroNode',
    props: {
      ruleId: ruleId || 'syntax-error',
    },
    data: {
      hName: 'div',
      hChildren: [
        {
          type: 'text',
          value: message,
        },
      ],
    },
  };
}

/** Report all errors as messages of the file */
function linterFn(tree: Node, file: VFile) {
  visit(tree, 'BadMacroNode', (node: BadMacroNode) => {
    const message = file.message(node.data.hChildren[0].value, node.position?.start);
    message.ruleId = node.props.ruleId;
    message.fatal = true;
  });
}

/** Such as "TOCNode" to "toc-node" */
function toKebab(input: string): string {
  return input
    // Handle consecutive capitals followed by a lowercase (e.g., TOCNode -> TOC-Node)
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
    // Handle standard lower-to-upper boundaries
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/_/g, '-')
    .toLowerCase();
}

/**
 * Ensure a macro-returned node has a stable `hName` and `hProperties`, and
 * attach a side-channel id to rehydrate complex props at render time.
 *
 * - Infers `data.hName` as `macro-${kebab(node.type)}` when not provided.
 * - Ensures `data.hProperties` exists and is used as the registration target
 *   for the raw-props FinalizationRegistry.
 * - Stores the original props in the raw store and writes the id to
 *   `hProperties.__rawId` while also copying shallow props for convenience.
 */
function ensureHName(node: MacroNode): MacroNode {
  // If consumer didn't set an hName, infer a custom tag for react-markdown >= v6
  const data = (node.data ??= {});
  if (!data.hName && typeof node.type === 'string') {
    data.hName = `macro-${toKebab(node.type)}`;
  }
  // Expose node fields as hProperties so components receive them as props
  const { children: _c, type: _t, position: _p, data: _d, ...rest } = node;
  // Use a stable hProperties object so FinalizationRegistry registration
  // targets the same reference that is ultimately attached to the node.
  const hProps = (data.hProperties ??= {});
  // Attach flattened props for react-markdown, and store a raw copy in a
  // side-channel map to preserve complex values (arrays, ReactNodes, objects)
  // through the mdast -> hast pipeline.
  const __rawId = attachRawProps(hProps, rest);
  Object.assign(hProps, rest, { __rawId });
  return node;
}

/** Replace the text of a macro with a node, or remove it without one */
type Eat = (consumed: string) => (replacement?: MacroNode) => void;

/** The start tag of a macro */
interface MacroTag {
  $: string;
  spaces: string;
  macroName: string;
  macro: MacroDef;
  props: string;
}

/** Replace a macro and its content. An unclosed macro becomes an error. */
function processBlock(
  eat: Eat,
  value: string,
  { $, spaces, macroName, macro, props }: MacroTag,
  helpers: MacroHelpers,
) {
  let isClosed = false;
  const body: string[] = [];
  const children: string[] = [];
  const lines = value.split('\n');

  while (lines.length) {
    const line = String(lines.shift());
    body.push(line);
    if (line.trimEnd() === `${spaces}[/${macroName}]`) {
      isClosed = true;
      break;
    }
    if (!line.startsWith(`${spaces}[${macroName}`)) {
      children.push(line.replace(spaces, ''));
    }
  }

  if (!isClosed) {
    eat($)(helpers.badNode(`Unclosed macro: ${macroName}`, 'unclosed-macro'));
    return;
  }

  const propsHash = props ? parseProps(props) : {};
  const astNode = macro.fn(children.join('\n'), propsHash, helpers);
  eat(body.join('\n'))(astNode ? ensureHName(astNode) : undefined);
}

/**
 * remark-macro compatibility shim.
 *
 * Provides an API to register macros and a remark attacher compatible with
 * both legacy (parser tokenizers) and modern (AST transform) pipelines.
 *
 * @returns An object with `addMacro(name, fn, inline?)` and `attacher`.
 */
export default function RemarkMacro() {
  const macros: MacroRegistry = {};

function attacher() {
  // Modern remark path: AST transform for paragraphs starting with macros
  return (tree: Node, file: VFile) => {
    visit(tree, 'paragraph', (node: Paragraph, index?: number, parent?: Parent) => {
      if (!parent || typeof index !== 'number') return;
      const first = node.children[0];
      if (!first || first.type !== 'text') return;
      const {value} = first;
      if (!value.trim().startsWith('[')) return;
      const match = macroRegex.exec(value + '\n');
      if (!match || match.index !== 0) return;

        const $ = match[0];
        const spaces = typeof match[1] === 'undefined' ? '' : match[1];
        const macroName = match[2].trim();
        const props = match[3];
        const macro = macros[macroName];
        if (!macro) return;

        // Compute the original markdown tail starting from the macro's first character.
        // This preserves punctuation and formatting markers (e.g., **, ##, backticks).
        const fileValue = String(file);
        let text: string;
        // Precompute 0-based line start offsets to translate (line, column) -> absolute offset.
        const lineStarts: number[] = [0];
        for (let i = 0; i < fileValue.length; i++) {
          if (fileValue.charCodeAt(i) === 10 /* '\n' */) lineStarts.push(i + 1);
        }
        const toOffset = ({ line, column }: Point) => (lineStarts[line - 1] ?? 0) + column - 1;
        const startPos = first.position?.start;
        const macroStartAbs = startPos ? toOffset(startPos) : 0;
        if (startPos && fileValue) {
          text = fileValue.slice(macroStartAbs);
        } else {
          // Fallback: best-effort text extraction from AST nodes (may drop markdown syntax).
          function toText(n: MacroTreeNode & {value?: string}): string {
            if (typeof n.value === 'string') return n.value;
            return (n.children ?? []).map(toText).join('\n');
          }
          text = parent.children
            .slice(index)
            .map(toText)
            .join('\n');
        }

        const helpers: MacroHelpers = {
          badNode: (msg: string, ruleId?: string) => makeBadNode(msg, ruleId),
          parseBlock: (markdown: string) => {
            const root = unified().use(remarkParse).parse(markdown);
            return root.children;
          },
        };

        // Use legacy processors to parse body bounds
        const eat: Eat = consumed => replacement => {
          // Remove all nodes from the macro start up to the end of `consumed` slice
          if (!consumed) return;
          const startAbs = macroStartAbs;
          const endAbs = startAbs + consumed.length;
          // Determine how many siblings to remove starting at `index`
          let removeCount = 0;
          for (let i = index; i < parent.children.length; i++) {
            const child = parent.children[i];
            const cStart = child.position?.start;
            const cEnd = child.position?.end;
            if (!cStart || !cEnd) break;
            const childStartAbs = toOffset(cStart);
            const childEndAbs = toOffset(cEnd);
            // Stop once we've moved past the consumed region
            if (childStartAbs >= endAbs) break;
            removeCount += 1;
            // If this child ends at or beyond endAbs, we've covered the range
            if (childEndAbs >= endAbs) break;
          }
          if (removeCount <= 0) removeCount = 1; // always remove at least the current paragraph
          if (replacement) {
            parent.children.splice(index, removeCount, replacement);
          } else {
            parent.children.splice(index, removeCount);
          }
        };

        return processBlock(eat, text, { $, spaces, macroName, macro, props }, helpers);
      });

      linterFn(tree, file);
    };
}

  return {
    addMacro(name: string, fn: MacroFn, inline?: boolean) {
      if (macros[name]) throw new Error(`Cannot redefine the macro ${name}. One already exists`);
      if (typeof fn !== 'function') throw new Error('addMacro expects 2nd argument to be a function');
      macros[name] = { fn, inline: !!inline };
      return this;
    },
    /**
     * attacher compatible with both legacy and modern remark.
     * Kept under the name `transformer` as well for drop-in usage.
     */
    attacher,
    get transformer() {
      return attacher;
    },
  };
}

export { withMacroRawProps } from './react-helpers';
