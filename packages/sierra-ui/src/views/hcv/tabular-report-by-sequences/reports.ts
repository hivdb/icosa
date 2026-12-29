import useTabularReports from '@hivdb/ui/tabular-report/reports';
import {subOptionProcessors} from './sub-options';

function HCVTabularReports(props: any) {
  useTabularReports({
    ...props,
    subOptionProcessors
  });
  return null;
}


export default HCVTabularReports;
