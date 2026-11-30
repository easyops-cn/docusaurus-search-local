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
    // Decomposed diacritics.
    ["Co\u0301digo", ["codigo"], false, "<mark>Co\u0301digo</mark>"],
    ["O codigo-fonte", ["co\u0301digo"], false, "O <mark>codigo</mark>-fonte"],
    // A match does not split a letter from its decomposed marks.
    ["Co\u0301digo", ["co"], false, "<mark>Co\u0301</mark>digo"],
    ["Co\u0301digo", ["digo"], false, "Co\u0301<mark>digo</mark>"],
    // Precomposed and decomposed diacritics in the same text.
    [
      "Recuperação do co\u0301digo",
      ["recuperacao", "codigo"],
      false,
      "<mark>Recuperação</mark> do <mark>co\u0301digo</mark>",
    ],
    [
      "Instalac\u0327a\u0303o e recuperação",
      ["recuperacao", "instalacao"],
      false,
      "<mark>Instalac\u0327a\u0303o</mark> e <mark>recuperação</mark>",
    ],
    // Marks which are not diacritics are kept.
    ["हिन्दी", ["हिन्दी"], false, "<mark>हिन्दी</mark>"],
    ["हिन्दी", ["हिन"], false, "<mark>हिन</mark>्दी"],
    // A token of marks only matches nothing.
    ["Co\u0301digo", ["\u0301"], false, "Co\u0301digo"],
    // Lower-casing `İ` gives `i` + U+0307.
    ["İş", ["s"], false, "İ<mark>ş</mark>"],
    ["İstanbul", ["stanbul"], false, "İ<mark>stanbul</mark>"],
    ["İstanbul", ["istanbul"], false, "<mark>İstanbul</mark>"],
    ["Bİr şey", ["sey"], false, "Bİr <mark>şey</mark>"],
    ["Bİr şey", ["bir"], false, "<mark>Bİr</mark> şey"],
    ["şİ", ["i"], false, "ş<mark>İ</mark>"],
    ["şİ", ["s"], false, "<mark>ş</mark>İ"],
    ["İİİ", ["i"], false, "<mark>İ</mark><mark>İ</mark><mark>İ</mark>"],
    // Tokens are lower-cased as the content, so `İ` gives `i` + U+0307.
    ["İş", ["i\u0307ş"], false, "<mark>İş</mark>"],
    ["İş", ["i\u0307"], false, "<mark>İ</mark>ş"],
    // Surrogate pairs before a match.
    ["😀 código", ["codigo"], false, "😀 <mark>código</mark>"],
    ["😀İş", ["s"], false, "😀İ<mark>ş</mark>"],
    // A letter which keeps two code units after NFD.
    ["a\u0958b", ["\u093c"], false, "a<mark>\u0958</mark>b"],
    // The final sigma.
    ["ΟΔΟΣ", ["οδος"], false, "<mark>ΟΔΟΣ</mark>"],
    // An empty token matches nothing.
    ["código", [""], false, "código"],
    ["código", ["", "dig"], false, "có<mark>dig</mark>o"],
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

  test("should use the tokens as given", () => {
    expect(highlight("Dream", ["Dream"])).toEqual("Dream");
  });

  test.each<[string, string[], string]>([
    // The match is found past the end of the content,
    // since lower-casing `İ` gives two code units.
    ["İş", ["ş"], "İş"],
    // An empty token matches nothing.
    ["dream", [""], "dream"],
    ["dream", ["", "re"], "d<mark>re</mark>am"],
  ])("highlight(%j, %j) should end and return %j", (text, tokens, result) => {
    expect(highlight(text, tokens)).toEqual(result);
  });
});

describe("highlight with difficult characters", () => {
  const alphabet = [
    "İ",
    "ı",
    "ß",
    "ẞ",
    "ǅ",
    "ﬁ",
    "é",
    "e\u0301",
    "\u0301",
    "😀",
    " ",
    "i",
    "s",
    "e",
  ];

  // A seeded pseudo-random generator (mulberry32), to be reproducible.
  function random(seed: number): () => number {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function pick(next: () => number, maxLength: number): string {
    const length = Math.floor(next() * (maxLength + 1));
    let text = "";
    for (let i = 0; i < length; i++) {
      text += alphabet[Math.floor(next() * alphabet.length)];
    }
    return text;
  }

  afterEach(() => {
    __setIgnoreDiacritics(false);
  });

  test.each([false, true])(
    "should end and keep the text, with ignoreDiacritics %s",
    (value) => {
      __setIgnoreDiacritics(value);
      const next = random(585);
      for (let i = 0; i < 1500; i++) {
        const text = pick(next, 8);
        const tokens = Array.from({ length: 1 + Math.floor(next() * 3) }, () =>
          pick(next, 3)
        );
        if (next() < 0.5) {
          tokens.forEach((token, j) => (tokens[j] = token.toLowerCase()));
        }
        const html = highlight(text, tokens);
        if (text) {
          expect(html).not.toContain("<mark></mark>");
        }
        expect(html.replace(/<\/?mark>/g, "")).toEqual(highlight(text, []));
      }
    }
  );
});
