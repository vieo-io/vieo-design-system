#!/usr/bin/env bash
# Publishes one package (ui, tokens, or fonts) at the release main is tagged with, from any directory.
# Usage: vieo-publish <ui|tokens|fonts> [extra pnpm publish flags, such as --otp 123456]
set -euo pipefail

short=${1:?Usage: vieo-publish <ui|tokens|fonts> [pnpm publish flags]}
shift
repo=$(cd "$(dirname "$(readlink -f "$0")")/.." && pwd)
cd "$repo"
manifest=packages/$short/package.json
[ -f "$manifest" ] || { echo "No package $short in $repo/packages" >&2; exit 1; }

git fetch -q origin main --tags
[ "$(git branch --show-current)" = main ] || { echo "$repo is not on main" >&2; exit 1; }
[ -z "$(git status --porcelain)" ] || { echo "$repo has uncommitted changes" >&2; exit 1; }
[ "$(git rev-parse HEAD)" = "$(git rev-parse origin/main)" ] || { echo "main differs from origin/main" >&2; exit 1; }

name=$(node -p "require('./$manifest').name")
version=$(node -p "require('./$manifest').version")
tag=$short-v$version
[ "$(git rev-parse -q --verify "$tag^{commit}" || true)" = "$(git rev-parse HEAD)" ] || {
	echo "main is not at $tag, so $name $version has not been released" >&2
	exit 1
}
if npm view "$name@$version" version >/dev/null 2>&1; then
	echo "$name $version is already on npm"
	exit 0
fi

pnpm install --frozen-lockfile
pnpm --filter "$name" publish --access public "$@"
npm view "$name@$version" version >/dev/null && echo "Published $name $version"
