export function interpolateTemplate(
  template: string,
  variables: Record<string, string | number | undefined>,
): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
    const value = variables[key];
    return value === undefined || value === null ? "" : String(value);
  });
}

export function resolveContractClauses(
  clauses: Array<{ heading: string; body: string }>,
  variables: Record<string, string | number>,
): Array<{ heading: string; body: string }> {
  return clauses.map((clause) => ({
    heading: interpolateTemplate(clause.heading, variables),
    body: interpolateTemplate(clause.body, variables),
  }));
}
