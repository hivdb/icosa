import React from 'react';
import ReactDOM from 'react-dom';
import classNames from 'classnames';

import style from './style.module.scss';

/** The room kept from the edges of the window and from the trigger */
const MARGIN = 6;

/**
 * The triggers focused by a pointer (a Ctrl- or middle-click), which show no
 * focus ring, unlike those focused from the keyboard
 */
const pointerFocused = new WeakSet<Element>();

/** A size in pixels */
interface Size {
  width: number;
  height: number;
}

/** A place in the window, in pixels */
interface Position {
  top: number;
  left: number;
}

/** Where a trigger is in the window */
type TriggerRect = Pick<DOMRect, 'top' | 'bottom' | 'left' | 'width'>;


/**
 * Find the place of a popover: above its trigger and centered on it, or below
 * it if there is no room above. It is always inside of the window.
 *
 * @param rect - Where the trigger is.
 * @param size - The size of the popover.
 * @param view - The width of the window without its scrollbar.
 */
export function place(
  rect: TriggerRect, size: Size, view: Pick<Size, 'width'>
): Position {
  const above = rect.top - MARGIN - size.height;
  const centered = rect.left + (rect.width - size.width) / 2;
  const maxLeft = view.width - size.width - MARGIN;
  return {
    top: above >= MARGIN ? above : rect.bottom + MARGIN,
    left: Math.max(MARGIN, Math.min(centered, maxLeft))
  };
}


/** Props of {@link Popover} */
interface PopoverProps {
  id: string;
  /** The trigger */
  anchor: Element;
  className?: string;
  children: React.ReactNode;
  onClose: () => void;
}

/** The open popover, at the end of the document */
function Popover({
  id, anchor, className, children, onClose
}: PopoverProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [position, setPosition] = React.useState<Position | null>(null);

  React.useLayoutEffect(() => {
    const update = () => {
      if (!ref.current) {
        return;
      }
      const {offsetWidth, offsetHeight} = ref.current;
      // the window less its scrollbar, so the popover stays clear of it
      const {clientWidth} = document.documentElement;
      setPosition(place(
        anchor.getBoundingClientRect(),
        {width: offsetWidth, height: offsetHeight},
        {width: clientWidth}
      ));
    };
    update();
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update, true);
      window.removeEventListener('resize', update);
    };
  }, [anchor, children]);

  React.useEffect(() => {
    anchor.setAttribute('aria-describedby', id);
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      anchor.removeAttribute('aria-describedby');
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [anchor, id, onClose]);

  return ReactDOM.createPortal(
    <div
     ref={ref}
     id={id}
     role="tooltip"
     className={classNames(style.popover, className)}
     style={position || {visibility: 'hidden'}}>
      {children}
    </div>,
    document.body
  );
}

/** What {@link usePopover} adds to a trigger */
export type TriggerProps = Required<Pick<
  React.DOMAttributes<Element>,
  'onMouseEnter' | 'onFocus' | 'onMouseDown' | 'onMouseLeave' | 'onBlur'
>>;

/** What {@link usePopover} returns */
export interface PopoverTrigger {
  /** Get the props of the trigger that shows `content`. It never changes. */
  triggerProps: (content: React.ReactNode) => TriggerProps;
  /** The open popover. Render it anywhere in the component. */
  popover: React.ReactNode;
}

/** Options of {@link usePopover} */
export interface PopoverOptions {
  /** Additional CSS class names of the popover. */
  className?: string;
}

/**
 * Describe links and buttons in a small box, which is shown while the pointer
 * is over one of them or it has the focus of the keyboard. It closes on
 * leaving, on blur and on Escape. No box that hides its overflow cuts it.
 *
 * A component needs it only once, however many triggers it has.
 *
 * @example
 * const {triggerProps, popover} = usePopover();
 * return <><a href="#v" {...triggerProps('19 persons')}>V</a>{popover}</>;
 */
export function usePopover({className}: PopoverOptions = {}): PopoverTrigger {
  const id = React.useId();
  const [open, setOpen] = React.useState<{
    anchor: Element;
    content: React.ReactNode;
  } | null>(null);
  const close = React.useCallback(() => setOpen(null), []);

  const triggerProps = React.useCallback((content: React.ReactNode): TriggerProps => {
    const show = (event: React.SyntheticEvent) => setOpen({
      anchor: event.currentTarget, content
    });
    const hide = (event: React.SyntheticEvent) => {
      const anchor = event.currentTarget;
      setOpen(current => (current?.anchor === anchor ? null : current));
    };
    return {
      onMouseEnter: show,
      onFocus: show,
      onMouseDown: event => pointerFocused.add(event.currentTarget),
      // the pointer leaving a trigger focused from the keyboard leaves its
      // popover open
      onMouseLeave: event => {
        const trigger = event.currentTarget;
        if (
          document.activeElement !== trigger || pointerFocused.has(trigger)
        ) {
          hide(event);
        }
      },
      onBlur: event => {
        pointerFocused.delete(event.currentTarget);
        hide(event);
      }
    };
  }, []);

  return {
    triggerProps,
    popover: open && (
      <Popover
       id={id}
       anchor={open.anchor}
       className={className}
       onClose={close}>
        {open.content}
      </Popover>
    )
  };
}
