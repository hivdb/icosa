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

/** Content of a page, with the addresses its images and links start with. */
export interface CMSPage {
  pageName: string;
  imagePrefix: string;
  cmsPrefix: string;
  [key: string]: any;
}

/** What the hooks return: the content or an error, is pending, has error */
export type CMSResult<T> = [T | Error | null, boolean, boolean | null];

export interface CMSOptions {
  /** Whose stage to use when a page is rendered without a browser */
  serverHostname?: string;
}

const DEFAULT_SERVER_HOSTNAME = 'hivdb.stanford.edu';

function getStage(
  stages: CMSStages,
  serverHostname = DEFAULT_SERVER_HOSTNAME
): string {
  const hostname = (window as any).__SERVER_RENDERING ?
    serverHostname : window.location.hostname;
  return stages[hostname] || stages['*'];
}

function assertFound(resp: Response, message: string) {
  // The storage answers 403 for a file that does not exist
  if (resp.status === 403 || resp.status === 404) {
    throw new Error(message);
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

const loadText = memoizeLoader(async (path: string, stage: string) => {
  const resp = await fetch(`https://${stage}/${path}`);
  assertFound(resp, `Page not found: ${path}`);
  return await resp.text();
});

/**
 * React hook to load a text file from the CMS.
 *
 * @param path - The file to load.
 * @param config - Configuration with the stages.
 * @returns Tuple of [content or error, is pending, has error].
 */
export function useCMS(
  path: string,
  config: CMSConfig
): [string | Error | null, boolean, boolean] {
  const [payload, setPayload] = useState<
    [string | Error | null, boolean, boolean]
  >([null, true, false]);
  const stages = config?.cmsStages;

  useEffect(
    () => {
      if (!stages) {
        return;
      }
      let mounted = true;
      loadText(path, getStage(stages))
        .then(data => mounted ? setPayload([data, false, false]) : null)
        .catch(error => mounted ? setPayload([error, false, true]) : null);
      return () => { mounted = false; };
    },
    [stages, path]
  );

  return payload;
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
    async (pageName: string): Promise<CMSPage> => {
      const [resp, stage] = await fetchCMS(`pages/${pageName}.json`);
      assertFound(resp, `Page not found: ${pageName}`);
      return {
        ...await resp.json(),
        pageName,
        imagePrefix: `https://${stage}/images/`,
        cmsPrefix: `https://${stage}/`
      };
    }
  );

  /**
   * Load a page, with `props` added to it. Each call returns a new promise and
   * a new object, so the caller may use them as the state of a component.
   */
  async function loadPage(
    pageName: string,
    props: Record<string, any> = {}
  ): Promise<CMSPage> {
    return {...await loadPageOnce(pageName), ...props};
  }

  /** React hook to load a page, unless `skip` is set. */
  function usePage(pageName: string, skip = false): CMSResult<CMSPage> {
    const [payload, setPayload] = useState<CMSResult<CMSPage>>(
      [null, true, null]
    );

    useEffect(
      () => {
        if (skip) {
          return;
        }
        let mounted = true;
        loadPage(pageName)
          .then(page => mounted ? setPayload([page, false, false]) : null)
          .catch(error => mounted ? setPayload([error, false, true]) : null);
        return () => { mounted = false; };
      },
      [pageName, skip]
    );

    return payload;
  }

  return {
    fetchCMS,
    loadBinary,
    loadPage,
    usePage,
    getFullLink: (path: string) => (
      `https://${getStage(stages, serverHostname)}/${path}`
    )
  };
}
