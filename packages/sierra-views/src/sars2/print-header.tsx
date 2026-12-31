import React from 'react';

import ConfigContext from '@hivdb/sierra-ui/config-context';

import Intro, {
  IntroHeader,
  IntroHeaderSupplement
} from '@hivdb/ui/intro';
import Button from '@hivdb/ui/button';
import {FaPrint} from '@react-icons/all-files/fa/FaPrint';


import style from './style.module.scss';

/** Props of {@link PrintHeader} */
interface PrintHeaderProps {
  /** The current analysis identifier used to fetch localized titles. */
  curAnalysis: string;
}

/**
 * Render a header used on printable versions of analysis reports.
 *
 * @param curAnalysis Identifier of the active analysis, used to resolve
 * the localized report title.
 * @returns JSX element containing the title and a print button.
 */
export default function PrintHeader({curAnalysis}: PrintHeaderProps) {

  let title = 'Sierra Analysis Report';

  const now = React.useMemo(() => new Date(), []);

  const [config, isPending] = ConfigContext.use();

  if (!isPending && config) {
    title = config.messages[`${curAnalysis}-report-title`] || title;
  }

  return <Intro>
    <IntroHeader>
      <h1>{title}</h1>
      <IntroHeaderSupplement>
        <Button
         onClick={window.print}
         className={style['print-btn']}
         btnSize="normal" btnStyle="primary">
          <FaPrint /> Print
        </Button>
      </IntroHeaderSupplement>
      <p>Generated at {now.toLocaleString()}</p>
    </IntroHeader>
  </Intro>;

}
