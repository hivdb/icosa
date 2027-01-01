import React from 'react';
import ReactDOM from 'react-dom';
import classNames from 'classnames';

import {place} from './place';
import type {PopupPlace, PopupSide} from './place';
import style from './style.module.scss';

/** The room between the trigger and a popup with an arrow */
const ARROW_GAP = 8;

/** The time to move the pointer from the trigger into the popup, in ms */
const LEAVE_DELAY = 100;

const FOCUSABLE = [
  'a[href]',
  'area[href]',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'button:not([disabled])',
  '[tabindex]:not([tabindex="-1"])'
].join(',');

/**
 * The triggers and popups focused by a pointer (e.g. a Ctrl- or middle-click),
 * which show no focus ring, unlike those focused from the keyboard
 */
const pointerFocused = new WeakSet<Element>();

/** If the keyboard is in an element */
const hasKeyboardFocus = (element: Element | null) => (
  element !== null &&
  element.contains(document.activeElement) &&
  !pointerFocused.has(element)
);

/** Get what can have the focus in an element */
const getFocusable = (element: Element) => (
  Array.from(element.querySelectorAll<HTMLElement>(FOCUSABLE))
);

/** Get what has the focus when the keyboard is on a trigger */
const getFocusTarget = (anchor: Element) => (
  anchor instanceof HTMLElement && anchor.matches(FOCUSABLE)
    ? anchor : getFocusable(anchor).at(-1)
);

/** If an event moves the focus or the pointer into an element */
const goesInto = (
  event: React.FocusEvent | React.MouseEvent, element: Element | null
) => event.relatedTarget instanceof Node && element?.contains(event.relatedTarget) === true;


/** Options of {@link usePopup} */
export interface PopupOptions {
  /**
   * `hover`, the default: open while the pointer is over a trigger or the
   * keyboard is on it. `click`: a click on a trigger opens and closes it.
   */
  on?: 'hover' | 'click';
  /** The preferred side of the trigger. Another one is used without room. */
  position?: PopupSide;
  /** How long the pointer must be over a trigger before it opens, in ms. */
  delay?: number;
  /**
   * If the pointer and the Tab key can go into it, for contents with links.
   * Otherwise the pointer passes through it. Always the case with `click`.
   */
  interactive?: boolean;
  /** If an arrow points to the trigger. */
  arrow?: boolean;
  /** The look. With `none` it comes from `className` alone. */
  theme?: 'light' | 'dark' | 'none';
  /** Additional CSS class names of the popup. */
  className?: string;
  /** Additional CSS class names of the arrow. */
  arrowClassName?: string;
}

/** What {@link usePopup} adds to a trigger */
export type PopupTriggerProps = Pick<
  React.DOMAttributes<Element>,
  'onMouseEnter' | 'onFocus' | 'onMouseDown' | 'onMouseLeave' | 'onBlur' | 'onClick'
>;

/** Props of {@link Popup} */
interface PopupProps extends Required<Pick<PopupOptions, 'on' | 'position' | 'theme'>>,
  Pick<PopupOptions, 'arrow' | 'className' | 'arrowClassName'> {
  ref: React.RefObject<HTMLDivElement | null>;
  id: string;
  /** The trigger */
  anchor: Element;
  interactive: boolean;
  children: React.ReactNode;
  onClose: (anchor: Element) => void;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
}

/** The open popup, at the end of the document */
function Popup({
  ref, id, anchor, on, position, interactive, arrow, theme, className,
  arrowClassName, children, onClose, onMouseEnter, onMouseLeave
}: PopupProps) {
  const [placed, setPlaced] = React.useState<PopupPlace | null>(null);

  React.useLayoutEffect(() => {
    const popup = ref.current;
    if (!popup) {
      return;
    }
    const update = () => {
      // the window less its scrollbars, so the popup stays clear of them
      const {clientWidth, clientHeight} = document.documentElement;
      setPlaced(place(
        anchor.getBoundingClientRect(),
        {width: popup.offsetWidth, height: popup.offsetHeight},
        {width: clientWidth, height: clientHeight},
        position,
        arrow ? ARROW_GAP : undefined
      ));
    };
    update();
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update, true);
      window.removeEventListener('resize', update);
    };
  }, [ref, anchor, position, arrow, children]);

  React.useEffect(() => {
    const described = getFocusTarget(anchor) ?? anchor;
    const before = described.getAttribute('aria-describedby');
    described.setAttribute('aria-describedby', before ? `${before} ${id}` : id);
    return () => {
      if (before === null) {
        described.removeAttribute('aria-describedby');
      }
      else {
        described.setAttribute('aria-describedby', before);
      }
    };
  }, [anchor, id]);

  // What is hidden can't have the focus
  const isVisible = placed !== null;
  React.useEffect(() => {
    if (on === 'click' && isVisible && ref.current) {
      getFocusable(ref.current)[0]?.focus({preventScroll: true});
    }
  }, [on, ref, isVisible]);

  React.useEffect(() => {
    const isOutside = (target: EventTarget | null) => (
      target instanceof Node &&
      !anchor.contains(target) &&
      ref.current?.contains(target) !== true
    );
    const closeIfOutside = (event: Event) => {
      if (isOutside(event.target)) {
        onClose(anchor);
      }
    };

    // The popup is at the end of the document, but the Tab key goes through it
    // as if it came right after the trigger
    const handleTab = (event: KeyboardEvent) => {
      const popup = ref.current;
      const target = getFocusTarget(anchor);
      const links = popup ? getFocusable(popup) : [];
      if (!popup || !target || links.length === 0) {
        return;
      }
      if (!event.shiftKey && document.activeElement === target) {
        event.preventDefault();
        pointerFocused.delete(popup);
        links[0].focus();
      }
      else if (event.shiftKey && document.activeElement === links[0]) {
        event.preventDefault();
        target.focus();
      }
      else if (!event.shiftKey && document.activeElement === links.at(-1)) {
        // The browser goes on from the trigger, and not back to the popup when
        // nothing else comes after it
        popup.inert = true;
        target.focus();
        onClose(anchor);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (ref.current?.contains(document.activeElement)) {
          getFocusTarget(anchor)?.focus();
        }
        onClose(anchor);
      }
      else if (event.key === 'Tab' && interactive) {
        handleTab(event);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', closeIfOutside);
    document.addEventListener('focusin', closeIfOutside);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', closeIfOutside);
      document.removeEventListener('focusin', closeIfOutside);
    };
  }, [ref, anchor, interactive, onClose]);

  const vertical = placed?.side === 'top' || placed?.side === 'bottom';

  return ReactDOM.createPortal(
    // The handlers only keep it open or closed, its links are the controls
    <div
     ref={ref}
     id={id}
     role="tooltip"
     data-interactive={interactive ? '' : undefined}
     className={classNames(
       style.popup,
       theme === 'light' && style.light,
       theme === 'dark' && `${style['icosa-popup']}-content`,
       className
     )}
     style={placed
       ? {top: placed.top, left: placed.left}
       : {visibility: 'hidden'}}
     onMouseEnter={onMouseEnter}
     onMouseLeave={onMouseLeave}
     onMouseDown={event => pointerFocused.add(event.currentTarget)}
     // React passes the clicks on to the parents of the trigger
     onClick={event => event.stopPropagation()}>
      {arrow && placed ? (
        <span
         data-side={placed.side}
         className={style.arrow}
         style={{[vertical ? 'left' : 'top']: placed.arrow}}>
          <svg
           aria-hidden
           viewBox="0 0 32 16"
           className={classNames(
             theme === 'dark' && `${style['icosa-popup']}-arrow`,
             theme === 'light' && style['light-arrow'],
             arrowClassName
           )}>
            <path d="M16 0l16 16H0z" fill="currentcolor" />
          </svg>
        </span>
      ) : null}
      {children}
    </div>,
    document.body
  );
}

/** What {@link usePopupTrigger} returns */
export interface PopupTrigger<T> {
  /** Get the props of the trigger that opens the popup with `data`. */
  getTriggerProps: (data: T) => PopupTriggerProps;
  /** Render the popup if it is open, with the contents for its `data`. */
  renderPopup: (render: (data: T) => React.ReactNode) => React.ReactNode;
}

/**
 * What `usePopup`, `HoverPopup` and `RefLink` share. The contents are rendered
 * together with the component, so they are never out of date.
 */
export function usePopupTrigger<T>({
  on = 'hover',
  position = 'top',
  delay = 0,
  interactive: interactiveOption = false,
  arrow = false,
  theme = 'light',
  className,
  arrowClassName
}: PopupOptions): PopupTrigger<T> {
  const interactive = interactiveOption || on === 'click';
  const id = React.useId();
  const popupRef = React.useRef<HTMLDivElement>(null);
  const isPointerInside = React.useRef(false);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const [open, setOpen] = React.useState<{anchor: Element; data: T} | null>(null);

  React.useEffect(() => () => clearTimeout(timer.current), []);

  const schedule = React.useCallback((action: () => void, ms: number) => {
    clearTimeout(timer.current);
    if (ms > 0) {
      timer.current = setTimeout(action, ms);
    }
    else {
      action();
    }
  }, []);

  /** Close the popup of a trigger, unless another one has opened it since */
  const close = React.useCallback((anchor: Element) => {
    isPointerInside.current = false;
    setOpen(current => (current?.anchor === anchor ? null : current));
  }, []);

  /** Close it because the pointer has left */
  const hide = React.useCallback((anchor: Element) => {
    if (!hasKeyboardFocus(anchor) && !hasKeyboardFocus(popupRef.current)) {
      close(anchor);
    }
  }, [close]);

  const getTriggerProps = React.useCallback((data: T): PopupTriggerProps => {
    if (on === 'click') {
      return {
        onClick: event => {
          event.stopPropagation();
          const anchor = event.currentTarget;
          setOpen(current => (
            current?.anchor === anchor ? null : {anchor, data}
          ));
        }
      };
    }
    return {
      onMouseEnter: event => {
        const anchor = event.currentTarget;
        schedule(() => setOpen({anchor, data}), delay);
      },
      onFocus: event => {
        const anchor = event.currentTarget;
        schedule(() => setOpen({anchor, data}), 0);
      },
      onMouseDown: event => pointerFocused.add(event.currentTarget),
      // the pointer leaving a trigger focused from the keyboard leaves its
      // popup open
      onMouseLeave: event => {
        const anchor = event.currentTarget;
        schedule(() => hide(anchor), interactive ? LEAVE_DELAY : 0);
      },
      onBlur: event => {
        const anchor = event.currentTarget;
        if (goesInto(event, anchor)) {
          return;
        }
        pointerFocused.delete(anchor);
        if (!goesInto(event, popupRef.current) && !isPointerInside.current) {
          clearTimeout(timer.current);
          close(anchor);
        }
      }
    };
  }, [on, delay, interactive, schedule, hide, close]);

  return {
    getTriggerProps,
    renderPopup: render => open && (
      <Popup
       ref={popupRef}
       id={id}
       anchor={open.anchor}
       on={on}
       position={position}
       interactive={interactive}
       arrow={arrow}
       theme={theme}
       className={className}
       arrowClassName={arrowClassName}
       onClose={close}
       onMouseEnter={() => {
         isPointerInside.current = true;
         clearTimeout(timer.current);
       }}
       onMouseLeave={() => {
         isPointerInside.current = false;
         if (on === 'hover') {
           schedule(() => hide(open.anchor), LEAVE_DELAY);
         }
       }}>
        {render(open.data)}
      </Popup>
    )
  };
}

/** What {@link usePopup} returns */
export interface PopupResult {
  /** Get the props of the trigger that shows `content`. */
  triggerProps: (content: React.ReactNode) => PopupTriggerProps;
  /** The open popup. Render it anywhere in the component. */
  popup: React.ReactNode;
}

const renderContent = (content: React.ReactNode) => content;

/**
 * Describe links and buttons in a small box, which is shown while the pointer
 * is over one of them or it has the focus of the keyboard. It closes on
 * leaving, on blur and on Escape. No box that hides its overflow cuts it.
 *
 * A component needs it only once, however many triggers it has. For a single
 * trigger, `HoverPopup` is shorter.
 *
 * @example
 * const {triggerProps, popup} = usePopup();
 * return <><a href="#v" {...triggerProps('19 persons')}>V</a>{popup}</>;
 */
export function usePopup(options: PopupOptions = {}): PopupResult {
  const {getTriggerProps, renderPopup} = usePopupTrigger<React.ReactNode>(options);
  return {triggerProps: getTriggerProps, popup: renderPopup(renderContent)};
}
