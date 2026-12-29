import {render, screen, fireEvent} from '@testing-library/react';
import {afterEach, describe, it, expect, vi} from 'vitest';
import '@testing-library/jest-dom';

import {checkMessagesOnSubmit, Form, FormButtons} from '../src';
import style from '../src/style.module.scss';

describe('Form', () => {
  it('tells above the fields that there are errors', () => {
    const {container, rerender} = render(<Form className="mine">x</Form>);
    expect(container.firstChild).toHaveClass(style['form-horizontal'], 'mine');
    expect(screen.queryByText(/Please fix/)).toBeNull();
    rerender(<Form inline invalid>x</Form>);
    expect(container.firstChild).toHaveClass(style['form-inline']);
    expect(screen.getByText('Error: Please fix following errors.'))
      .toBeInTheDocument();
  });
});

describe('FormButtons', () => {
  it('shows the buttons that are asked for', () => {
    const onPreview = vi.fn();
    render(
      <FormButtons
        showPreview showReset={false} submitText="Save" onPreview={onPreview}
        submitProps={{disabled: true, 'data-mark': 'x'}}
      >
        <a href="/">Back</a>
      </FormButtons>
    );
    expect(screen.getAllByRole('button').map(button => button.textContent))
      .toEqual(['Save', 'Preview']);
    const save = screen.getByRole('button', {name: 'Save'});
    expect(save).toBeDisabled();
    expect(save).toHaveAttribute('data-mark', 'x');
    fireEvent.click(screen.getByRole('button', {name: 'Preview'}));
    expect(onPreview).toHaveBeenCalled();
    expect(screen.getByRole('link', {name: 'Back'})).toBeInTheDocument();
  });
});

describe('checkMessagesOnSubmit', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const check = (level: 'error' | 'warning' | 'info', confirmed = true) => {
    vi.spyOn(window, 'scroll').mockImplementation(() => undefined);
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(confirmed);
    const onSuccess = vi.fn();
    const onFailure = vi.fn();
    checkMessagesOnSubmit([{level, text: ''}], onSuccess, onFailure);
    return [
      onSuccess.mock.calls.length,
      onFailure.mock.calls.length,
      confirm.mock.calls.length
    ];
  };

  it('stops at errors and asks about warnings', () => {
    expect(check('error')).toEqual([0, 1, 0]);
    expect(check('warning', true)).toEqual([1, 0, 1]);
    vi.restoreAllMocks();
    expect(check('warning', false)).toEqual([0, 0, 1]);
    vi.restoreAllMocks();
    expect(check('info')).toEqual([1, 0, 0]);
  });
});
