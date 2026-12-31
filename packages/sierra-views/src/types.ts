/** Types shared by the pages of all viruses */
import type React from 'react';
import type {Match, Router} from 'found';
import type {ObservePayload} from '@hivdb/hooks/use-scroll-observer';

import type {CurrentSelected} from '@hivdb/sierra-ui/analysis-types';
import type {
  ConfigOverrides, PackageConfig, SierraConfig
} from '@hivdb/sierra-ui/sierra-config';

/** Props of the page with the input forms */
export interface FormsPageProps {
  /** Which form it is, used in the names of the messages */
  curAnalysis: string;
  match: Match;
  router: Router;
}

/** Options of the function which makes the routes of a virus */
export interface VirusRoutesOptions {
  /** Path before those of the pages */
  pathPrefix?: string;
  /** Page to open first */
  defaultForm?: string;
  /** Settings which win over those of the package */
  config?: ConfigOverrides;
  /** Props for the forms, which win over those of the router */
  formProps?: {match?: Match; router?: Router};
  /** CSS color variables */
  colors?: Record<string, string>;
  /** Additional class name for the root element */
  className?: string;
}

/** Props of the component around all pages of a virus */
export interface VirusLayoutProps {
  children?: React.ReactNode;
  /** Data of the route */
  data: Pick<VirusRoutesOptions, 'config' | 'colors' | 'className'> & {
    defaultConfig: PackageConfig;
  };
}

/** Props of a page with reports */
export interface ReportPageProps {
  match: Match;
  router: Router;
}

/** Props of the component which queries the results for the reports */
export interface ReportContainerProps extends ReportPageProps {
  config: Readonly<SierraConfig>;
  /** Only load the results which are shown */
  lazyLoad: boolean;
  /** How to show the results: `default` or `printable` */
  output: string;
  currentSelected: CurrentSelected;
}

/** Props of the report of a single input */
export interface SingleReportProps {
  /** How to show the results: `default` or `printable` */
  output: string;
  /** Position in the list of inputs */
  index: number;
  onObserve: (payload: ObservePayload) => void;
  onDisconnect: (payload: ObservePayload) => void;
}
