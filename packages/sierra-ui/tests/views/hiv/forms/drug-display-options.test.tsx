import {fireEvent, render, screen} from '@testing-library/react';
import {describe, expect, it, vi} from 'vitest';

vi.mock('@hivdb/markdown', () => ({
  default: ({children}: {children: string}) => <>{children}</>
}));

import useDrugDisplayOptions from
  '../../../../src/views/hiv/forms/drug-display-options';

type Config = Parameters<typeof useDrugDisplayOptions>[0];

function Form(config: Config) {
  const [element, getSubmitState] = useDrugDisplayOptions(config);
  return <>
    {element}
    <output>{getSubmitState().disabledDrugs.sort().join()}</output>
  </>;
}

const messages = {
  'drug-display-options-select-all': 'Select all',
  'drug-display-options-reset': 'Reset'
};
const drugDisplayOptions = [{
  drugClass: 'PI',
  drugs: [{name: 'ATV'}, {name: 'DRV', disabled: true}, {name: 'NFV'}]
}] as Config['drugDisplayOptions'];

const disabled = () => screen.getByRole('status').textContent;

describe('drugs to show in the reports', () => {
  it('are selected one by one or all at once', () => {
    render(
      <Form
        messages={messages}
        drugDisplayOptions={drugDisplayOptions}
        drugDisplayNames={{ATV: 'ATV/r'}}
      />
    );
    expect(disabled()).toBe('ATV,NFV');
    fireEvent.click(screen.getByLabelText('ATV/r'));
    expect(disabled()).toBe('NFV');
    fireEvent.click(screen.getByLabelText('ATV/r'));
    expect(disabled()).toBe('ATV,NFV');
    fireEvent.click(screen.getByText('Select all'));
    expect(disabled()).toBe('');
    fireEvent.click(screen.getByText('Reset'));
    expect(disabled()).toBe('ATV,NFV');
  });

  it('are not shown without configuration', () => {
    render(<Form messages={messages} drugDisplayOptions={undefined} />);
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(disabled()).toBe('');
  });
});
