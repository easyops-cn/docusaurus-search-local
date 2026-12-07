import React from "react";
import { docsPluginIdForPreferredVersion } from "../../utils/proxiedGenerated";
import SearchBar from "./SearchBar";
import {
  DocsPreferredVersionContextProvider,
  useActivePlugin,
  useActiveVersion,
  useAllDocsData,
} from "@docusaurus/plugin-content-docs/client";

type SearchBarProps = Omit<React.ComponentProps<typeof SearchBar>, "versionPath">;

function VersionedSearchBar({
  pluginId,
  ...props
}: SearchBarProps & { pluginId: string }): React.ReactElement {
  const activeVersion = useActiveVersion(pluginId);
  const versionPath =
    activeVersion && !activeVersion.isLast ? activeVersion.path : undefined;
  return <SearchBar {...props} versionPath={versionPath} />;
}

export default function SearchBarWrapper(
  props: SearchBarProps
): React.ReactElement {
  const docsData = useAllDocsData();
  const activePlugin = useActivePlugin();
  const pluginId =
    activePlugin?.pluginId ?? docsPluginIdForPreferredVersion ?? "default";

  if (!Object.prototype.hasOwnProperty.call(docsData, pluginId)) {
    return <SearchBar {...props} />;
  }

  return (
    <DocsPreferredVersionContextProvider>
      <VersionedSearchBar {...props} pluginId={pluginId} />
    </DocsPreferredVersionContextProvider>
  );
}
