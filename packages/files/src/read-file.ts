import {ungzip} from 'pako';

/** Every gzip file starts with these bytes */
const GZIP_MAGIC = [0x1f, 0x8b];

/**
 * Types of gzip files. It depends on the browser and the operating system which
 * one a file has.
 */
export const GZIP_TYPES: readonly string[] = [
  'application/gzip', 'application/x-gzip'
];

/**
 * Read a file as text, supporting gzip compressed files.
 *
 * @param file - File object to read.
 * @returns Promise resolving to file contents as string. It rejects if the file
 *   can't be read or is a damaged gzip file.
 */
export default function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error ?? new Error('Unable to read file'));
    reader.onload = () => {
      try {
        let content = new Uint8Array(reader.result as ArrayBuffer);
        if (GZIP_MAGIC.every((byte, idx) => content[idx] === byte)) {
          content = ungzip(content);
        }
        resolve(new TextDecoder().decode(content));
      }
      catch (error) {
        reject(new Error(
          `Unable to unzip ${file.name}: ${String(error)}`, {cause: error}
        ));
      }
    };
    reader.readAsArrayBuffer(file);
  });
}
