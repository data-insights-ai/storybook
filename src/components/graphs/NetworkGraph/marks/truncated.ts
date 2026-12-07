/** Past this many characters a label ends in an ellipsis; the full text is the node's name and its title. */
export const LABEL_CHARS = 22;

export function truncated(text: string, chars = LABEL_CHARS) {
  const letters = [...text];
  return letters.length <= chars
    ? text
    : `${letters
        .slice(0, chars - 1)
        .join("")
        .trimEnd()}…`;
}
