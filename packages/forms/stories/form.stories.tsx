import type {Meta, StoryObj} from '@storybook/react-vite';
import React from 'react';

import {
  checkMessagesOnSubmit, DateInput, Form, FormButtons, ReadOnlyInput,
  SelectInput, TextArea, TextInput, type Message
} from '../src';

const meta = {
  title: 'forms/Form',
  component: Form
} satisfies Meta<typeof Form>;

export default meta;

type Story = StoryObj<typeof meta>;

const EMPTY = {
  fullname: '', birthday: null as Date | null, clinic: null as string | null,
  notes: ''
};

function RecordForm() {
  const [record, setRecord] = React.useState(EMPTY);
  const [invalid, setInvalid] = React.useState(false);
  const [saved, setSaved] = React.useState(false);
  const update = (changes: Partial<typeof EMPTY>) => {
    setSaved(false);
    setRecord({...record, ...changes});
  };
  const messages: Message[] = invalid && !record.fullname ? [
    {level: 'error', text: 'Full name is required.'}
  ] : [];

  return (
    <Form invalid={messages.length > 0}>
      <TextInput
        name="fullname" label="Full name" placeholder={['Lastname', 'Firstname']}
        value={record.fullname} messages={messages}
        onChange={fullname => update({fullname})}
      />
      <DateInput
        name="birthday" label="DOB" value={record.birthday}
        onChange={birthday => update({birthday})}
      />
      <SelectInput
        name="clinic" value={record.clinic}
        options={['Starfleet Medical', 'Deep Space Nine'].map(
          label => ({label, value: label})
        )}
        onChange={option => update({clinic: option?.value ?? null})}
      />
      <TextArea
        name="notes" minRows={3} value={record.notes}
        onChange={notes => update({notes})}
      />
      <ReadOnlyInput
        name="status" value={saved ? 'Saved' : undefined}
        placeholder="Not saved"
      />
      <FormButtons
        onSubmit={evt => {
          evt.preventDefault();
          checkMessagesOnSubmit(
            record.fullname ? [] : [{level: 'error', text: ''}],
            () => setSaved(true), () => setInvalid(true)
          );
        }}
        onReset={() => {
          setRecord(EMPTY);
          setInvalid(false);
          setSaved(false);
        }}
      />
    </Form>
  );
}

/** Submit it without a name to see the messages */
export const NewRecord: Story = {render: () => <RecordForm />};

export const Inline: Story = {
  render: () => (
    <Form inline>
      <TextInput name="search" />
      <FormButtons submitText="Search" showReset={false} />
    </Form>
  )
};
