import React from 'react';
import isEqual from 'lodash/isEqual';
import PromiseComponent from '../promise-component';
import type {BuildRefProps} from './build-ref';

/** What is known about a reference */
export type ReferenceData = BuildRefProps;

/** A stored reference */
interface StoredReference extends ReferenceData {
  name: string;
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
  /** Counts a link which is never removed. Components use `addLink` */
  incr: boolean
) => ReferenceNumber;

/** Props of a {@link RefDataLoader} */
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
  /** The links to each reference, in the order in which they were added */
  #links: Record<string, Set<string | symbol>>;
  #onUpdates: Set<() => void>;
  #version = 0;

  // public fields
  refDataLoader?: RefDataLoader;
  loaded: boolean;
  private _loadingPromise: Promise<void>;
  private _resolveLoadingPromise!: () => void;

  constructor({ refDataLoader }: { refDataLoader?: RefDataLoader }) {
    this.#references = {};
    this.#refNames = [];
    this.#links = {};
    this.#onUpdates = new Set();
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
   * @returns Function that removes the callback.
   */
  listenOnUpdate = (cb: () => void): (() => void) => {
    this.#onUpdates.add(cb);
    return () => {
      this.#onUpdates.delete(cb);
    };
  };

  /** Changes with every update, for `React.useSyncExternalStore` */
  getVersion = (): number => this.#version;

  #notify(): void {
    this.#version++;
    for (const cb of this.#onUpdates) {
      cb();
    }
  }

  /**
   * Count a link to a reference.
   *
   * @param name - Name of the reference.
   * @param id - Identifies the link. A link is counted once.
   * @returns Function that removes the link.
   */
  addLink = (name: string, id: string | symbol): (() => void) => {
    const nameKey = name.toLocaleLowerCase();
    const links = (this.#links[nameKey] ??= new Set());
    links.add(id);
    this.#notify();
    return () => {
      links.delete(id);
      this.#notify();
    };
  };

  /**
   * Get the element id of a link.
   *
   * @returns `undefined` when the link was not added.
   */
  getLinkId = (name: string, id: string | symbol): string | undefined => {
    const nameKey = name.toLocaleLowerCase();
    const index = [...(this.#links[nameKey] ?? [])].indexOf(id);
    return index < 0 ? undefined : `${this.getItemId(name)}_${index + 1}`;
  };

  /** Position of a reference in the list, from 1 */
  getNumber = (name: string): number =>
    this.#refNames.indexOf(name.toLocaleLowerCase()) + 1;

  getItemId = (name: string): string =>
    `${this.getNumber(name)}_${name.toLocaleLowerCase()}`;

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
  ): React.ReactNode => this.loaded ? callback(this) : (
    // It keeps its first result, so it can't be used after loading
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
    let payload: StoredReference = { name };
    const nameKey = name.toLocaleLowerCase();
    if (nameKey in this.#references) {
      isNew = false;
      prevPayload = payload = this.#references[nameKey];
    } else {
      this.#refNames.push(nameKey);
    }
    payload = { ...payload, ...reference };
    if (isNew || !isEqual(prevPayload, payload)) {
      this.#references[nameKey] = payload;
      this.#notify();
    }
    if (incr) {
      this.addLink(name, Symbol(name));
    }
    const itemId = this.getItemId(name);
    return {
      number: this.getNumber(name),
      itemId,
      linkId: `${itemId}_${this.#links[nameKey]?.size ?? 0}`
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
      const itemId = `${rn0 + 1}_${nameKey}`;
      return {
        ...this.#references[nameKey],
        number: rn0 + 1,
        itemId,
        linkIds: Array.from(
          this.#links[nameKey] ?? [],
          (_, index) => `${itemId}_${index + 1}`
        )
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
  return React.useMemo(
    () => new ReferenceObject({ refDataLoader }),
    // cacheKey is only for refreshing the memoized ReferenceObject
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [refDataLoader, cacheKey]
  );
}

export default React.createContext<ReferenceObject | null>(null);
