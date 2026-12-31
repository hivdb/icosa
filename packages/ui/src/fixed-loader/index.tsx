import Loader from '../loader';
import type {FixedLoaderProps} from './types';

export type {FixedLoaderProps} from './types';

/** Animation in front of the whole page while something is loading */
export default function FixedLoader(props: FixedLoaderProps) {
  return <Loader {...props} modal />;
}

