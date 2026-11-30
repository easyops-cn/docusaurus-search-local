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

export interface FoldedText {
  /** The text in lower case and without diacritics. */
  text: string;
  /**
   * `starts[i]` and `ends[i]` are the start and the end, in the original
   * text, of the character which produced `text[i]`.
   */
  starts: number[];
  ends: number[];
}

/**
 * Lower-case a text and remove its diacritics, character by character,
 * and map each position of the result back to the original text.
 *
 * Both steps may change the length of a character: E.g. `İ` (U+0130) is
 * lower-cased to `i` + U+0307, a decomposed `o` + U+0301 is folded to `o`,
 * and a letter which is not composed back after NFD (E.g. U+0958) is kept
 * as two code units. So each code unit of the result is mapped to the whole
 * character of the original text which produced it, including the removed
 * diacritics which follow that character.
 *
 * @param text - Text to be processed.
 *
 * @returns The folded text, and its positions in the original text.
 */
export function foldWithOffsets(text: string): FoldedText {
  const chars = Array.from(text);
  const lowerChars = chars.map((char) => char.toLowerCase());

  // Lower-case the whole text, which handles the final sigma (`Σ` -> `ς`).
  // The lower case of a character changes with its neighbours only for the
  // final sigma, which keeps the length, so the whole lower-cased text can be
  // cut at the lengths of the characters lower-cased apart. If it can not,
  // the characters lower-cased apart are used.
  const lowerCased = text.toLowerCase();
  const lowerCasedLength = lowerChars.reduce(
    (length, char) => length + char.length,
    0
  );
  if (lowerCasedLength === lowerCased.length) {
    let cursor = 0;
    for (let i = 0; i < lowerChars.length; i++) {
      const length = lowerChars[i].length;
      lowerChars[i] = lowerCased.substring(cursor, cursor + length);
      cursor += length;
    }
  }

  let folded = "";
  const starts: number[] = [];
  const ends: number[] = [];
  let offset = 0;
  // How many code units the last kept character produced.
  let lastLength = 0;
  for (let i = 0; i < chars.length; i++) {
    const foldedChar = removeDiacritics(lowerChars[i]);
    const end = offset + chars[i].length;
    if (foldedChar.length > 0) {
      for (let j = 0; j < foldedChar.length; j++) {
        starts.push(offset);
        ends.push(end);
      }
      lastLength = foldedChar.length;
    } else {
      // A removed diacritic (E.g. a standalone U+0301) belongs to the
      // character before it, so that a match does not split them.
      for (let j = ends.length - lastLength; j < ends.length; j++) {
        ends[j] = end;
      }
    }
    folded += foldedChar;
    offset = end;
  }
  return { text: folded, starts, ends };
}

/**
 * A lunr pipeline function, which keeps each token
 * and adds a copy of it without diacritics, if they differ.
 *
 * Keeping the original token preserves the stemming of the original word,
 * since stemmers of some languages rely on accented suffixes.
 *
 * A token of diacritics only (E.g. a standalone U+0301) has no copy,
 * since an empty copy would be an empty term in the index.
 *
 * @param token - The token to be processed.
 *
 * @returns The token, or the token and its copy without diacritics.
 */
export function expandDiacritics(token: lunr.Token): lunr.Token | lunr.Token[] {
  const str = token.toString();
  const folded = removeDiacritics(str);
  if (folded === str || folded === "") {
    return token;
  }
  return [token, token.clone(() => folded)];
}
