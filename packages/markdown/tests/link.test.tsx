import {render} from '@testing-library/react';
import {describe, it, expect, vi} from 'vitest';
import '@testing-library/jest-dom';

vi.mock('found', () => ({
  Link: ({to, ...props}: any) => <a data-testid="found-link" href={to} {...props} />
}));

import MarkdownLink from '../src/link';

describe('MarkdownLink', () => {
  it('renders external links with target _blank', () => {
    const {container} = render(<MarkdownLink href="https://example.com">ext</MarkdownLink>);
    const anchor = container.querySelector('a');
    expect(anchor).toHaveAttribute('href', 'https://example.com');
    expect(anchor).toHaveAttribute('target', '_blank');
  });

  it('renders internal links with Link component', () => {
    const {getByTestId} = render(<MarkdownLink href="/about">About</MarkdownLink>);
    const link = getByTestId('found-link');
    expect(link).toHaveAttribute('href', '/about');
  });

  it('honors explicit target prop', () => {
    const {container} = render(<MarkdownLink href="/home" target="_self">Home</MarkdownLink>);
    const anchor = container.querySelector('a');
    expect(anchor).toHaveAttribute('target', '_self');
  });

  it('parses bang-prefixed link syntax', () => {
    const {getByTestId} = render(<MarkdownLink href="!link: /test">Test</MarkdownLink>);
    const link = getByTestId('found-link');
    expect(link).toHaveAttribute('href', '/test');
  });

  it('keeps the colons of an address after a bang', () => {
    const {container} = render(
      <MarkdownLink href="!link:https://example.com">Test</MarkdownLink>
    );
    expect(container.querySelector('a'))
      .toHaveAttribute('href', 'https://example.com');
  });

  it('leaves the addresses of other programs to the browser', () => {
    const node: any = {type: 'element', tagName: 'a'};
    const {container, queryByTestId} = render(
      <MarkdownLink href="mailto:a@example.com" node={node}>Mail</MarkdownLink>
    );
    expect(queryByTestId('found-link')).toBeNull();
    const anchor = container.querySelector('a');
    expect(anchor).toHaveAttribute('href', 'mailto:a@example.com');
    expect(anchor).not.toHaveAttribute('node');
  });

  it('handles bang syntax without href', () => {
    const {container} = render(<MarkdownLink href="!link:">Empty</MarkdownLink>);
    const anchor = container.querySelector('a');
    expect(anchor).toHaveAttribute('href', '');
  });
});
