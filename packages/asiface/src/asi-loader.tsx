import React from 'react';
import Select, {type SelectOption} from '@hivdb/ui/select';
import readFile from '@hivdb/files/read-file';
import FileInput from '@hivdb/ui/file-input';
import useMounted from '@hivdb/hooks/use-mounted';

import type {AlgorithmChange, Preload} from './types';
import style from './style.module.scss';


/** Props of {@link ASILoader} */
interface ASILoaderProps {
  allowClear?: boolean;
  preloads: Preload[];
  onChange: (change: AlgorithmChange) => void;
}

/** An algorithm to choose, or "Clear" without a `url` */
interface PreloadOption extends SelectOption {
  group?: string;
  url?: string;
}


/** Menu with the preloaded algorithms, next to a button that opens a file */
export default function ASILoader({
  allowClear,
  preloads,
  onChange
}: ASILoaderProps) {
  const [curOpt, setCurOpt] = React.useState<PreloadOption | null>(null);
  const isMounted = useMounted();

  const options = React.useMemo<PreloadOption[]>(
    () => [
      ...(allowClear ? [{value: 'clear', label: 'Clear'}] : []),
      ...(preloads ? preloads.map(
        ({family, version, date, url}) => ({
          value: `${family}_${version}`,
          label: `${family} ${version} (${date})`,
          group: family,
          url
        })
      ) : []
      )
    ],
    [allowClear, preloads]
  );

  const handleSelect = React.useCallback(
    (opt: PreloadOption | null) => {
      if (!opt) {
        return;
      }
      if (opt.value === 'clear') {
        onChange({asiXml: null});
        setCurOpt(null);
      }
      else {
        onChange({url: opt.url});
        setCurOpt(opt);
      }
    },
    [onChange]
  );

  const grouppedOptions = React.useMemo(
    () => {
      const groups: Record<
        string,
        {label: string, options: PreloadOption[]}
      > = {};
      for (const option of options) {
        const group = groups[`${option.group}`] ??= {
          label: option.group ?? '',
          options: []
        };
        group.options.push(option);
      }
      return Object.values(groups);
    },
    [options]
  );

  const handleFileSelect = React.useCallback(
    ([file]: File[]) => {
      if (
        !file ||
        !(/^text\/.+$|^application\/(xml|(x-)?gzip)$|^$/.test(file.type))
      ) {
        return;
      }
      readFile(file)
        .then(xml => {
          if (isMounted()) {
            onChange({
              asiXml: xml,
              asiFileName: file.name
            });
          }
        })
        .catch((error: Error) => alert(error.message));
    },
    [onChange, isMounted]
  );

  return <>
    <Select
     isSearchable
     options={grouppedOptions}
     className={style['asi-preload-dropdown']}
     name="asi-preload"
     classNamePrefix="asi-preload-dropdown"
     placeholder="Select a preloaded XML"
     value={curOpt}
     onChange={handleSelect} />
    <span className={style.or}>or</span>
    <FileInput
     name="asi-custom"
     accept={
       "application/gzip,application/x-gzip,text/xml,application/xml,.xml,.xml.gz"
     }
     onChange={handleFileSelect} />
  </>;
}
