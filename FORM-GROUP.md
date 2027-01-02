# FormGroup design discussion

A form can mix full-width fields, two fields on one row, and a section of settings with labels beside their controls. FormGroup would coordinate the fields in one such section. A native form would still own validation, reset, and submission. A fieldset and legend could enclose controls that answer one question together.

## Example: delivery settings

Use one form with a full-width address, City and postal code on the same row, a delivery date, and a checkbox labeled “Send delivery updates.” Give City a hint, give postal code a label long enough to wrap, and show a validation error under the date.

| Within the same form | What should line up? | What changes in a narrow container? |
| --- | --- | --- |
| City and postal code side by side | The two inputs start at the same height even when one label wraps. Each field keeps its hint or error directly below its own input. | The fields stack in reading order. Each label, control, and hint stays together. |
| Settings with labels beside their controls | Inputs and their hints start at a common horizontal position. A checkbox keeps its caption beside its mark. | Each label moves above its field. A checkbox keeps its caption beside its mark. |

In the wide dialog, the address, the City control, and the date share a starting edge. City and postal code share a control top edge even when the postal code label wraps. The checkbox mark starts at the same edge as the address control. Its caption stays beside it. In the narrow dialog, postal code follows City and each hint or error follows its field. Scope alignment to this group so another section can choose its own arrangement.

## Composition

Start with direct field children. Keep each field responsible for its accessible name, description, error, and focus target. FormGroup could position the regions the field already renders. A consumer would still write a label and a hint once. Test a composed field such as InputDate alongside Input and a RadioGroup with a group label and three option labels.

Use CSS on the group to size columns, set gaps, and span a field across a row. A group inside a dialog should respond to the space the dialog gives it. Ordinary content and action buttons should keep the placement the author gives them.

## Open design decision

Should a group infer its label column from the longest label, or should authors set that width in CSS? Compare the same form with a short address label and a long translated address label. An automatic column saves configuration, but a long label can leave too little room for the controls. Try an automatic width with a CSS maximum and let labels wrap beyond it. Check zoom, right-to-left text, keyboard order, and the layout before custom elements register before choosing the API.
