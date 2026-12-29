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
import type {AlgorithmComment, AlgorithmRule} from './types';
import style from './style.module.scss';


interface VisualEditorProps {
  fileName: string;
  value: string;
  onChange: (asiXml: string) => void;
}

export default function VisualEditor({
  fileName,
  value,
  onChange
}: VisualEditorProps) {

  const fileNamePrefix = React.useMemo(
    () => fileName.replace(/\.[^.]+$/, ''),
    [fileName]
  );
  const comments = React.useMemo(
    () => commentsFromASI(value),
    [value]
  );
  const dcRules = React.useMemo(
    () => rulesFromASI(value),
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
