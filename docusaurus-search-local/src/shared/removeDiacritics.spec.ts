import lunr from "lunr";
import {
  expandDiacritics,
  foldWithOffsets,
  removeDiacritics,
} from "./removeDiacritics";

describe("removeDiacritics", () => {
  test.each<[string, string]>([
    ["recuperação", "recuperacao"],
    ["Código", "Codigo"],
    ["só é à", "so e a"],
    ["política", "politica"],
    // Decomposed input.
    ["é", "e"],
    // Letters without a canonical decomposition are kept.
    ["øß", "øß"],
    // Marks which are not diacritics are kept.
    ["हिन्दी", "हिन्दी"],
    ["한국어", "한국어"],
    ["hello", "hello"],
  ])("removeDiacritics(%j) should return %j", (input, output) => {
    expect(removeDiacritics(input)).toBe(output);
  });
});

describe("foldWithOffsets", () => {
  test.each<[string, string, number[], number[]]>([
    [
      "Recuperação",
      "recuperacao",
      [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    ],
    ["Código", "codigo", [0, 1, 2, 3, 4, 5], [1, 2, 3, 4, 5, 6]],
    // Decomposed marks are removed, and belong to the letters before them.
    ["Co\u0301digo", "codigo", [0, 1, 3, 4, 5, 6], [1, 3, 4, 5, 6, 7]],
    ["c\u0327a\u0303o", "cao", [0, 2, 4], [2, 4, 5]],
    ["e\u0301\u0301", "e", [0], [3]],
    ["\u0301e", "e", [1], [2]],
    // Lower-casing `İ` gives `i` + U+0307, which is mapped to `İ`.
    ["İş", "is", [0, 1], [1, 2]],
    ["aİb", "aib", [0, 1, 2], [1, 2, 3]],
    // A surrogate pair is mapped as a whole.
    ["😀é", "😀e", [0, 0, 2], [2, 2, 3]],
    // The final sigma is lower-cased in its context.
    ["ΟΔΟΣ", "οδος", [0, 1, 2, 3], [1, 2, 3, 4]],
    // Letters which are not composed back after NFD keep two code units.
    ["\u0958", "\u0915\u093c", [0, 0], [1, 1]],
    // Marks which are not diacritics are kept.
    ["हिन्दी", "हिन्दी", [0, 1, 2, 3, 4, 5], [1, 2, 3, 4, 5, 6]],
    ["한국어", "한국어", [0, 1, 2], [1, 2, 3]],
    ["\u0301", "", [], []],
  ])("foldWithOffsets(%j) should return %j", (input, text, starts, ends) => {
    expect(foldWithOffsets(input)).toEqual({ text, starts, ends });
  });
});

describe("expandDiacritics", () => {
  test("should keep the token and add a copy without diacritics", () => {
    const metadata = { position: [0, 11] };
    const token = new lunr.Token("recuperação", metadata);
    const result = expandDiacritics(token) as lunr.Token[];
    expect(result.map((item) => item.toString())).toEqual([
      "recuperação",
      "recuperacao",
    ]);
    expect(result[0]).toBe(token);
    expect(result[1].metadata).toEqual(metadata);
  });

  test("should keep the token only when it has no diacritics", () => {
    const token = new lunr.Token("codigo", {});
    expect(expandDiacritics(token)).toBe(token);
  });

  test("should not add an empty copy of a token of diacritics only", () => {
    const token = new lunr.Token("\u0301", {});
    expect(expandDiacritics(token)).toBe(token);
  });
});
