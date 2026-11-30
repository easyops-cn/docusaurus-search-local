import { highlight } from "./highlight";
import { __setIgnoreDiacritics } from "./proxiedGeneratedConstants";

jest.mock("./proxiedGeneratedConstants");

describe("highlight", () => {
  test.each<[string, string[], boolean, string]>([
    [
      "I Have A Dream. And the dream comes true",
      ["dream", "have", "true", "i"],
      false,
      "<mark>I</mark> <mark>Have</mark> A <mark>Dream</mark>. And the <mark>dream</mark> comes <mark>true</mark>",
    ],
    [
      "<b>The</b> dream comes <em>true</em>",
      ["dream"],
      false,
      "&lt;b&gt;The&lt;/b&gt; <mark>dream</mark> comes &lt;em&gt;true&lt;/em&gt;",
    ],
    [
      "query jQuery",
      ["jquery", "query"],
      false,
      "<mark>query</mark> <mark>jQuery</mark>",
    ],
    ["dream", ["dreams"], true, "<mark>dream</mark>"],
    ["<b>dream</b>", ["dreams"], true, "<mark>&lt;b&gt;dream&lt;/b&gt;</mark>"],
  ])(
    "highlight('%s', %j) should return '%s'",
    (text, tokens, matched, result) => {
      expect(highlight(text, tokens, matched)).toEqual(result);
    }
  );
});

describe("highlight with ignoreDiacritics", () => {
  beforeEach(() => {
    __setIgnoreDiacritics(true);
  });

  afterEach(() => {
    __setIgnoreDiacritics(false);
  });

  test.each<[string, string[], boolean, string]>([
    [
      "Plano de Recuperação",
      ["recuperacao"],
      false,
      "Plano de <mark>Recuperação</mark>",
    ],
    ["O codigo-fonte", ["código"], false, "O <mark>codigo</mark>-fonte"],
    [
      "Política de instalação",
      ["instalacao", "politica"],
      false,
      "<mark>Política</mark> de <mark>instalação</mark>",
    ],
    ["Instalação", ["politica"], false, "Instalação"],
  ])(
    "highlight('%s', %j) should return '%s'",
    (text, tokens, matched, result) => {
      expect(highlight(text, tokens, matched)).toEqual(result);
    }
  );
});

describe("highlight without ignoreDiacritics", () => {
  test("should not match words with different diacritics", () => {
    expect(highlight("Plano de Recuperação", ["recuperacao"])).toEqual(
      "Plano de Recuperação"
    );
  });
});
