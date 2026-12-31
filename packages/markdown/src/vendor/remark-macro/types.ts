import type { Node } from 'unist';
import type { RootContent } from 'mdast';

/**
 * Minimal vendored utilities and types for a remark macro plugin.
 *
 * This file provides:
 * - A light parser for macro props strings of the form: key="value", foo=1
 * - Shared TypeScript types used by the plugin implementation
 */

/** Any node of the syntax tree */
export interface MacroTreeNode extends Node {
  children?: Node[];
}

/** What tells remark-rehype to make an element from a node */
export interface MacroNodeData {
  hName?: string;
  hProperties?: Record<string, string | undefined>;
  hChildren?: Array<{ type: string; value: string }>;
}

/**
 * The node a macro is replaced with. A component gets its other fields as
 * props.
 */
export interface MacroNode extends MacroTreeNode {
  data?: MacroNodeData;
}

/** The arguments of a macro, such as `[name key="value"]` */
export type MacroProps = Record<string, string>;

/** What makes an element with the error message */
export interface BadMacroNodeData extends MacroNodeData {
  hName: string;
  hChildren: Array<{ type: string; value: string }>;
}

/** The rule that a macro breaks */
export interface BadMacroNodeProps {
  ruleId: string;
}

/** Takes the place of a macro that could not be understood */
export interface BadMacroNode extends MacroNode {
  type: 'BadMacroNode';
  props: BadMacroNodeProps;
  data: BadMacroNodeData;
}

/** Functions for a {@link MacroFn} */
export interface MacroHelpers {
  /** Create a BadMacroNode with a message and optional rule id. */
  badNode: (message: string, ruleId?: string) => BadMacroNode;
  /** Parse inner markdown content into mdast children (best-effort shim). */
  parseBlock: (markdown: string) => RootContent[];
}

/**
 * Get the node a macro is replaced with. The macro is removed if there is none.
 *
 * @param content - The lines between the start and the end of the macro.
 * @param props - The arguments of the macro.
 */
export type MacroFn = (
  content: string,
  props: MacroProps,
  helpers: MacroHelpers,
) => MacroNode | null | undefined;

/** A registered macro */
export interface MacroDef {
  fn: MacroFn;
  inline: boolean;
}

/** The registered macros by name */
export type MacroRegistry = Record<string, MacroDef>;

/**
 * Parse a comma-separated list of key=value pairs possibly wrapped in quotes.
 *
 * Example: 'key="value", a=1, b = "two words"' -> { key: 'value', a: '1', b: 'two words' }
 */
export function parseProps(inString: string): MacroProps {
  const SPACE = 32, COMMA = 44, QUOTE = 34, EQUAL = 61;
  const chars = inString.split('');
  const result: MacroProps = {};
  const node: { key: string; value: string } = { key: '', value: '' };
  let prop: 'key' | 'value' = 'key';
  let underQuotes = false;
  let oldCharCode: number | '' = '';

  function consumeNode() {
    if (!node.key) return;
    result[node.key] = node.value;
    node.key = '';
    node.value = '';
  }

  while (chars.length) {
    const char = chars.shift() as string;
    const charCode = char.charCodeAt(0);

    if (charCode === QUOTE && (!chars[0] || [SPACE, COMMA].includes(chars[0].charCodeAt(0)))) {
      underQuotes = false;
    } else if (underQuotes) {
      node[prop] += char;
    } else if (charCode === QUOTE && [SPACE, EQUAL].includes(oldCharCode as number)) {
      underQuotes = true;
    } else if (charCode === SPACE) {
      // skip
    } else if (charCode === EQUAL) {
      prop = 'value';
    } else if (charCode === COMMA) {
      prop = 'key';
      consumeNode();
    } else {
      node[prop] += char;
    }

    oldCharCode = charCode;
  }

  consumeNode();
  return result;
}

