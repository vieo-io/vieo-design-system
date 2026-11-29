#!/usr/bin/env bash
# Publishes one package (ui, tokens, or fonts) at its newest release tag on origin, from any directory.
# Usage: vieo-publish <ui|tokens|fonts> [extra pnpm publish flags, such as --otp 123456]
set -euo pipefail

short=${1:?Usage: vieo-publish <ui|tokens|fonts> [pnpm publish flags]}
shift
repo=$(cd "$(dirname "$(readlink -f "$0")")/.." && pwd)
cd "$repo"
[ -f "packages/$short/package.json" ] || { echo "No package $short in $repo/packages" >&2; exit 1; }

git fetch -q origin --tags
tag=$(git tag -l "$short-v*" --sort=-v:refname | head -1)
[ -n "$tag" ] || { echo "No $short-v* release tag" >&2; exit 1; }
[ -n "$(git ls-remote --tags origin "refs/tags/$tag")" ] || { echo "$tag is not on origin yet" >&2; exit 1; }

name=$(git show "$tag:packages/$short/package.json" | node -p "JSON.parse(require('fs').readFileSync(0)).name")
version=${tag#"$short-v"}
if npm view "$name@$version" version >/dev/null 2>&1; then
	echo "$name $version is already on npm"
	exit 0
fi

worktree=$(mktemp -d)
trap 'git -C "$repo" worktree remove --force "$worktree"' EXIT
git worktree add -q --detach "$worktree" "$tag"
cd "$worktree"
pnpm install --frozen-lockfile
pnpm --filter "$name" publish --access public --no-git-checks "$@"
npm view "$name@$version" version >/dev/null && echo "Published $name $version"
