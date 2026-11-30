import { escapeHtml } from "./escapeHtml";
import { ignoreDiacritics } from "./proxiedGeneratedConstants";
import { foldWithOffsets } from "../../shared/removeDiacritics";

/**
 * Find a token in a text.
 *
 * @returns The start and the end of the match in the original text.
 */
type Finder = (token: string) => [start: number, end: number] | undefined;

function lowerCaseFinder(content: string): Finder {
  const lowerCased = content.toLowerCase();
  return (token) => {
    const index = lowerCased.indexOf(token);
    return index >= 0 ? [index, index + token.length] : undefined;
  };
}

function withoutDiacriticsFinder(content: string): Finder {
  const folded = foldWithOffsets(content);
  return (token) => {
    const foldedToken = foldWithOffsets(token).text;
    const index = foldedToken ? folded.text.indexOf(foldedToken) : -1;
    return index >= 0
      ? [folded.starts[index], folded.ends[index + foldedToken.length - 1]]
      : undefined;
  };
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
  const find = ignoreDiacritics
    ? withoutDiacriticsFinder(content)
    : lowerCaseFinder(content);

  for (const token of tokens) {
    const match = find(token);
    if (!match) {
      continue;
    }
    const index = match[0];
    const end = Math.min(match[1], content.length);
    const hasBefore = index > 0;
    const hasAfter = end < content.length;
    // Recurse only into parts shorter than the content,
    // so that the recursion always ends.
    if (
      end < index ||
      (hasBefore && index >= content.length) ||
      (hasAfter && end <= 0)
    ) {
      continue;
    }
    if (hasBefore) {
      html.push(highlight(content.substring(0, index), tokens));
    }
    html.push(`<mark>${escapeHtml(content.substring(index, end))}</mark>`);
    if (hasAfter) {
      html.push(highlight(content.substring(end), tokens));
    }
    break;
  }

  if (html.length === 0) {
    return forceMatched
      ? `<mark>${escapeHtml(content)}</mark>`
      : escapeHtml(content);
  }

  return html.join("");
}
