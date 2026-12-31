declare module 'svg-crowbar/dist/esm/inputProcessor' {
  /** Get the source of an SVG with the styles of the page */
  export default function getSource(
    svg: SVGElement,
    options?: {css?: 'inline' | 'internal' | 'none'}
  ): {
    top: number;
    left: number;
    width: number;
    height: number;
    class: string | null;
    id: string | null;
    childElementCount: number;
    source: string;
  };
}
