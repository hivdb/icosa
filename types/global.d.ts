/// <reference types="vite/client" />

declare module '*.module.scss' {
  const classes: { readonly [key: string]: string };
  export default classes;
}

declare module 'found/RouterContext' {
  /** Context of `useRouter`, for tests and stories */
  const RouterContext: import('react').Context<
    import('found').RouterState | null
  >;
  export default RouterContext;
}

interface Window {
  /** Node environment string injected at build time */
  __NODE_ENV?: string;
}
