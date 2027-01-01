import useSmartAsync from '@hivdb/hooks/use-smart-async';
import Loader from '@hivdb/ui/loader';
import PresetSelection from '@hivdb/ui/preset-selection';
import type {PresetIndexProps} from './types';

/** Load the list of the maps */
const loadIndex = ({indexLoader}: PresetIndexProps) => indexLoader();

/** Menu of all genome maps. */
export default function PresetIndex({indexLoader}: PresetIndexProps) {
  const {data} = useSmartAsync({promiseFn: loadIndex, indexLoader});
  return data ? (
    <PresetSelection
     placeholder="Choose a genome view..."
     options={data.presets.map(
       ({name, label}) => ({value: name, label})
     )} />
  ) : <Loader />;
}
