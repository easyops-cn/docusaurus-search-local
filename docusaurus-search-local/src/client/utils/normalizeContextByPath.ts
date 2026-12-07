interface DetailedItem {
  label: string | Record<string, string>;
  path: string;
}

interface NormalizedItem {
  path: string;
  label: string;
}

export function getSearchContextByPath(
  pathname: string,
  baseUrl: string,
  contexts: readonly (string | DetailedItem)[]
): string {
  if (!pathname.startsWith(baseUrl)) {
    return "";
  }
  const route = pathname.slice(baseUrl.length);
  for (const context of contexts) {
    const path = typeof context === "string" ? context : context.path;
    if (route === path || route.startsWith(`${path}/`)) {
      return path;
    }
  }
  return "";
}

export function normalizeContextByPath(
  context: string | DetailedItem,
  currentLocale: string
): NormalizedItem {
  if (typeof context === "string") {
    return {
      label: context,
      path: context,
    };
  } else {
    const { label, path } = context;
    if (typeof label === "string") {
      return { label, path };
    }
    if (Object.prototype.hasOwnProperty.call(label, currentLocale)) {
      return {
        label: label[currentLocale],
        path,
      };
    }
    return {
      label: path,
      path,
    };
  }
}
