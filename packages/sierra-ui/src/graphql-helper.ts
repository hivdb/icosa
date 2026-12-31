import {Kind} from 'graphql';
import type {DocumentNode} from 'graphql';

/**
 * Get the name of the first fragment, on a type if one is given.
 *
 * @returns The name, or undefined if there is no fragment on that type
 */
function getFirstFragmentName(
  fragment: DocumentNode,
  expectType: string | null = null
): string | undefined {
  const names: string[] = [];
  for (const definition of fragment.definitions) {
    if (definition.kind !== Kind.FRAGMENT_DEFINITION) {
      throw new Error(
        'Unsupported query is supplied to `includeFragment`: ' +
        `received \`${definition.kind}\` but only \`FragmentDefinition\` is allowed.`
      );
    }
    const {name, typeCondition} = definition;
    if (expectType === null || typeCondition.name.value === expectType) {
      names.push(name.value);
    }
  }
  return names[0];
}

/**
 * Create a fragment inclusion string for GraphQL queries.
 *
 * @param fragment - Parsed fragment document.
 * @param expectType - Optional type name to match.
 * @returns Spread fragment syntax string.
 */
export function includeFragment(
  fragment: DocumentNode,
  expectType: string | null = null
): string {
  const name = getFirstFragmentName(fragment, expectType);
  return `...${name}`;
}

/**
 * Create a fragment inclusion string if the fragment matches the expected type.
 *
 * @param fragment - Parsed fragment document.
 * @param expectType - Type name to match.
 * @returns Spread fragment syntax or empty string when no match.
 */
export function includeFragmentIfExist(
  fragment: DocumentNode,
  expectType: string | null
): string {
  const name = getFirstFragmentName(fragment, expectType);
  return name ? `...${name}` : '';
}
