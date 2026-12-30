import {useState, useCallback} from 'react';
import pluralize from 'pluralize';
import classNames from 'classnames';
import Dropzone from 'react-dropzone';

import ConfigContext from '../config-context';

import Link from '@hivdb/ui/link';
import Loader from '@hivdb/ui/loader';

import {identifyPairs} from './fastq-pairs';
import type {FastqPair, NGSUploadFormProps} from './types';
import PreviewFiles from './preview-files';
import style from './style.module.scss';

const SUPPORT_FORMATS = {
  'chemical/seq-na-fastq': ['.fastq'],
  'application/gzip': ['.fastq.gz']
};

/** S3 does not take larger files in one upload. */
const MAX_FILE_SIZE = 5 * 1024 ** 3;

/** Form for uploading FASTQ files and configuring options. */
export default function NGSUploadForm({
  isOptionsDefault,
  showOptionsForm,
  className,
  onSubmit
}: NGSUploadFormProps) {

  const [config, isConfigPending] = ConfigContext.use();
  const [fastqPairs, setFastqPairs] = useState<FastqPair[]>([]);

  const handleUpload = useCallback(
    async (fileList: File[]) => {
      const fastqFiles: File[] = [];
      const knownFiles = new Set();
      for (const {pair} of fastqPairs) {
        for (const file of pair) {
          if (file) {
            knownFiles.add(file.name);
          }
        }
      }
      const unsupportedFiles = [];
      const largeFiles = [];
      for (const file of Array.from(fileList)) {
        const {name, size} = file;
        if (knownFiles.has(name)) {
          unsupportedFiles.push(name);
        }
        else if (/[^\w.()-]/.test(name)) {
          unsupportedFiles.push(name);
        }
        else if (/\.fastq(\.gz)?$/i.test(name)) {
          if (size > MAX_FILE_SIZE) {
            largeFiles.push(`${name} (${(size / 1024 ** 3).toFixed(1)} GB)`);
            continue;
          }
          fastqFiles.push(file);
          knownFiles.add(name);
        }
        else {
          unsupportedFiles.push(name);
        }
      }
      if (unsupportedFiles.length > 0) {
        alert(
          'Unsupported file/duplicate file/invalid file name:\n - ' +
          unsupportedFiles.join('\n - ')
        );
      }
      if (largeFiles.length > 0) {
        alert(
          'These files are too large, the limit is 5 GB for each file:\n - ' +
          largeFiles.join('\n - ') +
          '\n\nIf a file ends with .fastq, compress it with gzip (.fastq.gz) ' +
          'and try again.'
        );
      }
      setFastqPairs([
        ...fastqPairs,
        ...Array.from(identifyPairs(fastqFiles))
      ]);
    },
    [fastqPairs, setFastqPairs]
  );

  const handleSubmit = useCallback(
    (e?: React.FormEvent<HTMLFormElement>) => {
      e && e.preventDefault();
      if (onSubmit) {
        onSubmit(fastqPairs);
      }
    },
    [onSubmit, fastqPairs]
  );

  const handleReset = useCallback(
    (e?: React.FormEvent<HTMLFormElement>) => {
      e && e.preventDefault();
      setFastqPairs([]);
    },
    [setFastqPairs]
  );

  if (isConfigPending) {
    return <Loader inline />;
  }

  const ngs2codfreqPath = (
    window.location.pathname.replace(/[^/]+\/?$/, 'ngs2codfreq/')
  );

  return (
    <form
     data-num-pairs={fastqPairs.length}
     className={classNames(
       style['ngs2codfreq-form'],
       className ? `${className}__form` : null
     )}
     onSubmit={handleSubmit}
     onReset={handleReset}>
      <Dropzone
       useFsAccessApi={false}
       accept={SUPPORT_FORMATS}
       onDrop={(acceptedFiles) => handleUpload(acceptedFiles)}>
        {({getRootProps, getInputProps, isDragActive}) => <>
          <input {...getInputProps()} />
          <div
           data-drag-active={isDragActive}
           {...getRootProps({
             className: classNames(
               style['ngs-input'],
               className ? `${className}__input` : null
             )
           })}>
            <div className={classNames(
              style['placeholder'],
              className ? `${className}__placeholder` : null
            )}>
              {config?.messages['ngs2codfreq-placeholder'] ??
               '<ngs2codfreq-placeholder>'}
            </div>
            <button
             type="button" className={classNames(
               style['browse-files'],
               className ? `${className}__browse-files` : null
             )}>
              Browse files
            </button>
          </div>
        </>}
      </Dropzone>
      {showOptionsForm ? null : (
        <div className={classNames(
          style['options-detail'],
          className ? `${className}__options-detail` : null
        )}>
          {isOptionsDefault ? <>
            Default filter/trimming options will be applied.
          </> : <>
            Non-default customized filter/trimming options will be applied.
          </>}
          <br />
          <Link to={ngs2codfreqPath}>
            Click here
          </Link>{' '}to view and edit all the settings.
        </div>
      )}
      <PreviewFiles
       fastqPairs={fastqPairs}
       onChange={setFastqPairs}
       className={className} />
      <div className={classNames(
        style['button-group'],
        className ? `${className}__button-group` : null
      )}>
        <label className={classNames(
          style['description'],
          className ? `${className}__description` : null
        )}>
          {pluralize(
            "file",
            fastqPairs.reduce((acc, {n}) => acc + n, 0),
            true
          )}:
        </label>
        <button
         type="submit" className={classNames(
           style['btn-primary'],
           className ? `${className}__btn-primary` : null
         )}>
          Start process
        </button>
        <button
         type="reset" className={classNames(
           style['btn-default'],
           className ? `${className}__btn-default` : null
         )}>
          Reset
        </button>
      </div>
    </form>
  );
}
