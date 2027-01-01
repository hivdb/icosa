import React from 'react';
import {components, type MenuListProps} from 'react-select';

import type {SelectOption} from './types';

/** Height of an option in pixels, unless `optionHeight` is given */
const DEFAULT_HEIGHT = 36;
const OVERSCAN = 5;

const rowStyle: React.CSSProperties = {
  position: 'absolute',
  left: 0,
  right: 0,
  overflow: 'hidden',
  whiteSpace: 'nowrap'
};

/**
 * Menu of a select that only renders the visible options, for lists with
 * thousands of them. Every option takes a single line.
 *
 * @param props - Props that react-select passes to its `MenuList`.
 * @returns The menu.
 */
export default function VirtualMenuList<
  Option extends SelectOption = SelectOption
>(
  props: MenuListProps<Option, false>
) {
  const {children, maxHeight, innerRef, selectProps} = props;
  // react-select hands over all props of the select
  const {optionHeight = DEFAULT_HEIGHT} = (
    selectProps as typeof selectProps & {optionHeight?: number}
  );
  // Its type has the JSX namespace of an older React
  const MenuList = components.MenuList as React.ElementType<
    MenuListProps<Option, false>
  >;
  const listRef = React.useRef<HTMLDivElement | null>(null);
  const [scrollTop, setScrollTop] = React.useState(0);
  const rows = Array.isArray(children) ?
    children as React.ReactElement<{isFocused?: boolean}>[] : null;
  const focusedIndex = rows ?
    rows.findIndex(row => row.props.isFocused) : -1;

  const setRef = React.useCallback(
    (elem: HTMLDivElement | null) => {
      listRef.current = elem;
      if (typeof innerRef === 'function') {
        innerRef(elem);
      }
      else if (innerRef) {
        innerRef.current = elem;
      }
    },
    [innerRef]
  );

  // The keyboard can move to an option that is not rendered yet
  React.useLayoutEffect(
    () => {
      const list = listRef.current;
      if (!list || focusedIndex < 0) {
        return;
      }
      const top = focusedIndex * optionHeight;
      // A style can make the menu lower than `maxHeight`
      const visibleHeight = list.clientHeight || maxHeight;
      if (top < list.scrollTop) {
        list.scrollTop = top;
      }
      else if (top + optionHeight > list.scrollTop + visibleHeight) {
        list.scrollTop = top + optionHeight - visibleHeight;
      }
      setScrollTop(list.scrollTop);
    },
    [focusedIndex, maxHeight, optionHeight]
  );

  if (!rows) {
    return <MenuList {...props} />;
  }

  const start = Math.max(0, Math.floor(scrollTop / optionHeight) - OVERSCAN);
  const end = Math.ceil((scrollTop + maxHeight) / optionHeight) + OVERSCAN;

  return (
    <MenuList
      {...props}
      innerRef={setRef}
      innerProps={{
        ...props.innerProps,
        onScroll: evt => setScrollTop(evt.currentTarget.scrollTop)
      }}
    >
      <div style={{position: 'relative', height: rows.length * optionHeight}}>
        {rows.slice(start, end).map((row, idx) => (
          <div
            key={row.key}
            style={{
              ...rowStyle,
              top: (start + idx) * optionHeight,
              height: optionHeight
            }}
          >
            {row}
          </div>
        ))}
      </div>
    </MenuList>
  );
}
