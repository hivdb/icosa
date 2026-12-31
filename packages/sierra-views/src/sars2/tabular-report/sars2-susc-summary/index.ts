import type {TabularReport} from '@hivdb/sierra-ui/tabular-report/types';

import abSuscSummary from './antibodies';
import type {AbSuscSummaryArgs} from './antibodies';
// import cpSuscSummary from './conv-plasma';
// import vpSuscSummary from './vacc-plasma';

/**
 * Aggregate susceptibility summary tables.
 */
export default function suscSummary(
  props: AbSuscSummaryArgs
): TabularReport[] {
  return [
    ...abSuscSummary(props)/*,
    ...cpSuscSummary(props),
    ...vpSuscSummary(props)*/
  ];
}
