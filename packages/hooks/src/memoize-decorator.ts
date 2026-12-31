import memoizeFn from 'fast-memoize';

/** An object whose methods can be memoized */
interface Hashable {
  /** Has to be different for objects with different results */
  __hash__(): string;
}

/** A value that JSON can represent, which the arguments are compared by */
type Serializable =
  | string
  | number
  | boolean
  | null
  | undefined
  | readonly Serializable[]
  | {readonly [key: string]: Serializable};

/**
 * Memoize decorator for functions or class methods.
 *
 * @param method - Function to be memoized.
 * @returns A memoized wrapper around {@link method}.
 */
export default function memoize<
  Self extends Hashable | undefined | void,
  Args extends Serializable[],
  Result
>(
  method: (this: Self, ...args: Args) => Result
): (this: Self, ...args: Args) => Result {
  const cachedMethod = memoizeFn(
    ([self, args]: [Self, Args]) => method.apply(self, args),
    {
      serializer: request => {
        const [self, args] = request as [Self, Args];
        return self === undefined ?
          'undefined' : JSON.stringify([self.__hash__(), args]);
      }
    }
  );
  return function memoized(this: Self, ...args: Args): Result {
    return cachedMethod([this, args]);
  };
}
