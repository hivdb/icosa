import GenomeMap from '@hivdb/markdown/genome-map';
import useSmartAsync from '@hivdb/hooks/use-smart-async';
import Loader from '@hivdb/ui/loader';
import PresetSelection from '@hivdb/ui/preset-selection';
import type {GenomeViewerProps} from './types';

/** Load a map */
const loadPreset = (
  {makePresetLoader, name}: GenomeViewerProps
) => makePresetLoader(name)();

/** Load a genome map and show it, with a menu of the other maps. */
export default function GenomeViewer({
  makePresetLoader, name
}: GenomeViewerProps) {
  const {data} = useSmartAsync({
    promiseFn: loadPreset, makePresetLoader, name
  });
  if (!data) {
    return <Loader />;
  }
  const {presets, ...preset} = data;
  return (
    <GenomeMap
     preset={preset}
     extraButtons={<PresetSelection
      size="small"
      placeholder="Choose a genome view..."
      options={presets.map(
        ({name, label}) => ({value: name, label})
      )} />} />
  );
}
