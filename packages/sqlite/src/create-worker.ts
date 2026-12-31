/**
 * Start a worker that runs SQLite queries.
 *
 * This is a file of its own because Jest, which other projects test with,
 * can't load `import.meta`; they replace the file with a stub.
 */
export default function createWorker(): Worker {
  // both Vite and webpack 5 bundle the worker because of this pattern
  return new Worker(new URL('./worker', import.meta.url), {type: 'module'});
}
