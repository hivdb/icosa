import React from 'react';
import Select from '@hivdb/ui/select';
import type {SelectOption} from '@hivdb/ui/select';
import CheckboxInput from '@hivdb/ui/checkbox-input';

import type {
  Annotation,
  CurAnnotNamesArray,
  AnnotCategory as AnnotCategoryDef
} from '../../types';
import LegendContext from '../legend-context';
import {sentenceCase} from '../../utils';

import style from './style.module.scss';

/**
 * Filter annotations belonging to current category.
 */
function filterAnnotations(annots: Annotation[], {name: curCat}: AnnotCategoryDef) {
  return annots.filter(({category}) => category === curCat);
}

/**
 * Resolve display label for annotation name.
 */
function getLabel({name, label}: {name: string; label?: string}) {
  return label ? label : sentenceCase(name);
}

/** Props for {@link AnnotCategory}. */
interface AnnotCategoryProps {
  annotCategory: AnnotCategoryDef;
  curAnnotNames: CurAnnotNamesArray;
  annotations: Annotation[];
  onChange: (names: string[]) => void;
}

/**
 * Control for selecting annotations within a category.
 */
export default function AnnotCategory({
  annotCategory,
  curAnnotNames = [],
  annotations,
  onChange
}: AnnotCategoryProps) {

  const options = React.useMemo(
    () => {
      const {multiSelect} = annotCategory;
      let catAnnots = filterAnnotations(annotations, annotCategory);
      if (multiSelect) {
        catAnnots = catAnnots
          .filter(({name}) => (
            !curAnnotNames.includes(name)
          ));
      }
      return (
        catAnnots
          .map(({name, label}) => ({
            value: name,
            label: getLabel({name, label})
          }))
      );
    },
    [curAnnotNames, annotations, annotCategory]
  );

  // With `multiSelect`, the menu shows the last choice as long as it is chosen
  const [lastAdded, setLastAdded] = React.useState<SelectOption | null>(null);

  const handleAdd = React.useCallback(
    (option: SelectOption | null) => {
      const value = option?.value;
      if (value === undefined) {
        return;
      }
      setLastAdded(option);
      const {multiSelect} = annotCategory;
      if (multiSelect) {
        if (curAnnotNames.some(name => name === value)) {
          return;
        }
        onChange([...curAnnotNames, value]);
      }
      else {
        onChange([value]);
      }
    },
    [onChange, annotCategory, curAnnotNames]
  );

  const handleRemove = React.useCallback(
    (evt: React.MouseEvent<HTMLAnchorElement>) => {
      evt.preventDefault();
      const {currentTarget: {dataset: {annotName}}} = evt;
      const newAnnotNames = curAnnotNames.filter(
        name => name !== annotName
      );
      if (curAnnotNames.length > newAnnotNames.length) {
        onChange(newAnnotNames);
      }
    },
    [curAnnotNames, onChange]
  );

  const handleToggle = React.useCallback(
    (evt: React.ChangeEvent<HTMLInputElement>) => {
      if (curAnnotNames && curAnnotNames.length) {
        onChange([]);
      }
      else {
        onChange([evt.currentTarget.value]);
      }
    },
    [curAnnotNames, onChange]
  );

  const handleSelectAll = React.useCallback(
    (evt: React.MouseEvent<HTMLAnchorElement>) => {
      evt.preventDefault();
      onChange(options.map(({value}) => value));
    },
    [onChange, options]
  );

  const handleRemoveAll = React.useCallback(
    (evt: React.MouseEvent<HTMLAnchorElement>) => {
      evt.preventDefault();
      onChange([]);
    },
    [onChange]
  );

  const {
    name: catName,
    display,
    dropdown,
    checkbox,
    multiSelect,
    annotStyle
  } = annotCategory;

  const displayName = display ? display : catName;
  let value: string | undefined;
  if (!multiSelect && curAnnotNames && curAnnotNames.length) {
    value = curAnnotNames[0];
  }
  const selected = multiSelect
    ? curAnnotNames.find(name => name === lastAdded?.value) && lastAdded
    : options.find(option => option.value === value);
  const curAnnots = React.useMemo(
    () => annotations.filter(
      ({name}) => curAnnotNames.includes(name)
    ),
    [annotations, curAnnotNames]
  );

  const {
    underscoreAnnotColorLookup
  } = React.useContext(LegendContext.ContextObj);

  const jsx = React.useMemo(
    () => display && (dropdown || checkbox || multiSelect) ?
      <div className={style['input-group']}>
        {dropdown || multiSelect ? <h3>
          {displayName}
          {multiSelect && curAnnotNames.length === 0 ? <>
            {' ('}<a
             href="#select-all-annots"
             onClick={handleSelectAll}>
              select all
            </a>)
          </> : null}
          {multiSelect && curAnnotNames.length > 0 ? <>
            {' ('}<a
             href="#remove-all-annots"
             onClick={handleRemoveAll}>
              remove all
            </a>)
          </> : null}
          {!checkbox && !multiSelect && curAnnotNames.length === 1 ? <>
            {' ('}<a
             href="#remove-all-annots"
             onClick={handleRemoveAll}>
              remove selection
            </a>)
          </> : null}
          :
        </h3> : null}
        {dropdown ?
          <Select
           name={`annot-select-${catName}`}
           aria-label={`Select ${displayName}`}
           classNamePrefix={style.select}
           value={selected || null}
           options={options}
           placeholder={`Select ${displayName}...`}
           onChange={handleAdd}
           isSearchable={false} /> : null}
        {checkbox && options.length > 0 ? <h3>
          <CheckboxInput
           id={`annot-checkbox-${catName}`}
           name={`annot-checkbox-${catName}`}
           value={options[0].value}
           checked={!!value}
           className={style['checkbox-annotations']}
           onChange={handleToggle}>
            {displayName}
          </CheckboxInput>
        </h3> : null}
        {multiSelect && curAnnotNames.length > 0 ?
          <ul className={style['fold']}>
            {curAnnots.map(({name, label}) => {
              let styleProps = {};
              if (annotStyle === 'underscore') {
                styleProps = {
                  className: style['us-annot-name'],
                  style: {
                    borderBottomColor: underscoreAnnotColorLookup[name]
                  }
                };
              }
              return <li key={name}>
                <span {...styleProps}>
                  {getLabel({name, label})}
                </span>
                <a
                 href="#remove-annot"
                 data-annot-name={name}
                 title={`Remove ${getLabel({name, label})}`}
                 className={style['remove-annot-button']}
                 onClick={handleRemove}>
                  remove
                </a>
              </li>;
            })}
          </ul> : null}
      </div> : null,
    [
      annotStyle,
      catName,
      curAnnotNames.length,
      curAnnots,
      display,
      displayName,
      dropdown,
      checkbox,
      value,
      handleAdd,
      handleRemove,
      handleRemoveAll,
      handleSelectAll,
      handleToggle,
      multiSelect,
      options,
      selected,
      underscoreAnnotColorLookup
    ]
  );
  return <>{jsx}</>;
}
