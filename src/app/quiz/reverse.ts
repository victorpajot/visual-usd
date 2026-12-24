/** Les questions à l'envers (« laquelle est fausse ? ») : le mot qui retourne la question est mis en rouge. */
export const FALSE_WORD = /\b(fausse|false)\b/;

export function stressFalse(prompt: string): string {
  return prompt.replace(FALSE_WORD, '{{rouge:$1}}');
}
