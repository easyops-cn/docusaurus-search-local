import { getSearchContextByPath } from "./normalizeContextByPath";

describe("getSearchContextByPath", () => {
  const contexts = ["docs", { label: "Community", path: "community" }];

  test.each([
    ["/site/community/resources", "community"],
    ["/site/community/next/resources", "community"],
    ["/site/community/next", "community"],
    ["/site/docs/intro", "docs"],
    ["/site/community-center", ""],
    ["/community/resources", ""],
  ])("finds the context for %s", (pathname, expected) => {
    expect(getSearchContextByPath(pathname, "/site/", contexts)).toBe(expected);
  });
});
