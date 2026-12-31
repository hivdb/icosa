import React from 'react';
import {useRouter} from 'found';

/** The parameters of a page. One that is given several times has a list. */
export type PageQuery = Record<string, string | string[] | undefined>;

/** New values of parameters. Without a value a parameter is removed. */
export type QueryChanges<Name extends string = string> = {
  [name in Name]?: string | undefined;
};

/** Removes the parameters that can't be used together with the changed ones */
export type CleanQuery<Name extends string = string> = (
  query: PageQuery, changes: QueryChanges<Name>
) => PageQuery;

/**
 * Read a parameter of a page.
 *
 * @param query - The parameters of the page.
 * @param name - The name of the parameter.
 * @returns The value, the first one if there are several.
 */
export function getQueryParam(
  query: PageQuery, name: string
): string | undefined {
  const value = query[name];
  return Array.isArray(value) ? value[0] : value;
}

/** Keeps all parameters */
const keepAll: CleanQuery = query => query;

/**
 * Get a function that opens the current page with other parameters. They are
 * sorted by name, so the same parameters always have the same address.
 *
 * @typeParam Name - The names of the parameters that can be changed.
 * @param cleanQuery - Removes the parameters that can't be used together. It
 *   gets a copy which it may modify. Define it outside of the component.
 * @returns A function that takes the new values. An empty value removes the
 *   parameter.
 */
export default function useChangeQuery<Name extends string = string>(
  cleanQuery: CleanQuery<Name> = keepAll
): (changes: QueryChanges<Name>) => void {
  const {router, match: {location: {pathname, query}}} = useRouter();

  return React.useCallback(
    (changes: QueryChanges<Name>) => {
      const newQuery = cleanQuery({...query, ...changes}, changes);
      router.push({
        pathname,
        query: Object.fromEntries(
          Object.entries(newQuery)
            .filter(([, value]) => value !== undefined && value.length > 0)
            .sort(([name1], [name2]) => name1 < name2 ? -1 : 1)
        ) as Record<string, string>
      });
    },
    [router, pathname, query, cleanQuery]
  );
}
