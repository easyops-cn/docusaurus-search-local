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
 * so that the result has the same length as the original text.
 *
 * Characters which would change their length are kept as is.
 * This is useful when positions need to be mapped back to the original text.
 *
 * @param text - Text to be processed.
 *
 * @returns The text without diacritics, in the same length.
 */
export function removeDiacriticsKeepingLength(text: string): string {
  return Array.from(text)
    .map((char) => {
      const folded = removeDiacritics(char);
      return folded.length === char.length ? folded : char;
    })
    .join("");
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
