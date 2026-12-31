import React from 'react';
import isEqual from 'lodash/isEqual';
import PromiseComponent from '../promise-component';
import type {BuildRefProps} from './build-ref';

/** What is known about a reference */
export type ReferenceData = BuildRefProps;

/** A stored reference */
interface StoredReference extends ReferenceData {
  name: string;
  /** How many links it has */
  _count: number;
}

/** A reference with its position in the list */
export interface NumberedReference extends ReferenceData {
  name: string;
  /** Starts from 1 */
  number: number;
  itemId: string;
  /** Element ids of the links to this reference */
  linkIds: string[];
}

/** Identifies a link to a reference */
export interface ReferenceNumber {
  number: number;
  itemId: string;
  linkId: string;
}

/** See {@link ReferenceObject.setReference} */
export type SetReference = (
  name: string,
  reference: ReferenceData,
  incr: boolean
) => ReferenceNumber;

export interface RefDataLoaderProps {
  /** To be called when all references are complete */
  onLoad: () => void;
  setReference: SetReference;
  /** The references of the page */
  references: NumberedReference[];
}

/** A component that loads the data of the references and renders nothing */
export type RefDataLoader = React.ComponentType<RefDataLoaderProps>;

/**
 * Maintains a collection of reference objects and provides helper methods
 * for components to register and retrieve bibliographic references.
 */
export class ReferenceObject {
  // private fields
  #references: Record<string, StoredReference>;
  #refNames: string[];
  #onUpdates: Array<() => void>;

  // public fields
  refDataLoader?: RefDataLoader;
  loaded: boolean;
  private _loadingPromise: Promise<void>;
  private _resolveLoadingPromise!: () => void;

  constructor({ refDataLoader }: { refDataLoader?: RefDataLoader }) {
    this.#references = {};
    this.#refNames = [];
    this.#onUpdates = [];
    this.refDataLoader = refDataLoader;

    // default to loaded if refDataLoader is not provided
    this.loaded = !refDataLoader;
    this._loadingPromise = new Promise(resolve => {
      this._resolveLoadingPromise = resolve;
      if (this.loaded) {
        resolve();
      }
    });
  }

  /**
   * Register a callback that fires when references are updated.
   *
   * @param cb - Callback invoked on every update.
   */
  listenOnUpdate = (cb: () => void): void => {
    if (!this.#onUpdates.includes(cb)) {
      this.#onUpdates.push(cb);
    }
  };

  /**
   * Mark the reference data as loaded.
   *
   * Resolves any pending promises waiting on reference data.
   */
  setLoaded = (): void => {
    this.loaded = true;
    this._resolveLoadingPromise();
  };

  /**
   * Ensure that reference data has been loaded before rendering.
   *
   * @param callback - Function executed with the {@link ReferenceObject}
   *   once loading has finished.
   * @param placeholder - React node displayed while waiting for loading.
   * @returns A React node representing either the placeholder or the result of
   *   `callback`.
   */
  ensureLoaded = (
    callback: (ctx: ReferenceObject) => React.ReactNode,
    placeholder: React.ReactNode
  ): React.ReactNode => (
    <PromiseComponent
      promise={this._loadingPromise}
      then={() => callback(this)}>
      {placeholder}
    </PromiseComponent>
  );

  /**
   * Store a reference object and optionally increment the reference count.
   *
   * @param name - Display name of the reference.
   * @param reference - Metadata describing the reference item.
   * @param incr - Whether to increment the citation counter.
   * @returns Identifier object for linking to the reference.
   */
  setReference: SetReference = (name, reference, incr) => {
    let isNew = true;
    let prevPayload: StoredReference | undefined;
    let payload: StoredReference = { name, _count: 0 };
    const nameKey = name.toLocaleLowerCase();
    if (nameKey in this.#references) {
      isNew = false;
      prevPayload = payload = this.#references[nameKey];
    } else {
      this.#refNames.push(nameKey);
    }
    payload = { ...payload, ...reference };
    if (incr) {
      payload._count++;
    }
    if (isNew || incr || !isEqual(prevPayload, payload)) {
      this.#references[nameKey] = payload;
      for (const cb of this.#onUpdates) {
        cb();
      }
    }
    const refNumber = this.#refNames.indexOf(nameKey) + 1;
    const refLinkNumber = payload._count;
    return {
      number: refNumber,
      itemId: `${refNumber}_${nameKey}`,
      linkId: `${refNumber}_${nameKey}_${refLinkNumber}`
    };
  };

  /**
   * Returns true if any references have been stored.
   *
   * @param includeInlines - When `false`, only references with link counts are
   *   considered.
   * @returns `true` when any references exist.
   */
  hasAnyReference = (includeInlines = false): boolean => {
    if (includeInlines) {
      return !!Object.keys(this.#references).length;
    }
    return this.getAllReferences().some(({ linkIds }) => linkIds.length > 0);
  };

  /**
   * Retrieve a stored reference by name.
   *
   * @param name - Reference name.
   * @returns Stored reference object if present.
   */
  getReference = (name: string): StoredReference | undefined => {
    return this.#references[name.toLocaleLowerCase()];
  };

  /**
   * Get all references in insertion order.
   *
   * @returns Array of stored references decorated with numbering and link IDs.
   */
  getAllReferences = (): NumberedReference[] => {
    return this.#refNames.map((nameKey, rn0) => {
      const { _count, ...ref } = this.#references[nameKey];
      const refNumber = rn0 + 1;
      const linkIds: string[] = [];
      for (let rln = 1; rln <= _count; rln++) {
        linkIds.push(`${refNumber}_${nameKey}_${rln}`);
      }
      return {
        ...ref,
        number: refNumber,
        itemId: `${refNumber}_${nameKey}`,
        linkIds
      };
    });
  };

  /**
   * Only return references that have at least one link.
   *
   * @returns Array of references that are actually cited.
   */
  getLinkedReferences = (): NumberedReference[] => {
    return this.getAllReferences().filter(({ linkIds }) => linkIds.length > 0);
  };
}

/**
 * Hook that creates a memoised {@link ReferenceObject} instance.
 *
 * @param refDataLoader - Optional loader component.
 * @param cacheKey - A key to reset the cache when changed.
 * @returns Memoised {@link ReferenceObject} instance.
 */
export function useReference(
  refDataLoader?: RefDataLoader,
  cacheKey?: React.ReactNode
) {
  // the purpose of cacheKey is for refreshing memoized ReferenceObject
  return React.useMemo(
    () => (cacheKey || !cacheKey ? new ReferenceObject({ refDataLoader }) : null),
    [refDataLoader, cacheKey]
  );
}

export default React.createContext<ReferenceObject | null>(null);
