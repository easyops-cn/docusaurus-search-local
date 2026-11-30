import { buildIndex as _buildIndex } from "./buildIndex";
import {
  ProcessedPluginOptions,
  SearchDocument,
} from "../../shared/interfaces";

describe("buildIndex", () => {
  const allDocuments: Partial<SearchDocument>[][] = [
    [
      {
        i: 1,
        t: "Hello World if any",
      },
      {
        i: 2,
        t: "你好世界",
      },
      {
        i: 3,
        t: "Hola Mundo",
      },
      {
        i: 4,
        t: "私は電車が好きです。",
      },
    ],
  ];
  let buildIndex: typeof _buildIndex;

  beforeEach(() => {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    buildIndex = require("./buildIndex").buildIndex;
  });

  afterEach(() => {
    jest.resetModules();
  });

  test('should work for ["en"]', () => {
    const wrappedIndexes = buildIndex(
      allDocuments as SearchDocument[][],
      {
        language: ["en"],
        removeDefaultStopWordFilter: [] as string[],
        removeDefaultStemmer: false,
      } as ProcessedPluginOptions
    );

    expect(wrappedIndexes[0].index.search("世界")).toEqual([]);
    expect(wrappedIndexes[0].index.search("if")).toEqual([]);
    expect(wrappedIndexes[0].index.search("hello")).toEqual([
      expect.objectContaining({
        ref: "1",
        matchData: {
          metadata: {
            hello: {
              t: {
                position: [[0, 5]],
              },
            },
          },
        },
      }),
    ]);
  });

  test('should work for ["zh"]', () => {
    const wrappedIndexes = buildIndex(
      allDocuments as SearchDocument[][],
      {
        language: ["zh"],
        removeDefaultStopWordFilter: [] as string[],
        removeDefaultStemmer: false,
      } as ProcessedPluginOptions
    );

    expect(wrappedIndexes[0].index.search("hello")).toEqual([]);
    expect(wrappedIndexes[0].index.search("if")).toEqual([]);
    expect(wrappedIndexes[0].index.search("世界")).toEqual([
      expect.objectContaining({
        ref: "2",
      }),
    ]);
  });

  test('should work for ["es"]', () => {
    const wrappedIndexes = buildIndex(
      allDocuments as SearchDocument[][],
      {
        language: ["es"],
        removeDefaultStopWordFilter: [] as string[],
        removeDefaultStemmer: false,
      } as ProcessedPluginOptions
    );

    expect(wrappedIndexes[0].index.search("世界")).toEqual([]);
    expect(wrappedIndexes[0].index.search("hola")).toEqual([
      expect.objectContaining({
        ref: "3",
      }),
    ]);
  });

  test('should work for ["ja"]', () => {
    const wrappedIndexes = buildIndex(
      allDocuments as SearchDocument[][],
      {
        language: ["ja"],
        removeDefaultStopWordFilter: [] as string[],
        removeDefaultStemmer: false,
      } as ProcessedPluginOptions
    );

    expect(wrappedIndexes[0].index.search("hello")).toEqual([
      expect.objectContaining({
        ref: "1",
      }),
    ]);
    expect(wrappedIndexes[0].index.search("世界")).toEqual([
      expect.objectContaining({
        ref: "2",
      }),
    ]);
    expect(wrappedIndexes[0].index.search("hola")).toEqual([
      expect.objectContaining({
        ref: "3",
      }),
    ]);
    expect(wrappedIndexes[0].index.search("好き")).toEqual([
      expect.objectContaining({
        ref: "4",
      }),
    ]);
  });

  test('should work for ["en", "zh]', () => {
    const wrappedIndexes = buildIndex(
      allDocuments as SearchDocument[][],
      {
        language: ["en", "zh"],
        removeDefaultStopWordFilter: ["en"],
        removeDefaultStemmer: false,
      } as ProcessedPluginOptions
    );

    expect(wrappedIndexes[0].index.search("hello")).toEqual([
      expect.objectContaining({
        ref: "1",
      }),
    ]);
    expect(wrappedIndexes[0].index.search("if")).toEqual([
      expect.objectContaining({
        ref: "1",
      }),
    ]);
    expect(wrappedIndexes[0].index.search("世界")).toEqual([
      expect.objectContaining({
        ref: "2",
      }),
    ]);
  });
  describe("ignoreDiacritics", () => {
    const documents: Partial<SearchDocument>[][] = [
      [
        {
          i: 1,
          t: "Plano de recuperação",
        },
        {
          i: 2,
          t: "O código e a instalação",
        },
        {
          i: 3,
          t: "Recuperacao sem acento",
        },
      ],
    ];

    test('should match words without diacritics for ["pt"]', () => {
      const wrappedIndexes = buildIndex(
        documents as SearchDocument[][],
        {
          language: ["pt"],
          removeDefaultStopWordFilter: [] as string[],
          removeDefaultStemmer: false,
          ignoreDiacritics: true,
        } as ProcessedPluginOptions
      );
      const { index } = wrappedIndexes[0];
      const refs = (query: string) =>
        index
          .search(query)
          .map((result) => result.ref)
          .sort();

      expect(refs("recuperacao")).toEqual(["1", "3"]);
      // Only the indexing pipeline is changed, so words written without
      // diacritics are matched by the extra queries of `smartQueries`.
      expect(refs("recuperação")).toEqual(["1"]);
      expect(refs("codigo")).toEqual(["2"]);
      expect(refs("código")).toEqual(["2"]);
      expect(refs("instalacao")).toEqual(["2"]);

      // The copy without diacritics keeps the position of the original word.
      const [result] = index.search("codigo");
      expect(Object.values(result.matchData.metadata)).toEqual([
        {
          t: {
            position: [[2, 6]],
          },
        },
      ]);
    });

    test('should not match words without diacritics by default for ["pt"]', () => {
      const wrappedIndexes = buildIndex(
        documents as SearchDocument[][],
        {
          language: ["pt"],
          removeDefaultStopWordFilter: [] as string[],
          removeDefaultStemmer: false,
        } as ProcessedPluginOptions
      );
      const { index } = wrappedIndexes[0];

      expect(index.search("recuperacao").map((result) => result.ref)).toEqual([
        "3",
      ]);
      expect(index.search("instalacao")).toEqual([]);
    });

    test('should match words without diacritics for ["en"]', () => {
      const wrappedIndexes = buildIndex(
        [[{ i: 1, t: "Café and naïve résumé" } as SearchDocument]],
        {
          language: ["en"],
          removeDefaultStopWordFilter: [] as string[],
          removeDefaultStemmer: false,
          ignoreDiacritics: true,
        } as ProcessedPluginOptions
      );
      const { index } = wrappedIndexes[0];

      expect(index.search("cafe").map((result) => result.ref)).toEqual(["1"]);
      expect(index.search("resume").map((result) => result.ref)).toEqual(["1"]);
    });
  });
});
