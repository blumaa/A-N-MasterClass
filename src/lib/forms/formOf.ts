// Hidden-field values as FormData, for actions run from a menu or dialog instead of a <form>.
export function formOf(fields: Record<string, string>): FormData {
  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) form.set(name, value);
  return form;
}
