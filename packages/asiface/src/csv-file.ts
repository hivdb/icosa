/**
 * Whether a file may be a CSV file. Windows calls these files Excel files where
 * Excel is installed, and some systems don't know their type at all.
 */
export default function isCSVFile(file: File): boolean {
  return (
    /^text\/.+$|^application\/(vnd\.ms-excel|csv)$|^$/.test(file.type)
  );
}
