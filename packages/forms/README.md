# @hivdb/forms

Form fields of the programs that keep records, such as
[ClinViro](https://github.com/hivdb/clinviro). Each field comes with its label
and with the messages of the validation.

```tsx
import {
  Form, FormButtons, TextInput, DateInput, checkMessagesOnSubmit
} from '@hivdb/forms';

<Form invalid={isInvalid}>
  <TextInput
    name="fullname" label="Full name" delimiter=", "
    placeholder={['Lastname', 'Firstname']}
    value={fullname} onChange={setFullname}
    messages={[{level: 'error', text: 'Last name is required.'}]} />
  <DateInput
    name="birthday" label="DOB"
    value={birthday} onChange={setBirthday} />
  <FormButtons onSubmit={handleSubmit} onReset={handleReset} />
</Form>
```

A new record is typed into empty fields. For a saved one, set
`editableByDefault={false}`: the field shows its value, and turns into an input
after a double click or a click on "(edit)". With `readOnly` it never does.
`useEditable` does the same for your own fields.

The fields are controlled: `value` is what they show, and `onChange` gets the
new value instead of an event.

| Component | Value |
| --- | --- |
| `TextInput` | text; with a list of placeholders, one input for each part of it |
| `TextArea` | text of several lines, as high as its content |
| `DateInput` | `Date` or `null` |
| `SelectInput` | `value` of one of the `options`, or `null` |
| `ReadOnlyInput` | text or children, never editable |

The components import Sass modules and a CSS file, so your bundler has to handle
them. Vite and webpack do once `sass` is installed.
