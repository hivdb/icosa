import React from 'react';

import fastq2codfreq, {restoreTask} from './fastq2codfreq';

import UploadForm from './upload-form';
import OptionsForm from './options-form';
import NGSResults from './results';
import TaskError from './task-error';

import useOptions from './use-options';
import type {
  FastqPair,
  UpdateProgressArgs,
  ProgressPayload,
  NGS2CodFreqProps
} from './types';

/**
 * Update internal progress tracking and trigger side effects.
 *
 * @param args.progress - progress payload from the worker.
 * @param args.progressLookup - lookup table of progress steps.
 * @param args.forceUpdate - function to force re-render.
 * @param args.onTriggerRunner - optional callback when runner is triggered.
 * @param args.onLoad - optional callback when results are loaded.
 * @returns whether the progress loop should terminate.
 */
function updateProgress({
  progress,
  progressLookup,
  forceUpdate,
  onTriggerRunner,
  onLoad
}: UpdateProgressArgs): boolean {
  const {step, taskKey, loaded, codfreqs} = progress as ProgressPayload & {
    taskKey: string;
    loaded: boolean;
    codfreqs: unknown[];
  };
  progressLookup[step] = progress;
  forceUpdate();
  if (step === 'trigger-runner' && onTriggerRunner) {
    if (onTriggerRunner(taskKey) === false) {
      return true; // should break
    }
  }
  if (loaded) {
    onLoad && onLoad(codfreqs);
    return true; // should break
  }
  return false;
}

/** Get the text of something that was thrown. */
function getMessage(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

/** Main component orchestrating the upload and processing of FASTQ files. */
export default function NGS2CodFreq({
  showOptionsForm = false,
  taskKey,
  onTriggerRunner,
  onLoad,
  onAnalyze,
  className,
  runners
}: NGS2CodFreqProps) {

  const [, forceUpdate] = React.useReducer(n => n + 1, 0);
  const {current: progressLookup} = React.useRef<Record<string, ProgressPayload>>({});
  const [error, setError] = React.useState<string | null>(null);
  const [options, setOptions, isOptionsDefault] = useOptions();

  React.useEffect(
    () => {
      let mounted = true;
      if (mounted && taskKey) {
        setError(null);
        (async () => {
          try {
            for await (const progress of restoreTask(taskKey)) {
              const shouldBreak = updateProgress({
                progress,
                progressLookup,
                forceUpdate,
                onTriggerRunner,
                onLoad
              });
              if (shouldBreak) {
                break;
              }
            }
          }
          catch (e) {
            if (mounted) {
              setError(getMessage(e));
            }
          }
        })();
      }
      return () => {
        mounted = false;
      };
    },
    [taskKey/* eslint-disable-line react-hooks/exhaustive-deps */]
  );

  const handleSubmit = React.useCallback(
    async (fastqPairs: FastqPair[]) => {
      if (fastqPairs.length > 0) {
        const {fastpConfig, cutadaptConfig, ivarConfig, primerType} = options;
        const requestOptions: {
          fastpConfig: typeof fastpConfig;
          cutadaptConfig?: typeof cutadaptConfig;
          ivarConfig?: typeof ivarConfig;
        } = {fastpConfig};
        if (primerType === 'fasta') {
          requestOptions.cutadaptConfig = cutadaptConfig;
        }
        else if (primerType === 'bed') {
          requestOptions.ivarConfig = ivarConfig;
        }
        setError(null);
        try {
          for await (
            const progress of fastq2codfreq(
              fastqPairs,
              runners,
              requestOptions
            )
          ) {
            const shouldBreak = updateProgress({
              progress,
              progressLookup,
              forceUpdate,
              onTriggerRunner,
              onLoad
            });
            if (shouldBreak) {
              break;
            }
          }
        }
        catch (e) {
          setError(getMessage(e));
        }
      }
    },
    [options, forceUpdate, onTriggerRunner, onLoad, progressLookup, runners]
  );

  if (progressLookup['create-task']) {
    return (
      <NGSResults
       taskKey={taskKey}
       className={className}
       onAnalyze={onAnalyze}
       progressLookup={progressLookup}
       error={error} />
    );
  }
  else {
    return <>
      {error ? <TaskError>{error}</TaskError> : null}
      <UploadForm
       isOptionsDefault={isOptionsDefault}
       showOptionsForm={showOptionsForm}
       className={className}
       onSubmit={handleSubmit} />
      {showOptionsForm ?
        <OptionsForm
         {...options}
         isDefault={isOptionsDefault}
         onChange={setOptions} /> : null}
    </>;
  }
}
