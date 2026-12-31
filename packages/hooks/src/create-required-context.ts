import React from 'react';

/**
 * Create a context that only makes sense below its provider.
 *
 * @typeParam Value - The value of the context.
 * @param name - The name of the context, for the error message.
 * @returns The provider, and a hook that returns the value and throws outside
 *   of the provider.
 */
export default function createRequiredContext<Value extends object>(
  name: string
): [React.Provider<Value | null>, () => Value] {
  const Context = React.createContext<Value | null>(null);

  /** Get the value from the nearest provider. */
  function useValue(): Value {
    const value = React.useContext(Context);
    if (value === null) {
      throw new Error(`${name} is used outside of its provider`);
    }
    return value;
  }

  return [Context.Provider, useValue];
}
