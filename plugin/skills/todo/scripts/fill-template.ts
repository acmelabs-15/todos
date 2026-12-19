/** Puts each part in its `{{name}}` place. The words of a part stay as they are, whatever they hold. */
export function fillTemplate(template: string, parts: Record<string, string>) {
  const byName = new Map(Object.entries(parts));
  return template.replaceAll(/\{\{(?<name>\w+)\}\}/gu, (_, name: string) => {
    const part = byName.get(name);
    if (part === undefined) {
      throw new Error(`the template needs ${name}`);
    }
    return part;
  });
}
