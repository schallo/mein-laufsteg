type Child = Node | string | undefined | false;
type Props<T> = Partial<Omit<T, 'style'>> & { class?: string; aria?: Record<string, string> };

/** Short way to write HTML elements. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props<HTMLElementTagNameMap[K]> = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  const { class: className, aria, ...rest } = props;
  if (className) el.className = className;
  for (const [k, v] of Object.entries(aria ?? {})) el.setAttribute(`aria-${k}`, v);
  Object.assign(el, rest);
  el.append(...children.filter((c): c is Node | string => !!c));
  return el;
}

export const button = (text: string, onclick: () => void, className = ''): HTMLButtonElement =>
  h('button', { type: 'button', class: className, onclick }, text);
