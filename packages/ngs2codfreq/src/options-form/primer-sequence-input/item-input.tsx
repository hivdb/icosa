import React from 'react';
import classNames from 'classnames';

import {HoverPopup} from '@hivdb/ui/popup';
import Button from '@hivdb/ui/button';
import RadioInput from '@hivdb/ui/radio-input';

import {type PrimerSeq} from '../types';
import style from '../style.module.scss';

import useEndsType from './use-ends-type';
import HeaderInput from './item-header-input';
import HelpLink from './help-link';


/** Props for {@link PrimerSeqItemInput}. */
export interface PrimerSeqItemInputProps {
  isNew?: boolean;
  name: string;
  value: PrimerSeq;
  onChange: (value: PrimerSeq | {idx: number}, isNew: boolean, isRemove?: boolean) => void;
}

/**
 * Render a single primer sequence input row allowing users to edit header,
 * sequence and end type. It tracks unsaved values internally and notifies the
 * parent when changes are persisted or items removed.
 *
 * @param props - Component props
 * @param props.isNew - Whether this row represents a newly added primer
 * @param props.name - Base name for form fields
 * @param props.value - Current primer values
 * @param props.onChange - Callback fired when the primer is saved or removed
 */
export default function PrimerSeqItemInput({
  isNew = false,
  name,
  value: { idx, header, sequence, type },
  onChange
}: PrimerSeqItemInputProps) {
  const textAreaRef = React.useRef<HTMLTextAreaElement>(null);
  const [
    unsavedHeader,
    setUnsavedHeader
  ] = React.useState(header);
  const [
    unsavedSeq,
    setUnsavedSeq
  ] = React.useState(sequence);
  const [
    unsavedType,
    setUnsavedType
  ] = React.useState(type);

  const dirty = (
    unsavedHeader !== header ||
    unsavedSeq !== sequence ||
    unsavedType !== type
  );

  const {
    threeEndType,
    setThreeEndType,
    fiveEndType,
    setFiveEndType
  } = useEndsType(unsavedSeq, setUnsavedSeq);

  const handleSeqChange = React.useCallback(
    (event: React.ChangeEvent<HTMLTextAreaElement>) =>
      setUnsavedSeq(event.currentTarget.value),
    []
  );

  const handleTypeChange = React.useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) =>
      setUnsavedType(event.currentTarget.value as PrimerSeq['type']),
    []
  );

  const handleSave = React.useCallback(
    () => onChange({
      idx,
      header: unsavedHeader,
      sequence: unsavedSeq,
      type: unsavedType
    }, isNew),
    [unsavedHeader, unsavedSeq, unsavedType, idx, onChange, isNew]
  );

  const handleReset = React.useCallback(
    () => {
      setUnsavedHeader(header);
      setUnsavedSeq(sequence);
      setUnsavedType(type);
    },
    [header, sequence, type]
  );

  const handleRemove = React.useCallback(
    () => onChange({idx}, isNew, true),
    [idx, isNew, onChange]
  );

  return <div
   className={classNames(
     style['fieldrow'],
     style['primer-sequence-row']
   )}
   data-dirty={dirty}>
    <div className={classNames(
      style['fieldlabel'],
      style['primer-sequence-label']
    )}>
      <HeaderInput
       name={`${name}-${idx}-name`}
       header={unsavedHeader}
       setHeader={setUnsavedHeader} />
      {isNew || dirty ?
        <Button
         className={style['btn-save-item']}
         disabled={unsavedHeader === '' || unsavedSeq === ''}
         btnSize="small"
         btnStyle="primary"
         onClick={handleSave}>
          {isNew ? 'Add' : 'Update'}
        </Button> : null}
      {dirty ?
        <Button
         className={style['btn-reset-item']}
         btnSize="small"
         btnStyle="light"
         onClick={handleReset}>
          Reset
        </Button> :
        <Button
         className={style['btn-remove-item']}
         btnSize="small"
         btnStyle="light"
         onClick={handleRemove}>
          Remove
        </Button>}
    </div>
    <div className={classNames(
      style['fieldinput'],
      style['primer-sequence-input']
    )}>
      <textarea
       ref={textAreaRef}
       className={style['sequence-textarea']}
       id={`${name}-${idx}-seq`}
       name={`${name}-${idx}-seq`}
       value={unsavedSeq}
       placeholder="Primer sequence"
       onChange={handleSeqChange} />
      <HoverPopup
       noUnderline
       position="left"
       message={<HelpLink option="-b" anchor="#or-3-adapters" />}>
        <RadioInput
         id={`${name}-${idx}-both-end`}
         name={`${name}-${idx}-end`}
         className={style['switch-radio']}
         value="both-end"
         onChange={handleTypeChange}
         checked={unsavedType === 'both-end'}>
          5′ and 3′ end
        </RadioInput>
      </HoverPopup>
      <HoverPopup
       noUnderline
       position="left"
       message={<HelpLink option="-g" anchor="#id4" />}>
        <RadioInput
         disabled={threeEndType !== 'regular'}
         id={`${name}-${idx}-five-end`}
         name={`${name}-${idx}-end`}
         className={style['switch-radio']}
         value="five-end"
         onChange={handleTypeChange}
         checked={unsavedType === 'five-end'}>
          5′ end only
        </RadioInput>
      </HoverPopup>
      <HoverPopup
       noUnderline
       position="left"
       message={<HelpLink option="-a" anchor="#id3" />}>
        <RadioInput
         disabled={fiveEndType !== 'regular'}
         id={`${name}-${idx}-three-end`}
         name={`${name}-${idx}-end`}
         className={style['switch-radio']}
         value="three-end"
         onChange={handleTypeChange}
         checked={unsavedType === 'three-end'}>
          3′ end only
        </RadioInput>
      </HoverPopup>
    </div>
    <div className={classNames(
      style['fielddesc'],
      style['primer-sequence-options']
    )}>
      <div>
        <label
         className={style['primer-sequence-option-label']}
         htmlFor={`${name}-${idx}-three-end-type`}>
          3′ end trimming type:
        </label>
        {(['regular', 'anchored', 'non-internal'] as const).map(
          trimmingType => (
            <HoverPopup
             noUnderline
             key={`three-end-${trimmingType}`}
             position="bottom"
             message={(
               <HelpLink
                option={'-a' + {
                  anchored: ' ...$',
                  'non-internal': ' ...X',
                  regular: ''
                }[trimmingType]}
                anchor={{
                  anchored: '#anchored-3-adapters',
                  'non-internal': '#non-internal-5-and-3-adapters',
                  regular: '#regular-3-adapters'
                }[trimmingType]}
               />
            )}>
              <RadioInput
               disabled={unsavedSeq.length < 2 || unsavedType === 'five-end'}
               id={`${name}-${idx}-three-end-type-${trimmingType}`}
               name={`${name}-${idx}-three-end-type`}
               className={style['primer-sequence-radio-option']}
               onChange={setThreeEndType}
               value={trimmingType}
               checked={threeEndType === trimmingType}>
                {trimmingType}
              </RadioInput>
            </HoverPopup>
          )
        )}
      </div>
      <div>
        <label
         className={style['primer-sequence-option-label']}
         htmlFor={`${name}-${idx}-five-end-type`}>
          5′ end trimming type:
        </label>
        {(['regular', 'anchored', 'non-internal'] as const).map(
          trimmingType => (
            <HoverPopup
             noUnderline
             key={`five-end-${trimmingType}`}
             position="bottom"
             message={(
               <HelpLink
                option={'-g' + {
                  anchored: ' ^...',
                  'non-internal': ' X...',
                  regular: ''
                }[trimmingType]}
                anchor={{
                  anchored: '#anchored-5-adapters',
                  'non-internal': '#non-internal-5-and-3-adapters',
                  regular: '#regular-5-adapters'
                }[trimmingType]}
               />
            )}>
              <RadioInput
               disabled={unsavedSeq.length < 2 || unsavedType === 'three-end'}
               id={`${name}-${idx}-five-end-type-${trimmingType}`}
               name={`${name}-${idx}-five-end-type`}
               className={style['primer-sequence-radio-option']}
               onChange={setFiveEndType}
               value={trimmingType}
               checked={fiveEndType === trimmingType}>
                {trimmingType}
              </RadioInput>
            </HoverPopup>
          )
        )}
      </div>
    </div>
  </div>;
}
