import React from 'react';

/** Props of {@link ProgressBar} */
export interface ProgressBarProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Percentage between 0 and 100. */
  completed: number;
  /** CSS color of the filled part. */
  color?: string;
  /** Height in pixels. */
  height?: number;
}

/** Horizontal bar filled up to `completed` percent. */
export default function ProgressBar({
  completed,
  color = '#0bd318',
  height = 10,
  className = 'progressbar-container',
  children,
  ...props
}: ProgressBarProps) {
  return (
    <div className={className} {...props}>
      <div
        className="progressbar-progress"
        style={{
          backgroundColor: color,
          width: `${completed}%`,
          transition: 'width 200ms',
          height
        }}
      >
        {children}
      </div>
    </div>
  );
}
