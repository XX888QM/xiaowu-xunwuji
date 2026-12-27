set -eu
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
cd "$SRCROOT"
tools="$SRCROOT/../tools"
if ! command -v node >/dev/null; then
  echo "error: 请先安装 Node.js 和 npm。" >&2
  exit 1
fi
if [ ! -d "$tools/node_modules/esbuild" ]; then
  cache="$DERIVED_FILE_DIR/GameTools"
  if [ ! -d "$cache/node_modules/esbuild" ] || ! cmp -s "$tools/package-lock.json" "$cache/package-lock.json"; then
    mkdir -p "$cache"
    cp "$tools/package.json" "$tools/package-lock.json" "$cache"
    (cd "$cache" && npm ci --ignore-scripts --prefer-offline --no-audit --no-fund)
  fi
  tools="$cache"
fi
node Pack.cjs "$tools" "$TARGET_BUILD_DIR/$UNLOCALIZED_RESOURCES_FOLDER_PATH/Game"
