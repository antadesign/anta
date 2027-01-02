# FormGroup design discussion

A form can mix full-width fields, two fields on one row, and a section of settings with labels beside their controls. FormGroup would coordinate the fields in one such section. A native form would still own validation, reset, and submission. A fieldset and legend could enclose controls that answer one question together.

## Two layouts to try

| Example | What should line up? | What changes in a narrow container? |
| --- | --- | --- |
| City and postal code side by side | The two inputs start at the same height even when one label wraps. Each field keeps its hint or error directly below its own input. | The fields stack in reading order. Each label, control, and hint stays together. |
| Settings with labels beside their controls | Inputs and their hints start at a common horizontal position. A checkbox keeps its caption beside its mark. | Each label moves above its field. A checkbox keeps its caption beside its mark. |

The first example aligns controls across a row. The second aligns controls down a column. Those are separate choices. A group might support either arrangement, or both together.

## Composition

Start with direct field children. Keep each field responsible for its accessible name, description, error, and focus target. FormGroup could position the regions the field already renders. A consumer would still write a label and a hint once. Test a composed field such as InputDate alongside Input and a RadioGroup with a group label and three option labels.

Use CSS on the group to size columns, set gaps, and span a field across a row. A group inside a dialog should respond to the space the dialog gives it. Ordinary content and action buttons should keep the placement the author gives them.

## First decision

Should placing two inputs in a group promise aligned control tops when one label wraps, or should a group only coordinate label placement within each field? If it promises alignment across fields, try the city and postal code example with a two-line label, a missing hint, and a validation error before choosing prop names. Also check zoom, right-to-left text, keyboard order, and the layout before custom elements register.
