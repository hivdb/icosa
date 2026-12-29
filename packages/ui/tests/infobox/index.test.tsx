import {render, screen, fireEvent} from '@testing-library/react';
import {beforeEach, describe, it, expect, vi} from 'vitest';
import '@testing-library/jest-dom';

const push = vi.hoisted(() => vi.fn());
vi.mock('found', () => ({
  Link: ({to, children, ...props}: any) => <a href={to} {...props}>{children}</a>,
  useRouter: () => ({router: {push}})
}));

import Infobox from '../../src/infobox';
import InfoboxPlaceholder from '../../src/infobox/placeholder';
import style from '../../src/infobox/style.module.scss';

describe('Infobox', () => {
  beforeEach(() => push.mockClear());

  it('shows one or several values', () => {
    const {container} = render(
      <Infobox
        items={[
          {title: 'MRN', titlePlural: 'MRNs', value: ['1', '2']},
          {title: 'Physician', titlePlural: 'Physicians', value: ['Doe, J']},
          {value: 'note'}
        ]}
      />
    );
    expect(container).toHaveTextContent(/^MRNs: 12Physician: Doe, Jnote$/);
    expect(screen.getByText('Doe, J')).toHaveClass(style['has-comma']);
    expect(screen.getByText('1')).not.toHaveClass(style['has-comma']);
  });

  it('opens its page with a double click', () => {
    render(<Infobox linkTo="/patients/1" hoverTip="view" items={[]} />);
    const box = screen.getByTitle('Double click to view');
    fireEvent.click(box);
    expect(push).not.toHaveBeenCalled();
    fireEvent.doubleClick(box);
    expect(push).toHaveBeenCalledWith('/patients/1');
    expect(screen.getByRole('link', {name: 'view'}))
      .toHaveAttribute('href', '/patients/1');
  });

  it('can keep the page and be used without one', () => {
    const onDoubleClick = vi.fn(evt => evt.preventDefault());
    render(
      <Infobox linkTo="/x" onDoubleClick={onDoubleClick}>content</Infobox>
    );
    fireEvent.doubleClick(screen.getByText('content'));
    expect(onDoubleClick).toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
  });

  it('runs the action of a tip without a page', () => {
    const onUse = vi.fn();
    render(<Infobox hoverTip="select" onDoubleClick={onUse} />);
    fireEvent.click(screen.getByText('select'));
    expect(onUse).toHaveBeenCalledTimes(1);
  });

  it('opens the page of a placeholder with a single click', () => {
    const {container} = render(
      <InfoboxPlaceholder linkTo="/new">Add new sample</InfoboxPlaceholder>
    );
    fireEvent.click(container.firstElementChild!);
    expect(push).toHaveBeenCalledWith('/new');
    expect(screen.getByRole('link', {name: 'Add new sample'}))
      .toHaveAttribute('href', '/new');
  });
});
