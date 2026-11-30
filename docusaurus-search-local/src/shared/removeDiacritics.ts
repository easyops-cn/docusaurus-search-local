import lunr from "lunr";

// Combining Diacritical Marks, E.g. the acute accent of `é` after NFD.
// Marks of other blocks (E.g. Indic vowel signs) are kept on purpose,
// since they are part of the letters rather than accents.
const RegExpDiacriticalMarks = /[̀-ͯ]/g;

/**
 * Remove diacritics (accents) from a text.
 *
 * E.g. `"Recuperação"` -> `"Recuperacao"`, `"código"` -> `"codigo"`.
 *
 * Letters without a canonical decomposition (E.g. `ø`, `ß`) are kept as is.
 *
 * @param text - Text to be processed.
 *
 * @returns The text without diacritics.
 */
export function removeDiacritics(text: string): string {
  return text
    .normalize("NFD")
    .replace(RegExpDiacriticalMarks, "")
    .normalize("NFC");
}

/**
 * Remove diacritics from a text, character by character,
 * and map each position of the result back to the original text.
 *
 * Both precomposed (E.g. `é`) and decomposed (E.g. `e` + U+0301) diacritics
 * are removed. `offsets[i]` is the position in the original text of the
 * character which produced `text[i]`, and `offsets[text.length]` is the
 * length of the original text.
 *
 * @param text - Text to be processed.
 *
 * @returns The text without diacritics, and its offsets in the original text.
 */
export function removeDiacriticsWithOffsets(text: string): {
  text: string;
  offsets: number[];
} {
  let folded = "";
  const offsets: number[] = [];
  let offset = 0;
  for (const char of Array.from(text)) {
    const foldedChar = removeDiacritics(char);
    for (let i = 0; i < foldedChar.length; i++) {
      offsets.push(offset);
    }
    folded += foldedChar;
    offset += char.length;
  }
  offsets.push(offset);
  return { text: folded, offsets };
}

/**
 * A lunr pipeline function, which keeps each token
 * and adds a copy of it without diacritics, if they differ.
 *
 * Keeping the original token preserves the stemming of the original word,
 * since stemmers of some languages rely on accented suffixes.
 *
 * @param token - The token to be processed.
 *
 * @returns The token, or the token and its copy without diacritics.
 */
export function expandDiacritics(token: lunr.Token): lunr.Token | lunr.Token[] {
  const str = token.toString();
  const folded = removeDiacritics(str);
  if (folded === str) {
    return token;
  }
  return [token, token.clone(() => folded)];
}
