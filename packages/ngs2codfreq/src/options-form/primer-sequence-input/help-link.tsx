import ExtLink from '@hivdb/ui/link/external';

/** Props for {@link HelpLink}. */
export interface HelpLinkProps {
  option: string;
  anchor: string;
}

/** Name of a Cutadapt option, with a link to its documentation. */
export default function HelpLink({option, anchor}: HelpLinkProps) {
  return <>
    Cutadapt option "{option}".
    <br />
    Check {' '}
    <ExtLink
     href={
       "https://cutadapt.readthedocs.io/en/v4.1/guide.html" +
       anchor
     }>
      the documentation
    </ExtLink> for more information.
  </>;
}
