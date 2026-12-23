/* Field and Input: label row + box + hint, as one text field. status: default | success | warning | error. */
(function () {
  const A = window.Arcade;
  const { cx, attrs, esc, uid } = A.util;

  function FieldLabel({ htmlFor, children, required, optional, disabled }) {
    return '<div class="ui-field__label-row">'
      + `<label${attrs({ for: htmlFor, class: cx('ui-text-body-label ui-field__label', disabled && 'is-disabled') })}>${children}</label>`
      + (required ? '<span class="ui-text-caption-default ui-field__required" aria-hidden="true">*</span>' : '')
      + (optional && !required ? '<span class="ui-text-caption-default ui-field__optional">(optional)</span>' : '')
      + '</div>';
  }

  function FieldHint({ id, status = 'default', disabled, children }) {
    return `<p${attrs({ id, class: cx('ui-text-caption-default ui-field__hint', `is-${status}`, disabled && 'is-disabled') })}>${children}</p>`;
  }

  /** Wraps any control in the shared label/stack/hint layout. */
  function Field({ label, htmlFor, required, optional, disabled, hint, hintId, status = 'default', children, className }) {
    return `<div class="${cx('ui-field', className)}">`
      + (label ? FieldLabel({ htmlFor, children: label, required, optional, disabled }) : '')
      + `<div class="ui-field__stack">${children}${hint ? FieldHint({ id: hintId, status, disabled, children: hint }) : ''}</div>`
      + '</div>';
  }

  /**
   * Text input. `input` holds the native attributes (type, placeholder, value, autocomplete, ...).
   * `hint` is HTML. Add-ons are HTML strings placed inside the box.
   */
  function Input(o) {
    const { label, hint, optional, required, status = 'default', leadingIcon, trailingIcon, leadingText, trailingText, leadingAddon, trailingAddon, disabled, id, className, input = {} } = o;
    const inputId = id || uid('field');
    const hintId = `${inputId}-hint`;
    const addon = (html) => `<span class="ui-field__addon">${html}</span>`;
    const box = `<div class="${cx('ui-field__box', status !== 'default' && `is-${status}`, disabled && 'is-disabled')}">`
      + (leadingIcon ? addon(A.icons.Icon(leadingIcon)) : '')
      + (leadingText ? addon(leadingText) : '')
      + (leadingAddon ? addon(leadingAddon) : '')
      + `<input${attrs({ id: inputId, class: 'ui-text-body-large ui-field__control', disabled, 'aria-invalid': status === 'error' ? 'true' : null, 'aria-describedby': hint ? hintId : null, required })}${attrs(input)}>`
      + (trailingText ? addon(trailingText) : '')
      + (trailingAddon ? addon(trailingAddon) : '')
      + (trailingIcon ? addon(A.icons.Icon(trailingIcon)) : '')
      + '</div>';
    return Field({ label: label === undefined ? undefined : esc(label), htmlFor: inputId, required, optional, disabled, hint, hintId, status, children: box, className });
  }

  A.components.Field = Field;
  A.components.FieldLabel = FieldLabel;
  A.components.FieldHint = FieldHint;
  A.components.Input = Input;
})();
