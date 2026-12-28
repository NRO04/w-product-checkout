/**
 * Takes the user to the first field that they have to correct.
 *
 * @param errors - Messages by the `name` of each field.
 * @author Nicolas Rengifo
 */
export function focusFirstError(form: HTMLFormElement, errors: Record<string, string>): void {
  const field = Array.from(form.elements).find(
    (element) => element instanceof HTMLInputElement && element.name in errors,
  );

  if (field instanceof HTMLInputElement) field.focus();
}
