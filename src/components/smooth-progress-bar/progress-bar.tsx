import React from 'react';

export interface ProgressBarProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Percentage between 0 and 100. */
  completed: number;
  color: string;
}

/** Horizontal bar filled up to `completed` percent. */
export default function ProgressBar({
  completed,
  color,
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
          height: 10
        }}
      >
        {children}
      </div>
    </div>
  );
}
