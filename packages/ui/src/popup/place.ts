/** A side of the trigger */
export type PopupSide = 'top' | 'right' | 'bottom' | 'left';

/** A size in pixels */
interface Size {
  width: number;
  height: number;
}

/** Where a trigger is in the window */
type TriggerRect = Pick<
  DOMRect, 'top' | 'right' | 'bottom' | 'left' | 'width' | 'height'
>;

/** Where a popup is in the window, in pixels */
export interface PopupPlace {
  side: PopupSide;
  top: number;
  left: number;
  /** The center of the trigger, from the start of the popup's edge next to it */
  arrow: number;
}

/** The room kept from the edges of the window */
const MARGIN = 6;

/** The room kept between the arrow and the corners of the popup */
const ARROW_MARGIN = 14;

const OPPOSITE: Record<PopupSide, PopupSide> = {
  top: 'bottom',
  right: 'left',
  bottom: 'top',
  left: 'right'
};

/** Limit a value. The lower limit wins if there is no room. */
const clamp = (value: number, min: number, max: number) => (
  Math.max(min, Math.min(value, max))
);

/**
 * Find the place of a popup: on the preferred side of its trigger, on the
 * opposite one if it has no room there, or else on another side. It is centered
 * on the trigger, but moved as far as needed to stay inside of the window.
 *
 * @param rect - Where the trigger is.
 * @param size - The size of the popup.
 * @param view - The size of the window without its scrollbars.
 * @param prefer - The preferred side.
 * @param gap - The room between the trigger and the popup.
 */
export function place(
  rect: TriggerRect,
  size: Size,
  view: Size,
  prefer: PopupSide = 'top',
  gap = MARGIN
): PopupPlace {
  // What is left on each side with the popup there
  const room: Record<PopupSide, number> = {
    top: rect.top - gap - size.height - MARGIN,
    right: view.width - rect.right - gap - size.width - MARGIN,
    bottom: view.height - rect.bottom - gap - size.height - MARGIN,
    left: rect.left - gap - size.width - MARGIN
  };
  const others: PopupSide[] = prefer === 'top' || prefer === 'bottom'
    ? ['right', 'left'] : ['top', 'bottom'];
  const sides = [prefer, OPPOSITE[prefer], ...others];
  const side = sides.find(name => room[name] >= 0)
    ?? sides.reduce((best, name) => (room[name] > room[best] ? name : best));

  if (side === 'top' || side === 'bottom') {
    const center = rect.left + rect.width / 2;
    const left = clamp(
      center - size.width / 2, MARGIN, view.width - size.width - MARGIN
    );
    return {
      side,
      top: side === 'top' ? rect.top - gap - size.height : rect.bottom + gap,
      left,
      arrow: clamp(center - left, ARROW_MARGIN, size.width - ARROW_MARGIN)
    };
  }
  const center = rect.top + rect.height / 2;
  const top = clamp(
    center - size.height / 2, MARGIN, view.height - size.height - MARGIN
  );
  return {
    side,
    top,
    left: side === 'left' ? rect.left - gap - size.width : rect.right + gap,
    arrow: clamp(center - top, ARROW_MARGIN, size.height - ARROW_MARGIN)
  };
}
