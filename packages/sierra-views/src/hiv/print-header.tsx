import React, {ReactElement} from 'react';
import Intro, {
  IntroHeader,
  IntroHeaderSupplement
} from '@hivdb/ui/intro';
import Button from '@hivdb/ui/button';
import {ConfigContext} from '@hivdb/sierra-ui/report';
import {FaPrint} from '@react-icons/all-files/fa/FaPrint';


import style from './style.module.scss';
/** Props of {@link PrintHeader} */
interface PrintHeaderProps {
  /** Identifier for the currently selected analysis */
  curAnalysis?: string;
}

/**
 * Header section rendered at the top of printable reports.
 *
 * @param props - {@link PrintHeaderProps}
 * @returns React element containing title and print button.
 */
export default function PrintHeader({ curAnalysis }: PrintHeaderProps): ReactElement {
  let title = 'Sierra Analysis Report';

  const now = React.useMemo(() => new Date(), []);

  const [config, isPending] = ConfigContext.use();

  if (!isPending && config) {
    title = config.messages?.[`${curAnalysis}-report-title`] || title;
  }

  return (
    <Intro>
      <IntroHeader>
        <h1>{title}</h1>
        <IntroHeaderSupplement>
          <Button
            onClick={window.print}
            className={style['print-btn']}
            btnSize="normal"
            btnStyle="primary"
          >
            <FaPrint /> Print
          </Button>
        </IntroHeaderSupplement>
        <p>Generated at {now.toLocaleString()}</p>
      </IntroHeader>
    </Intro>
  );
}
