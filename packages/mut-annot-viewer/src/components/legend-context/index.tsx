import React from 'react';

/**
 * React context provider used to share legend color mappings between
 * components of the mutation annotation viewer.
 */

/** Colors by the name of an annotation or the category of an amino acid */
interface LegendColors {
  colorBoxAnnotColorLookup: Record<string, {stroke?: string; bg?: string}>;
  underscoreAnnotColorLookup: Record<string, string>;
  aminoAcidsCatColorLookup: Record<string, string>;
}

/** The current colors, and how to replace them. */
export interface LegendContextValue extends LegendColors {
  /** Replace the colors. */
  onUpdate: (colors: LegendColors) => void;
}

/** The colors; empty outside of a {@link LegendContext}. */
const Context = React.createContext<LegendContextValue>({
  colorBoxAnnotColorLookup: {},
  underscoreAnnotColorLookup: {},
  aminoAcidsCatColorLookup: {},
  onUpdate: () => {}
});

LegendContext.ContextObj = Context;
LegendContext.Consumer = Context.Consumer;

/**
 * Provider of the colors. The sequence viewer calculates them, and the legend
 * and the controls show them.
 */
export default function LegendContext({children}: {children?: React.ReactNode}) {

  const [
    colorBoxAnnotColorLookup,
    setColorBoxAnnotColorLookup
  ] = React.useState<Record<string, {stroke?: string; bg?: string}> >({});

  const [
    underscoreAnnotColorLookup,
    setUnderscoreAnnotColorLookup
  ] = React.useState<Record<string, string>>({});

  const [
    aminoAcidsCatColorLookup,
    setAminoAcidsCatColorLookup
  ] = React.useState<Record<string, string>>({});

  const handleUpdate = React.useCallback(
    ({
      colorBoxAnnotColorLookup,
      underscoreAnnotColorLookup,
      aminoAcidsCatColorLookup
    }: LegendColors) => {
      setColorBoxAnnotColorLookup(colorBoxAnnotColorLookup);
      setUnderscoreAnnotColorLookup(underscoreAnnotColorLookup);
      setAminoAcidsCatColorLookup(aminoAcidsCatColorLookup);
    },
    []
  );

  const context = React.useMemo(
    () => ({
      colorBoxAnnotColorLookup,
      underscoreAnnotColorLookup,
      aminoAcidsCatColorLookup,
      onUpdate: handleUpdate
    }),
    [
      colorBoxAnnotColorLookup,
      underscoreAnnotColorLookup,
      aminoAcidsCatColorLookup,
      handleUpdate
    ]
  );

  return <Context.Provider value={context}>
    {children}
  </Context.Provider>;
}
