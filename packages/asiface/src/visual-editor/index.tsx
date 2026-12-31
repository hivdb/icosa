import React from 'react';

import {H2} from '@hivdb/ui/heading-tags';

import CommentsEditor from './comments-editor';
import RulesEditor from './rules-editor';
import {
  commentsFromASI,
  rulesFromASI,
  updateASIComments,
  updateASIRules
} from './asi-parser';
import type {AlgorithmComment, AlgorithmRule, DrugClassRules} from './types';
import style from './style.module.scss';


/** Props of {@link VisualEditor} */
interface VisualEditorProps {
  fileName: string;
  value: string;
  onChange: (asiXml: string) => void;
}

/** Get the comments and rules, or what is wrong with the algorithm. */
function readASI(asiXml: string): {
  comments: AlgorithmComment[];
  dcRules: DrugClassRules[];
  error?: string;
} {
  try {
    return {comments: commentsFromASI(asiXml), dcRules: rulesFromASI(asiXml)};
  }
  catch (error) {
    return {comments: [], dcRules: [], error: (error as Error).message};
  }
}

/** Editor of the comments and rules, as CSV files to download and upload */
export default function VisualEditor({
  fileName,
  value,
  onChange
}: VisualEditorProps) {

  const fileNamePrefix = React.useMemo(
    () => fileName.replace(/\.[^.]+$/, ''),
    [fileName]
  );
  const {comments, dcRules, error} = React.useMemo(
    () => readASI(value),
    [value]
  );

  const handleCommentsChange = React.useCallback(
    (comments: AlgorithmComment[]) => onChange(updateASIComments(value, comments)),
    [value, onChange]
  );

  const handleRulesChange = React.useCallback(
    (drugClass: string, rules: AlgorithmRule[]) => (
      onChange(updateASIRules(value, drugClass, rules))
    ),
    [value, onChange]
  );

  if (error) {
    return (
      <div className={style['asi-visual-editor']}>
        Unable to read {fileName}: {error}
      </div>
    );
  }

  return (
    <div className={style['asi-visual-editor']}>
      <H2 disableAnchor>
        Editing {fileName}
      </H2>
      <CommentsEditor
       fileNamePrefix={fileNamePrefix}
       comments={comments}
       onChange={handleCommentsChange} />
      {dcRules.map(({drugClass, rules}) => <React.Fragment key={drugClass}>
        <hr />
        <RulesEditor
         drugClass={drugClass}
         fileNamePrefix={fileNamePrefix}
         rules={rules}
         onChange={handleRulesChange} />
      </React.Fragment>)}
    </div>
  );
}
