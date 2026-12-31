import type {PaginatorChildItem} from './types';

export type {PaginatorChildItem};

/** Position of the item with a name, -1 if there is none */
export function getIndex(findName: string, childItems: PaginatorChildItem[]): number {
  return childItems.findIndex(({name}) => name === findName);
}
