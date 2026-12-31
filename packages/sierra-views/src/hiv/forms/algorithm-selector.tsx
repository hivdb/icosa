import {
  ReactElement,
  ReactNode,
  useCallback,
  useMemo,
  useRef,
  useState
} from 'react';
import omit from 'lodash/omit';
import readFile from '@hivdb/files/read-file';
import BigData from '@hivdb/hooks/big-data';
import useMounted from '@hivdb/hooks/use-mounted';

import FileInput from '@hivdb/ui/file-input';
import AlgVerSelect, {
  getLatestVersions
} from '@hivdb/sierra-ui/algver-select';
import type {
  AlgorithmOption, AlgVerSelectProps
} from '@hivdb/sierra-ui/algver-select';
import type {FormSubmitState} from '@hivdb/sierra-ui/analyze-forms/types';
import type {SierraConfig} from '@hivdb/sierra-ui/sierra-config';

import style from './style.module.scss';

/** Props of {@link SelectedAlgorithm} */
interface SelectedAlgorithmProps {
  /** Content of the algorithm item */
  children: ReactNode;
  /** Callback when the item is removed */
  onRemove: () => void;
}

/**
 * Display a selected algorithm with a remove button.
 *
 * @param props - {@link SelectedAlgorithmProps}
 * @returns Rendered algorithm element.
 */
function SelectedAlgorithm({
  children,
  onRemove
}: SelectedAlgorithmProps) {
  const handleRemove = useCallback(
    (event: React.MouseEvent<HTMLAnchorElement>) => {
      event.preventDefault();
      onRemove();
    },
    [onRemove]
  );

  return <span className={style['selected-alg']}>
    {children}
    <a
     href="#remove-alg"
     onClick={handleRemove}
     title="Remove this algorithm"
     className={style['remove-btn']}>
      X
    </a>
  </span>;
}

/** Name shown for an algorithm that comes from a file */
function getCustomAlgLabel(fileName: string): string {
  return fileName.replace(/\.xml$/i, '') + ' (local)';
}

/** What identifies an algorithm that comes from a file */
function getCustomAlgValue(fileName: string): string {
  return `CUSTOM-ALG-${fileName}`;
}

/** Whether an algorithm comes from a file */
function isCustomAlg(value: string): boolean {
  return value.startsWith('CUSTOM-ALG-');
}

/** A selected algorithm, with its content if it comes from a file */
interface SelectedAlgorithmOption {
  value: string;
  label: string;
  xml?: string;
}

/** The selected algorithms by their values */
type SelectedAlgorithms = Record<string, SelectedAlgorithmOption>;

/** Props of {@link AlgorithmSelector} */
interface AlgorithmSelectorProps {
  config: Pick<SierraConfig, 'messages'> & AlgVerSelectProps['config'];
  algorithms: SelectedAlgorithms;
  onChange: (algs: SelectedAlgorithms) => void;
}

/**
 * Render algorithm selection inputs with support for custom uploads.
 *
 * @param props - {@link AlgorithmSelectorProps}
 * @returns Fieldset element containing algorithm selection UI.
 */
function AlgorithmSelector({
  config,
  algorithms,
  onChange
}: AlgorithmSelectorProps) {
  const {messages} = config;
  const [checkboxError, setCheckboxError] = useState<string | null>(null);

  const isMounted = useMounted();

  const timeoutLock = useRef<NodeJS.Timeout | null>(null);
  const setTimeoutClearError = useCallback(
    () => {
      if (timeoutLock.current !== null) {
        clearTimeout(timeoutLock.current);
      }
      timeoutLock.current = setTimeout(() => {
        if (isMounted()) {
          setCheckboxError(null);
          timeoutLock.current = null;
        }
      }, 5000);
    },
    [setCheckboxError, isMounted]
  );

  const handleAdd = useCallback(
    ({ value, label }: AlgorithmOption) => {
      onChange({ ...algorithms, [value]: { value, label } });
    },
    [algorithms, onChange]
  );

  const handleRemove = useCallback(
    (name: string) => {
      if (Object.keys(algorithms).length > 2) {
        onChange(omit(algorithms, name));
      }
      else {
        setCheckboxError('At least 2 algorithms must be selected!');
        setTimeoutClearError();
      }
    },
    [algorithms, onChange, setTimeoutClearError]
  );

  const handleUpload = useCallback(
    async (fileList: File[]) => {
      if (fileList.length === 0) {
        return;
      }
      const myAlgorithms = { ...algorithms };
      try {
        for (const file of fileList) {
          const fileName = file.name;
          const value = getCustomAlgValue(fileName);
          myAlgorithms[value] = {
            label: getCustomAlgLabel(fileName),
            value,
            xml: await readFile(file)
          };
        }
      }
      catch (error) {
        alert((error as Error).message);
        return;
      }
      if (isMounted()) {
        onChange(myAlgorithms);
      }
    },
    [algorithms, onChange, isMounted]
  );


  return (
    <fieldset className={style['algorithm-options']}>
      <legend>{
        messages['multi-algorithm-selection-title'] ||
        '<multi-algorithm-selection-title>'
      }</legend>
      <div>{
        messages['multi-algorithm-selection-desc'] ||
        '<multi-algorithm-selection-desc>'
      }</div>
      {Object.keys(algorithms).length > 0 ?
        <p>
          <span className={style['with-trailing-space']}>{
            messages['multi-algorithm-selection-selected-algs'] ||
            '<multi-algorithm-selection-selected-algs>'
          }</span>
          {Object.values(algorithms)
            .map(({value, label}, idx) => (
              <SelectedAlgorithm
               key={idx}
               onRemove={() => handleRemove(value)}>
                {label}
              </SelectedAlgorithm>
            ))
          }
        </p> : null}
      <div>
        <AlgVerSelect
         name="algver-select"
         config={config}
         value={null}
         onChange={handleAdd} />
        <span className={style['with-trailing-space']}> or </span>
        <FileInput
         btnStyle="info"
         onChange={handleUpload}
         name="custom-asi-file"
         multiple={true}
         hideSelected={true}
         accept="application/xml">
          Choose Local ASI2 File(s)
        </FileInput>
        <span className={style['checkbox-error']}>
          {checkboxError}
        </span>
      </div>
    </fieldset>
  );
}


/** Settings which the hook needs, HIV-2 has no algorithms to choose */
type AlgorithmSelectorConfig = Pick<
  SierraConfig, 'messages' | 'algorithmVersions' | 'excludeAlgorithmVersions'
>;

/** What the forms submit */
type AlgorithmSubmitState = Required<Pick<
  FormSubmitState, 'algorithms' | 'customAlgorithms'
>>;

/**
 * Hook managing algorithm selection with optional custom algorithm uploads.
 *
 * @param config - Configuration including available algorithm versions.
 * @returns Tuple of rendered selector component and submit-state fetcher.
 */
export default function useAlgorithmSelector(
  config: AlgorithmSelectorConfig
): [ReactElement | null, () => Promise<AlgorithmSubmitState>] {
  const {
    messages,
    algorithmVersions,
    excludeAlgorithmVersions = []
  } = config;

  const defaultAlgorithms = useMemo(
    (): SelectedAlgorithms => algorithmVersions ? Object.fromEntries(
      getLatestVersions({algorithmVersions})
        .map(({value, label}) => [value, {value, label}])
    ) : {},
    [algorithmVersions]
  );

  const [algorithms, setAlgorithms] = useState(defaultAlgorithms);

  const getSubmitState = useCallback(async () => {
    const customAlgorithms = Object.values(algorithms)
      .filter(({value}) => isCustomAlg(value))
      .map(({label, xml}) => ({name: label, xml}));
    return {
      algorithms: Object.keys(algorithms).filter(alg => !isCustomAlg(alg)),
      customAlgorithms: await BigData.save(customAlgorithms)
    };
  }, [algorithms]);

  return [
    algorithmVersions ? (
      <AlgorithmSelector
        config={{messages, algorithmVersions, excludeAlgorithmVersions}}
        algorithms={algorithms}
        onChange={setAlgorithms}
      />
    ) : null,
    getSubmitState
  ];
}
