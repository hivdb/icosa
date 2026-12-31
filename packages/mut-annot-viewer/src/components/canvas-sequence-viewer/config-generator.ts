import {getColorHex} from '@hivdb/colors';
import type {LegendContextValue} from '../legend-context';

import type {AnnotStyle, SeqFragment, SeqViewerSize} from '../../types';
import type {AnnotPositionLookup, UnderscoreAnnotLocations} from './funcs';

const BASE_SIZE_PIXEL_MAP: Record<SeqViewerSize, number> = {
  large: 40,
  middle: 32,
  small: 24
};

const FONT_FAMILY = 'Source Sans Pro';

/**
 * Preload fonts used by the canvas sequence viewer to avoid layout
 * shifts when the canvas is first rendered.
 */
export async function preloadFonts(): Promise<void> {
  await document.fonts.load(`bold 16px "${FONT_FAMILY}"`);
  await document.fonts.load(`italic 16px "${FONT_FAMILY}"`);
  await document.fonts.load(`16px "${FONT_FAMILY}"`);
}

/** Annotation styles which are drawn as a shape in the box of a position. */
export type BoxAnnotStyle = Extract<AnnotStyle, 'colorBox' | 'circleInBox'>;

/** A point or an offset on the canvas, in pixels. */
export interface Coord {
  x: number;
  y: number;
}

/** Top left and bottom right corners of a rectangle. */
export interface CoordPair {
  startCoord: Coord;
  endCoord: Coord;
}

/** No point, where the fields of one can be read: they are undefined */
type NoCoord = {[K in keyof Coord]?: undefined};

/** The underscore annotation at a point; empty if there is none. */
export type UnderscoreAnnotAtCoord =
  | (Coord & {annotName: string})
  | (NoCoord & {annotName?: undefined});

/** An amino acid shown below the box of a position. */
export interface AnnotatedAA {
  aminoAcid: string;
  offsetPixel: Coord;
  color: string;
}

/** Options for {@link ConfigGenerator}. */
export interface ConfigGeneratorOptions {
  sizeName: SeqViewerSize;
  canvasWidthPixel: number;
  seqFragment: SeqFragment;
  colorBoxPositions: AnnotPositionLookup;
  circleInBoxPositions: AnnotPositionLookup;
  underscoreAnnotLocations: UnderscoreAnnotLocations;
  underscoreAnnotNames: string[];
  aminoAcidsAnnotPositions: AnnotPositionLookup[];
  aminoAcidsCatNames: string[];
  aminoAcidsOverrideColors: string[];
}

/**
 * Calculate the height which the annotations below the boxes need in each row.
 *
 * @returns Height in pixels by row: the height of the position with the most
 *   annotations.
 */
function calcAnnotsHeightPerRow({
  seqFragment: [absPosStart],
  numRows,
  numCols,
  underscoreAnnotLocations: {matrix},
  aminoAcidsAnnotPositions,
  underscoreAnnotOuterSize,
  aminoAcidAnnotOuterSize
}: Pick<
  ConfigGeneratorOptions,
  'seqFragment' | 'underscoreAnnotLocations' | 'aminoAcidsAnnotPositions'
> & {
  numRows: number;
  numCols: number;
  underscoreAnnotOuterSize: number;
  aminoAcidAnnotOuterSize: number;
}): number[] {
  const heights: number[] = [];
  for (let r = 0; r < numRows; r ++) {
    const posStart = r * numCols + absPosStart;
    const posEnd = (r + 1) * numCols + absPosStart - 1;
    const heightPerPos = new Array<number>(numCols).fill(0);
    for (let pos = posStart; pos <= posEnd; pos ++) {
      const posLocs = matrix[pos - 1] ?? [];
      heightPerPos[pos - posStart] += posLocs.length * underscoreAnnotOuterSize;
    }
    for (const positions of aminoAcidsAnnotPositions) {
      for (const [pos,, aas] of Object.values(positions)) {
        if (pos < posStart) {
          continue;
        }
        else if (pos > posEnd) {
          break;
        }
        heightPerPos[pos - posStart] += aas.length * aminoAcidAnnotOuterSize;
      }
    }
    heights.push(Math.max(...heightPerPos));
  }
  return heights;
}

/**
 * Generate rendering configuration for the sequence viewer. The class is a
 * collection of calculated values used throughout the canvas layers.
 */
export default class ConfigGenerator implements ConfigGeneratorOptions {

  readonly fontFamily = FONT_FAMILY;

  // what to show
  readonly sizeName: SeqViewerSize;
  readonly canvasWidthPixel: number;
  readonly seqFragment: SeqFragment;
  readonly colorBoxPositions: AnnotPositionLookup;
  readonly circleInBoxPositions: AnnotPositionLookup;
  readonly underscoreAnnotLocations: UnderscoreAnnotLocations;
  readonly underscoreAnnotNames: string[];
  readonly aminoAcidsAnnotPositions: AnnotPositionLookup[];
  readonly aminoAcidsCatNames: string[];
  readonly aminoAcidsOverrideColors: string[];

  // sizes
  readonly baseSizePixel: number;
  readonly posItemSizePixel: number;
  readonly horizontalMarginPixel: number;
  readonly verticalMarginPixel: number;
  readonly underscoreAnnotHeightPixel: number;
  readonly underscoreAnnotMarginPixel: number;
  readonly circleInBoxRadiusPixel: number;
  readonly strokeWidthPixel: number;
  readonly posItemOuterWidthPixel: number;
  readonly posItemOuterHeightPixel: number;
  readonly refAAFontSizePixel: number;
  readonly posNumFontSizePixel: number;
  readonly hoverTextFontSizePixel: number;
  readonly aminoAcidAnnotFontSizePixel: number;
  readonly aminoAcidAnnotHeightPixel: number;
  readonly aminoAcidAnnotMarginPixel: number;

  // grid
  readonly numCols: number;
  readonly numRows: number;
  readonly numPosPerPage: number;
  readonly underscoreAnnotOffsetYPixelPerRow: number[];
  readonly canvasHeightPixel: number;

  // offsets
  readonly posItemOffsetYPixelPerRow: number[];
  readonly refAAOffsetPixel: Coord;
  readonly posNumOffsetPixel: Coord;
  readonly hoverPosNumOffsetPixel: Coord;
  readonly hoverUnderscoreAnnotOffsetPixel: Coord;
  readonly circleInBoxOffsetPixel: Coord;

  // colors
  readonly posNumColor = '#444';
  readonly hoverTextColor = '#222';
  readonly refAADarkColor = '#000';
  readonly refAALightColor = '#fff';
  readonly strokeDefaultColor = '#ddd';
  readonly strokeDefaultColorHovering = '#777';
  readonly backgroundDefaultColor = '#ddd';
  readonly backgroundDefaultColorHovering = '#ddd';
  readonly circleInBoxLightColor = '#fff';
  readonly circleInBoxDarkColor = '#000';
  readonly selectedStrokeColor = '#235fc5';
  readonly selectedBackgroundColor = 'rgba(35, 95, 197, .4)';

  /**
   * Calculate all sizes and offsets from the options.
   */
  constructor({
    sizeName,
    canvasWidthPixel,
    seqFragment,
    colorBoxPositions,
    circleInBoxPositions,
    underscoreAnnotLocations,
    underscoreAnnotNames,
    aminoAcidsAnnotPositions,
    aminoAcidsCatNames,
    aminoAcidsOverrideColors
  }: ConfigGeneratorOptions) {
    this.sizeName = sizeName;
    this.canvasWidthPixel = canvasWidthPixel;
    this.seqFragment = seqFragment;
    this.colorBoxPositions = colorBoxPositions;
    this.circleInBoxPositions = circleInBoxPositions;
    this.underscoreAnnotLocations = underscoreAnnotLocations;
    this.underscoreAnnotNames = underscoreAnnotNames;
    this.aminoAcidsAnnotPositions = aminoAcidsAnnotPositions;
    this.aminoAcidsCatNames = aminoAcidsCatNames;
    this.aminoAcidsOverrideColors = aminoAcidsOverrideColors;

    // sizes, relative to the size of the box of a position
    const baseSizePixel = BASE_SIZE_PIXEL_MAP[sizeName];
    this.baseSizePixel = baseSizePixel;
    this.posItemSizePixel = baseSizePixel;
    this.horizontalMarginPixel = baseSizePixel / 5;
    this.verticalMarginPixel = baseSizePixel / 3;
    this.underscoreAnnotHeightPixel = baseSizePixel / 8;
    this.underscoreAnnotMarginPixel = baseSizePixel / 8;
    this.circleInBoxRadiusPixel = baseSizePixel * 0.3;
    this.strokeWidthPixel = baseSizePixel / 16;
    this.posItemOuterWidthPixel = this.horizontalMarginPixel + baseSizePixel;
    this.posItemOuterHeightPixel = this.verticalMarginPixel + baseSizePixel;
    this.refAAFontSizePixel = baseSizePixel / 2;
    this.posNumFontSizePixel = baseSizePixel / 3;
    this.hoverTextFontSizePixel = baseSizePixel / 2;
    this.aminoAcidAnnotFontSizePixel = baseSizePixel * 0.45;
    this.aminoAcidAnnotHeightPixel = baseSizePixel * 0.45;
    this.aminoAcidAnnotMarginPixel = baseSizePixel / 32;

    // grid: as many columns as fit into the canvas
    const [posStart, posEnd] = seqFragment;
    const seqFragmentLen = posEnd - posStart + 1;
    this.numCols = Math.max(
      1, Math.floor(canvasWidthPixel / this.posItemOuterWidthPixel)
    );
    this.numRows = Math.ceil(seqFragmentLen / this.numCols);
    this.numPosPerPage = this.numCols * 10;

    // height of the canvas
    const underscoreAnnotOuterSize = (
      this.underscoreAnnotMarginPixel + this.underscoreAnnotHeightPixel
    );
    this.underscoreAnnotOffsetYPixelPerRow = calcAnnotsHeightPerRow({
      seqFragment,
      numRows: this.numRows,
      numCols: this.numCols,
      underscoreAnnotLocations,
      aminoAcidsAnnotPositions,
      underscoreAnnotOuterSize,
      aminoAcidAnnotOuterSize: (
        this.aminoAcidAnnotMarginPixel + this.aminoAcidAnnotHeightPixel
      )
    });
    this.canvasHeightPixel = (
      this.verticalMarginPixel +
      this.numRows * this.posItemOuterHeightPixel +
      this.underscoreAnnotOffsetYPixelPerRow.reduce((sum, px) => sum + px, 0) +
      this.verticalMarginPixel +
      underscoreAnnotNames.length * underscoreAnnotOuterSize
    );

    // offsets of the rows, and of the parts of a box
    this.posItemOffsetYPixelPerRow = [];
    let posItemOffsetY = this.verticalMarginPixel;
    for (const annotsHeight of this.underscoreAnnotOffsetYPixelPerRow) {
      this.posItemOffsetYPixelPerRow.push(posItemOffsetY);
      posItemOffsetY += this.posItemOuterHeightPixel;
      posItemOffsetY += annotsHeight;
    }
    this.refAAOffsetPixel = {
      x: 0,
      y: baseSizePixel / 8
    };
    this.posNumOffsetPixel = {
      x: baseSizePixel / 12,
      y: baseSizePixel / 20
    };
    this.hoverPosNumOffsetPixel = {
      x: 0,
      y: baseSizePixel * -0.2
    };
    this.hoverUnderscoreAnnotOffsetPixel = {
      x: 0,
      y: baseSizePixel * -0.5
    };
    this.circleInBoxOffsetPixel = {
      x: baseSizePixel / 2,
      y: baseSizePixel / 2 + baseSizePixel / 12
    };
  }

  /**
   * Convert a position range into start/end coordinate pairs.
   *
   * @param posStart - Start position.
   * @param posEnd - End position.
   * @param locIndex - Annotation location index.
   * @returns Array of coordinate pair objects.
   */
  posRange2CoordPairs = (posStart: number, posEnd: number, locIndex: number): CoordPair[] => {
    const {
      numCols,
      posItemSizePixel,
      underscoreAnnotHeightPixel,
      underscoreAnnotMarginPixel,
      seqFragment: [absPosStart, absPosEnd]
    } = this;
    posStart = Math.max(absPosStart, posStart);
    posEnd = Math.min(absPosEnd, posEnd);
    if (posEnd < posStart) {
      return [];
    }
    const coordPairs: CoordPair[] = [];
    const offsetY = (
      posItemSizePixel + underscoreAnnotMarginPixel +
      locIndex * (underscoreAnnotHeightPixel + underscoreAnnotMarginPixel)
    );
    const endOffsetY = offsetY + underscoreAnnotHeightPixel;
    let startCoord = this.calcCoord(posStart);
    let endCoord: Coord;
    for (
      let breakPos = (
        Math.ceil((posStart - absPosStart + 1) / numCols) *
        numCols + absPosStart - 1
      );
      breakPos < posEnd;
      breakPos += numCols
    ) {
      endCoord = this.calcCoord(breakPos);
      endCoord.x += posItemSizePixel;
      startCoord.y += offsetY;
      endCoord.y += endOffsetY;
      coordPairs.push({startCoord, endCoord});
      startCoord = this.calcCoord(breakPos + 1);
    }
    endCoord = this.calcCoord(posEnd);
    endCoord.x += posItemSizePixel;
    startCoord.y += offsetY;
    endCoord.y += endOffsetY;
    coordPairs.push({startCoord, endCoord});
    return coordPairs;
  };

  /**
   * Resolve coordinates for an amino-acid annotation at a position.
   *
   * @param pos - Sequence position.
   * @param aaOffsetIndex - Offset index of the amino acid.
   * @returns Coordinate object.
   */
  posAA2Coord = (pos: number, aaOffsetIndex: number): Coord => {
    const {
      posItemSizePixel,
      underscoreAnnotLocations,
      underscoreAnnotHeightPixel,
      underscoreAnnotMarginPixel,
      aminoAcidAnnotHeightPixel,
      aminoAcidAnnotMarginPixel
    } = this;
    const usOuterSize = (
      underscoreAnnotHeightPixel + underscoreAnnotMarginPixel
    );
    const aaOuterSize = (
      aminoAcidAnnotHeightPixel + aminoAcidAnnotMarginPixel
    );
    const posLocs = underscoreAnnotLocations.matrix[pos - 1] ?? [];
    return {
      x: 0,
      y: (
        posItemSizePixel + underscoreAnnotMarginPixel +
        posLocs.length * usOuterSize +
        aaOffsetIndex * aaOuterSize
      )
    };
  };

  /**
   * Convert a sequence position to canvas coordinates.
   *
   * @param pos - Sequence position; must be in the displayed fragment.
   * @returns Coordinates of the top left corner of its box.
   */
  private calcCoord(pos: number): Coord {
    const {
      seqFragment: [posStart],
      horizontalMarginPixel: hMargin,
      posItemSizePixel: boxSize,
      posItemOffsetYPixelPerRow: offsetYPerRow,
      numCols
    } = this;
    const colNumber0 = (pos - posStart) % numCols;
    const rowNumber0 = Math.floor((pos - posStart) / numCols);
    return {
      x: colNumber0 * (hMargin + boxSize) + hMargin,
      y: offsetYPerRow[rowNumber0]
    };
  }

  /**
   * Convert a sequence position to canvas coordinates.
   *
   * @param pos - Sequence position.
   * @returns Coordinates of the top left corner of its box, or an empty object
   *   if the position is not in the displayed fragment.
   */
  pos2Coord = (pos: number): Coord | NoCoord => {
    const [posStart, posEnd] = this.seqFragment;
    return pos < posStart || pos > posEnd ? {} : this.calcCoord(pos);
  };

  /**
   * Find the underscore annotation at a point.
   *
   * @returns Its name and the top left corner of its line, or an empty object.
   */
  coord2UnderscoreAnnot = (x: number, y: number): UnderscoreAnnotAtCoord => {
    const {
      posItemSizePixel,
      underscoreAnnotHeightPixel,
      underscoreAnnotMarginPixel,
      underscoreAnnotLocations: {matrix}
    } = this;
    const offsetY = posItemSizePixel + underscoreAnnotMarginPixel;
    const usHeight = underscoreAnnotHeightPixel + underscoreAnnotMarginPixel;

    const pos = this.coord2Pos(x, y);
    if (pos == null) {
      return {};
    }
    const posAnnots = matrix[pos - 1] ?? [];
    const {x: baseX, y: baseY} = this.calcCoord(pos);
    const relY = y - baseY - offsetY;
    const locIdx = Math.floor(relY / usHeight);
    const annotName = posAnnots[locIdx];
    if (annotName !== undefined) {
      return {
        annotName,
        x: baseX,
        y: baseY + offsetY + locIdx * usHeight
      };
    }
    return {};
  };

  /**
   * Find the position at a point. The space around a box counts as the box.
   *
   * @returns The position, or `null` if the point is outside of the canvas.
   */
  coord2Pos = (x: number, y: number): number | null => {
    const {
      canvasWidthPixel: canvasWidth,
      canvasHeightPixel: canvasHeight,
      horizontalMarginPixel: hMargin,
      posItemSizePixel: boxSize,
      posItemOffsetYPixelPerRow: offsetYPerRow,
      seqFragment: [posStart, posEnd],
      numCols
    } = this;
    if (
      x < 0 || x > canvasWidth ||
      y < 0 || y > canvasHeight
    ) {
      return null;
    }
    x += hMargin / 2;
    // const offsetX = (x - hMargin) % (hMargin + boxSize);
    // if (offsetX > boxSize) {
    //   return null;
    // }
    // const offsetY = (y - vMargin) % (vMargin + boxSize);
    // if (offsetY > boxSize) {
    //   return null;
    // }
    let colNumber0 = Math.floor((x - hMargin) / (hMargin + boxSize));
    if (colNumber0 < 0) {
      colNumber0 = 0;
    }
    else if (colNumber0 >= numCols) {
      colNumber0 = numCols - 1;
    }
    let rowNumber0 = 0;
    while (offsetYPerRow[rowNumber0] < y) {
      rowNumber0 ++;
    }
    rowNumber0 --;

    const pos = rowNumber0 * numCols + colNumber0 + posStart;
    if (pos < posStart) {
      return posStart;
    }
    else if (pos > posEnd) {
      return posEnd;
    }
    return pos;
  };

  /** Returns the annotated positions of an annotation style. */
  getAnnotPosLookup(annotStyle: BoxAnnotStyle): AnnotPositionLookup {
    return annotStyle === 'colorBox' ?
      this.colorBoxPositions :
      this.circleInBoxPositions;
  }

  /**
   * Retrieve amino-acid annotations for a given position.
   *
   * @param pos - Sequence position.
   * @returns Array of amino acid definitions with colors and offsets.
   */
  getAnnotatedAAs = (pos: number): AnnotatedAA[] => {
    const aaDefs: AnnotatedAA[] = [];
    let globalIdxOffset = 0;
    const {aminoAcidsOverrideColors} = this;
    for (const lookup of this.aminoAcidsAnnotPositions) {
      const posDef = lookup[pos];
      if (!posDef) {
        continue;
      }
      const [, colorIdx, aas] = posDef;
      const color =
        aminoAcidsOverrideColors[colorIdx] ||
        getColorHex(colorIdx, 'dark');
      for (let idx = 0; idx < aas.length; idx ++) {
        const aminoAcid = aas[idx];
        aaDefs.push({
          aminoAcid,
          offsetPixel: this.posAA2Coord(pos, idx + globalIdxOffset),
          color
        });
      }
      globalIdxOffset += aas.length;
    }
    return aaDefs;
  };

  /** Tells if a position has an annotation of this style. */
  isPositionAnnotated = (pos: number, annotStyle: BoxAnnotStyle): boolean => {
    const lookup = this.getAnnotPosLookup(annotStyle);
    return pos in lookup;
  };

  /** Returns the color index of a position, if it is annotated. */
  getColorIndex = (pos: number, annotStyle: BoxAnnotStyle): number | undefined => {
    const lookup = this.getAnnotPosLookup(annotStyle);
    return lookup[pos]?.[1];
  };

  /** Returns the color index of an underscore annotation. */
  getUnderscoreAnnotColorIndex = (annotName: string): number => {
    return this.underscoreAnnotNames.indexOf(annotName);
  };

  /** Returns the border color of the box of a position. */
  getStrokeColor = (pos: number, hovering: boolean, annotStyle: BoxAnnotStyle = 'colorBox'): string => {
    if (hovering) {
      return this.strokeDefaultColorHovering;
    }
    else {
      const colorIdx = this.getColorIndex(pos, annotStyle);
      if (colorIdx !== undefined) {
        return getColorHex(colorIdx, 'dark');
      }
      return this.strokeDefaultColor;
    }
  };

  /**
   * Get reference amino acid color for a given position.
   * @param pos - Sequence position.
   * @returns Hex color string.
   */
  getRefAAColor = (pos: number): string => {
    if (
      !this.isPositionAnnotated(pos, 'colorBox') &&
      this.isPositionAnnotated(pos, 'circleInBox')
    ) {
      return this.refAALightColor;
    }
    return this.refAADarkColor;
  };

  /**
   * Resolve background color for a position.
   *
   * @param pos - Sequence position.
   * @param hovering - Whether the position is currently hovered.
   * @param annotStyle - Annotation style to consider.
   */
  getBgColor = (pos: number, hovering: boolean, annotStyle: BoxAnnotStyle = 'colorBox'): string => {
    if (hovering) {
      return this.backgroundDefaultColorHovering;
    }
    else if (annotStyle === 'circleInBox') {
      if (this.isPositionAnnotated(pos, 'colorBox')) {
        return this.circleInBoxLightColor;
      }
      return this.circleInBoxDarkColor;
    }
    else {
      const colorIdx = this.getColorIndex(pos, annotStyle);
      if (colorIdx !== undefined) {
        return getColorHex(colorIdx, 'light');
      }
      return this.backgroundDefaultColor;
    }
  };

  /**
   * Get color for underscore annotations.
   *
   * @param annotName - Annotation identifier.
   */
  getUnderscoreAnnotColor = (annotName: string): string => {
    const colorIdx = this.getUnderscoreAnnotColorIndex(annotName);
    return getColorHex(colorIdx, 'med');
  };

  /**
   * Update legend context with calculated color lookups.
   * @param onUpdate - Callback to merge legend colors.
   */
  updateLegendContext = ({onUpdate}: Pick<LegendContextValue, 'onUpdate'>): void => {
    const {aminoAcidsOverrideColors} = this;
    const colorBoxAnnotColorIdx: Record<string, number> = {};
    for (const [, colorIdx, val] of Object.values(this.colorBoxPositions)) {
      colorBoxAnnotColorIdx[String(val)] = colorIdx;
    }
    const colorBoxAnnotColorLookup: Record<string, {stroke: string; bg: string}> = {};
    for (const [val, colorIdx] of Object.entries(colorBoxAnnotColorIdx)) {
      colorBoxAnnotColorLookup[val] = {
        stroke: getColorHex(colorIdx, 'dark'),
        bg: getColorHex(colorIdx, 'light')
      };
    }
    const underscoreAnnotColorLookup: Record<string, string> = {};
    for (const annotName of this.underscoreAnnotNames) {
      underscoreAnnotColorLookup[annotName] = (
        this.getUnderscoreAnnotColor(annotName)
      );
    }
    onUpdate({
      colorBoxAnnotColorLookup,
      underscoreAnnotColorLookup,
      aminoAcidsCatColorLookup: this.aminoAcidsCatNames
        .reduce<Record<string, string>>((acc, name, idx) => {
          acc[name] = (
            aminoAcidsOverrideColors[idx] ||
            getColorHex(idx, 'dark')
          );
          return acc;
        }, {})
    });
  };

}
