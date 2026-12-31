import type {RefDataLoaderProps} from '@hivdb/ui/references';

/** Props of {@link DebugRefDataLoader}, like those of any `RefDataLoader` */
export type DebugRefDataLoaderProps =
  Omit<RefDataLoaderProps, 'onLoad'> & {
    onLoad?: RefDataLoaderProps['onLoad'];
  };

export default function DebugRefDataLoader({
  references,
  setReference,
  onLoad = () => null
}: DebugRefDataLoaderProps) {
  // eslint-disable-next-line no-console
  console.log('Current window of DebugRefDataLoader: ', window.name);
  if (process.env.NODE_ENV !== 'production') {
    // eslint-disable-next-line no-console
    console.debug('Mounting DebugRefDataLoader...');
    setTimeout(() => {
      references.map(ref => setReference(ref.name, {...ref}, false));
    });
  }
  onLoad();
  return null;
}
