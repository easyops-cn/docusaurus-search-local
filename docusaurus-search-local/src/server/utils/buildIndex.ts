/* eslint @typescript-eslint/no-var-requires: 0 */
import lunr from "lunr";
import {
  LunrWithMultiLanguage,
  ProcessedPluginOptions,
  SearchDocument,
  WrappedIndex,
} from "../../shared/interfaces";
import { LANGUAGES_NEED_WORDCUT } from "../../shared/constants";
import { expandDiacritics } from "../../shared/removeDiacritics";

let pluginInitialized = false;
let plugin: lunr.Builder.Plugin | undefined;

export function buildIndex(
  allDocuments: SearchDocument[][],
  {
    language,
    removeDefaultStopWordFilter,
    removeDefaultStemmer,
    ignoreDiacritics,
    zhUserDict,
    zhUserDictPath,
  }: ProcessedPluginOptions
): Omit<WrappedIndex, "type">[] {
  if (!pluginInitialized) {
    pluginInitialized = true;
    if (language.length > 1 || language.some((item) => item !== "en")) {
      require("lunr-languages/lunr.stemmer.support")(lunr);
    }
    if (language.includes("ja") || language.includes("jp")) {
      require("lunr-languages/tinyseg")(lunr);
    }
    if (LANGUAGES_NEED_WORDCUT.some((item) => language.includes(item))) {
      (lunr as any).wordcut = require("lunr-languages/wordcut");
    }
    for (const lang of language.filter(
      (item) => item !== "en" && item !== "zh"
    )) {
      require(`lunr-languages/lunr.${lang}`)(lunr);
    }
    if (language.includes("zh")) {
      const { tokenizer, loadUserDict } = require("./tokenizer");
      loadUserDict(zhUserDict, zhUserDictPath);
      require("../../shared/lunrLanguageZh").lunrLanguageZh(lunr, tokenizer);
    }
    if (language.length > 1) {
      require("lunr-languages/lunr.multi")(lunr);
    }

    if (ignoreDiacritics) {
      lunr.Pipeline.registerFunction(expandDiacritics, "expandDiacritics");
    }

    if (language.length > 1) {
      plugin = (lunr as LunrWithMultiLanguage).multiLanguage(...language);
    } else if (language[0] !== "en") {
      plugin = (lunr as LunrWithMultiLanguage)[language[0] as "zh"];
    }
  }

  // Some documents may be empty (unset array item), which is not mapped.
  return new Array<SearchDocument[] | null>(allDocuments.length)
    .fill(null)
    .map((_doc, index) => allDocuments[index] ?? [])
    .map((documents) => ({
      documents,
      index: lunr(function () {
        if (plugin) {
          this.use(plugin);
        }

        // Sometimes we need no English stop words,
        // since they are almost all programming code.
        for (const lang of language) {
          if (removeDefaultStopWordFilter.includes(lang)) {
            if (lang === "en") {
              this.pipeline.remove(lunr.stopWordFilter);
            } else {
              const stopWordFilter = (lunr as any)[lang]?.stopWordFilter;
              if (stopWordFilter) {
                this.pipeline.remove(stopWordFilter);
              }
            }
          }
        }

        if (removeDefaultStemmer) {
          this.pipeline.remove(lunr.stemmer);
        }

        // Index each word with diacritics both as written and without them,
        // so that it can be found by queries typed without diacritics.
        // It runs first, so the copy goes through the whole pipeline too.
        // Only the indexing pipeline is changed: the queries without
        // diacritics are added by the search worker (see `smartQueries`).
        if (ignoreDiacritics) {
          const [firstFn] = (
            this.pipeline as unknown as { _stack: lunr.PipelineFunction[] }
          )._stack;
          if (firstFn) {
            this.pipeline.before(firstFn, expandDiacritics);
          } else {
            this.pipeline.add(expandDiacritics);
          }
        }

        // Override tokenizer when language `zh` is enabled.
        if (language.includes("zh")) {
          this.tokenizer = (lunr as any).zh.tokenizer;
        }

        this.ref("i");
        this.field("t");
        this.metadataWhitelist = ["position"];

        documents.forEach((doc) => {
          this.add({
            ...doc,
            // The ref must be a string.
            i: doc.i.toString(),
          });
        });
      }),
    }));
}
