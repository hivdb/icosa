/**
 * Download a text file.
 *
 * @param url - Address of the file
 * @returns Promise resolving to its content. It rejects if the server answers
 *   with an error, so that an error page is never taken for the file.
 */
export default async function fetchText(url: string): Promise<string> {
  const resp = await fetch(url);
  if (!resp.ok) {
    throw new Error(`Unable to load ${url} (HTTP ${resp.status})`);
  }
  return await resp.text();
}
