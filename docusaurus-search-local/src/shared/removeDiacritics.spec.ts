import lunr from "lunr";
import {
  expandDiacritics,
  removeDiacritics,
  removeDiacriticsWithOffsets,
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

describe("removeDiacriticsWithOffsets", () => {
  test.each<[string, string, number[]]>([
    ["Recuperação", "Recuperacao", [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]],
    ["código", "codigo", [0, 1, 2, 3, 4, 5, 6]],
    // Decomposed marks are removed, and mapped to their letters.
    ["Co\u0301digo", "Codigo", [0, 1, 3, 4, 5, 6, 7]],
    ["ção", "cao", [0, 1, 2, 3]],
    ["c\u0327a\u0303o", "cao", [0, 2, 4, 5]],
    // Marks which are not diacritics are kept.
    ["हिन्दी", "हिन्दी", [0, 1, 2, 3, 4, 5, 6]],
    ["한국어", "한국어", [0, 1, 2, 3]],
  ])(
    "removeDiacriticsWithOffsets(%j) should return %j",
    (input, output, offsets) => {
      expect(removeDiacriticsWithOffsets(input)).toEqual({
        text: output,
        offsets,
      });
    }
  );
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
});
