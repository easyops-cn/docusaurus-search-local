import { escapeHtml } from "./escapeHtml";
import { ignoreDiacritics } from "./proxiedGeneratedConstants";
import { removeDiacriticsWithOffsets } from "../../shared/removeDiacritics";

/**
 * Lower-case a text, and remove its diacritics if `ignoreDiacritics` is on.
 *
 * `offsets[i]` is the position in the original text of `text[i]`.
 */
function normalizeForMatching(text: string): {
  text: string;
  offsets?: number[];
} {
  const lowerCased = text.toLowerCase();
  return ignoreDiacritics
    ? removeDiacriticsWithOffsets(lowerCased)
    : { text: lowerCased };
}

/**
 * Highlight specified tokens in text content.
 *
 * @param content - Text content.
 * @param tokens - Tokens to be highlighted (in lower-case and sorted by descending of length).
 * @param forceMatched - Whether to force matched.
 *
 * @returns A html string with marked tokens.
 */
export function highlight(
  content: string,
  tokens: string[],
  forceMatched?: boolean
): string {
  const html: string[] = [];
  const normalizedContent = normalizeForMatching(content);

  for (const token of tokens) {
    const normalizedToken = normalizeForMatching(token).text;
    const normalizedIndex = normalizedContent.text.indexOf(normalizedToken);
    if (normalizedToken && normalizedIndex >= 0) {
      const { offsets } = normalizedContent;
      const index = offsets ? offsets[normalizedIndex] : normalizedIndex;
      const end = offsets
        ? offsets[normalizedIndex + normalizedToken.length]
        : normalizedIndex + token.length;
      if (index > 0) {
        html.push(highlight(content.substr(0, index), tokens));
      }
      html.push(`<mark>${escapeHtml(content.substring(index, end))}</mark>`);
      if (end < content.length) {
        html.push(highlight(content.substr(end), tokens));
      }
      break;
    }
  }

  if (html.length === 0) {
    return forceMatched
      ? `<mark>${escapeHtml(content)}</mark>`
      : escapeHtml(content);
  }

  return html.join("");
}
