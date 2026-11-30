import lunr from "lunr";
import {
  expandDiacritics,
  removeDiacritics,
  removeDiacriticsKeepingLength,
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

describe("removeDiacriticsKeepingLength", () => {
  test.each<[string, string]>([
    ["Recuperação", "Recuperacao"],
    ["código", "codigo"],
    // A decomposed mark would change the length, so it is kept.
    ["é", "é"],
    ["한국어", "한국어"],
  ])("removeDiacriticsKeepingLength(%j) should return %j", (input, output) => {
    const result = removeDiacriticsKeepingLength(input);
    expect(result).toBe(output);
    expect(result.length).toBe(input.length);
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
});
