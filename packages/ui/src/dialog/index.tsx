import React from 'react';
import classNames from 'classnames';
import {IoClose} from '@react-icons/all-files/io5/IoClose';

import style from './style.module.scss';

// A bit shorter than the animation, or the dialog flashes up at its end
const CLOSING_TIME = 450;

/** Props of {@link Dialog} */
export interface DialogProps {
  /** Called once the dialog has disappeared. Stop to render it then. */
  onClose: () => void;
  /** Whether a click next to the dialog closes it. */
  closeOnBlur?: boolean;
  /** Width of the dialog, a number means pixels. */
  width?: number | string;
  /** Accessible name of the dialog. */
  label?: string;
  /** Additional CSS class names. */
  className?: string;
  /** Content of the dialog. */
  children: React.ReactNode;
}

/** Closes the dialog around a component */
const CloseContext = React.createContext<() => void>(() => undefined);

/**
 * Hook for the content of a {@link Dialog}.
 *
 * @returns Function that closes the dialog.
 */
export function useCloseDialog(): () => void {
  return React.useContext(CloseContext);
}

/**
 * Show content in front of the page. The dialog is open as long as it is
 * rendered.
 *
 * @param props - {@link DialogProps}
 * @returns The dialog and the shade behind it.
 */
export default function Dialog({
  onClose,
  closeOnBlur = true,
  width,
  label,
  className,
  children
}: DialogProps) {
  const [closing, setClosing] = React.useState(false);

  const close = React.useCallback(() => setClosing(true), []);

  const onCloseRef = React.useRef(onClose);
  React.useEffect(() => {
    onCloseRef.current = onClose;
  });

  React.useEffect(
    () => {
      if (!closing) {
        return;
      }
      const timeout = setTimeout(() => onCloseRef.current(), CLOSING_TIME);
      return () => clearTimeout(timeout);
    },
    [closing]
  );

  const handleClick = (evt: React.MouseEvent<HTMLDivElement>) => {
    if (closeOnBlur && evt.target === evt.currentTarget) {
      close();
    }
  };

  return (
    <CloseContext.Provider value={close}>
      <div
        className={classNames(
          style.modal, closing ? style.closing : null, className
        )}
        onClick={handleClick}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-label={label}
          className={style.dialog}
          style={width === undefined ? undefined : {width}}
        >
          <button
            type="button"
            name="close"
            aria-label="Close"
            className={style['close-button']}
            onClick={close}
          >
            <IoClose />
          </button>
          {children}
        </div>
      </div>
    </CloseContext.Provider>
  );
}
