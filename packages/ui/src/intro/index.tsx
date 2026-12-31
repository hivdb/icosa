import React from 'react';
import classNames from 'classnames';

import style from './style.module.scss';
import type {IntroHeaderProps, IntroHeaderSupplementProps, IntroProps} from './types';

export type {IntroHeaderProps, IntroHeaderSupplementProps, IntroProps};

/** The class name of the {@link Intro} */
const ClassNameContext = React.createContext<string | null>(null);

/** The first part of an {@link Intro}, with a line below */
export function IntroHeader({children}: IntroHeaderProps) {
  return <header>{children}</header>;
}

/** Small text at the right side of an {@link IntroHeader} */
export function IntroHeaderSupplement({children}: IntroHeaderSupplementProps) {
  const parentClassName = React.useContext(ClassNameContext);
  const className = classNames(
    style.supplement,
    parentClassName ? `${parentClassName}-supplement` : null
  );

  return <div className={className}>{children}</div>;
}

/** Introduction of a page: an {@link IntroHeader} and the text after it */
export default function Intro({className, children}: IntroProps) {
  let header: React.ReactNode = null;
  let body: React.ReactNode[] = [];
  if (!(children instanceof Array)) {
    children = [children];
  }
  for (const element of children) {
    if (React.isValidElement(element) && element.type === IntroHeader) {
      header = element;
    }
    else {
      body.push(element);
    }
  }

    return <ClassNameContext.Provider value={className ?? null}>
    <div className={classNames(className, style.intro)}>
      {header}
      {body.length > 0 ?
        <section>
          {body}
        </section> :
        null}
    </div>
  </ClassNameContext.Provider>;
}

