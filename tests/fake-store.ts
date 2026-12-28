/** Stands in for localStorage. */
export function fakeStore(raw?: string) {
  let value: string | null = raw ?? null;
  return { getItem: (_key: string) => value, setItem: (_key: string, v: string) => { value = v; } };
}
