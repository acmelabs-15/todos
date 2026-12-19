/** Puts each part in its `{{name}}` place. The words of a part stay as they are, whatever they hold. */
export const fillTemplate = (template: string, parts: Record<string, string>) =>
  template.replace(/\{\{(\w+)\}\}/g, (_, name: string) => {
    if (!Object.hasOwn(parts, name)) throw new Error(`the template needs ${name}`);
    return parts[name]!;
  });
