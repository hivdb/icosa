import {useEffect, useState} from 'react';
import memoize from 'lodash/memoize';

/**
 * Where the content is, without "https://", by the host name of the website.
 * "*" is for all other host names.
 */
export type CMSStages = Record<string, string>;

/** Shape of the CMS stage configuration. */
export interface CMSConfig {
  cmsStages: CMSStages;
}

/** Any value of a JSON file */
export type JSONValue =
  | string
  | number
  | boolean
  | null
  | JSONValue[]
  | JSONObject;

/** An object of a JSON file, such as a page of the CMS */
export interface JSONObject {
  [key: string]: JSONValue;
}

/** What is added to a page: where its images and links start. */
export interface CMSPageInfo {
  pageName: string;
  imagePrefix: string;
  cmsPrefix: string;
}

/**
 * A page of the CMS.
 *
 * @typeParam Content - The fields in the JSON file of the page.
 */
export type CMSPage<Content extends object = JSONObject> =
  Content & CMSPageInfo;

/** What the hooks return: the content or an error, is pending, has error */
export type CMSResult<T> = [T | Error | null, boolean, boolean | null];

/** Options of {@link createCMS} */
export interface CMSOptions {
  /** Whose stage to use when a page is rendered without a browser */
  serverHostname?: string;
}

declare global {
  interface Window {
    /** Set by the website when it renders pages without a browser */
    __SERVER_RENDERING?: boolean;
  }
}

const DEFAULT_SERVER_HOSTNAME = 'hivdb.stanford.edu';

/** The stage of the current website, or of `serverHostname` */
function getStage(
  stages: CMSStages,
  serverHostname = DEFAULT_SERVER_HOSTNAME
): string {
  const hostname = window.__SERVER_RENDERING ?
    serverHostname : window.location.hostname;
  return stages[hostname] || stages['*'];
}

/** Throw `message` for a missing file, and another error if loading failed */
function assertFound(resp: Response, message: string) {
  // The storage answers 403 for a file that does not exist
  if (resp.status === 403 || resp.status === 404) {
    throw new Error(message);
  }
  if (resp.status >= 400) {
    throw new Error(`Failed to load ${resp.url} (HTTP ${resp.status})`);
  }
}

/** Remember what was loaded, but try again after a failure */
function memoizeLoader<A extends string[], T>(
  loader: (...args: A) => Promise<T>
): (...args: A) => Promise<T> {
  const load = memoize(loader, (...args: A) => JSON.stringify(args));
  return (...args) => {
    const promise = load(...args);
    promise.catch(() => load.cache.delete(JSON.stringify(args)));
    return promise;
  };
}

/** Load a text file of a stage */
const loadText = memoizeLoader(async (path: string, stage: string) => {
  const resp = await fetch(`https://${stage}/${path}`);
  assertFound(resp, `Page not found: ${path}`);
  return await resp.text();
});

/**
 * React hook to load a text file from the CMS. When `path` changes, it returns
 * the previous content until the new one is there.
 *
 * @param path - The file to load. Nothing is loaded if it is empty.
 * @param config - Configuration with the stages.
 * @returns Tuple of [content or error, is pending, has error].
 */
export function useCMS(
  path: string | undefined,
  config: CMSConfig
): [string | Error | null, boolean, boolean] {
  const [payload, setPayload] = useState<
    [string | Error | null, boolean, boolean]
  >([null, true, false]);
  const stages = config?.cmsStages;

  useEffect(
    () => {
      if (!stages || !path) {
        return;
      }
      let mounted = true;
      loadText(path, getStage(stages))
        .then(data => mounted ? setPayload([data, false, false]) : null)
        .catch((error: Error) => mounted ? setPayload([error, false, true]) : null);
      return () => { mounted = false; };
    },
    [stages, path]
  );

  return path ? payload : [null, false, false];
}

/**
 * Get the address of a file in the CMS.
 *
 * @param path - The path of the file.
 * @param config - Configuration with the stages.
 */
export function getFullLink(path: string, config: CMSConfig): string {
  return `https://${getStage(config.cmsStages)}/${path}`;
}

/**
 * Create the functions with which a website loads its content.
 *
 * @param stages - Where the content is, by the host name of the website.
 */
export function createCMS(
  stages: CMSStages,
  {serverHostname}: CMSOptions = {}
) {
  /** Fetch a file. Also returns the stage it came from. */
  async function fetchCMS(path: string): Promise<[Response, string]> {
    const stage = getStage(stages, serverHostname);
    return [await fetch(`https://${stage}/${path}`), stage];
  }

  const loadBinary = memoizeLoader(async (resPath: string) => {
    const [resp] = await fetchCMS(resPath);
    assertFound(resp, `Resource not found: ${resPath}`);
    return {payload: await resp.arrayBuffer(), resPath};
  });

  const loadPageOnce = memoizeLoader(
    async (pageName: string): Promise<JSONObject & CMSPageInfo> => {
      const [resp, stage] = await fetchCMS(`pages/${pageName}.json`);
      assertFound(resp, `Page not found: ${pageName}`);
      return {
        ...await resp.json() as JSONObject,
        pageName,
        imagePrefix: `https://${stage}/images/`,
        cmsPrefix: `https://${stage}/`
      };
    }
  );

  /**
   * Load a page, with `props` added to it. Each call returns a new promise and
   * a new object, so the caller may use them as the state of a component.
   *
   * @typeParam Content - The fields in the JSON file of the page. They are not
   *   checked.
   * @typeParam Props - The fields to add.
   */
  async function loadPage<
    Content extends object = JSONObject,
    Props extends object = object
  >(
    pageName: string,
    props?: Props
  ): Promise<CMSPage<Content> & Props> {
    const page = await loadPageOnce(pageName);
    return {...page as CMSPage<Content>, ...props as Props};
  }

  /**
   * React hook to load a page, unless `skip` is set. When `pageName` changes,
   * it returns the previous page until the new one is there.
   *
   * @typeParam Content - The fields in the JSON file of the page. They are not
   *   checked.
   */
  function usePage<Content extends object = JSONObject>(
    pageName: string,
    skip = false
  ): CMSResult<CMSPage<Content>> {
    const [payload, setPayload] = useState<CMSResult<CMSPage<Content>>>(
      [null, true, null]
    );

    useEffect(
      () => {
        if (skip) {
          return;
        }
        let mounted = true;
        loadPage<Content>(pageName)
          .then(page => mounted ? setPayload([page, false, false]) : null)
          .catch((error: Error) => mounted ? setPayload([error, false, true]) : null);
        return () => { mounted = false; };
      },
      [pageName, skip]
    );

    return payload;
  }

  /**
   * React hook to load a page that the component can't do without.
   *
   * @typeParam Content - The fields in the JSON file of the page. They are not
   *   checked.
   * @returns The page, or null until it is there.
   * @throws If the page could not be loaded, for the nearest error boundary.
   */
  function useLoadedPage<Content extends object = JSONObject>(
    pageName: string
  ): CMSPage<Content> | null {
    const [page] = usePage<Content>(pageName);
    if (page instanceof Error) {
      throw page;
    }
    return page;
  }

  return {
    fetchCMS,
    loadBinary,
    loadPage,
    usePage,
    useLoadedPage,
    getFullLink: (path: string) => (
      `https://${getStage(stages, serverHostname)}/${path}`
    )
  };
}
