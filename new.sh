#!/bin/bash

# Exit on error
set -e

if [ "$#" -lt 2 ]; then
  echo "Usage: $0 <post-type> <title>"
  exit 1
fi

# Configuration
TARGET_DIR="./src/content/posts"
DATE=$(date -u +%s)
DATE=$((DATE + 120*60))
DATE=$(date -u -r "$DATE" +"%Y-%m-%dT%H:%M:%S.000Z")
SLUG=$(echo "$2" \
  | tr '[:upper:]' '[:lower:]' \
  | sed -E 's/[^a-z0-9]+/-/g; s/^-+|-+$//g')
if [ -z "$SLUG" ]; then
  echo "Title must contain at least one letter or number"
  exit 1
fi

# Refuse a slug that is already used by any post, whatever its number or
# extension: the number is stripped from URLs, so two would collide.
EXISTING=$(ls "$TARGET_DIR" | grep -E "^[0-9]{4}-$SLUG\.mdx?$" || true)
if [ -n "$EXISTING" ]; then
  echo "A post with this slug already exists: $TARGET_DIR/$EXISTING"
  exit 1
fi

# Files are numbered "NNNN-<slug>.md" in the order they were written.
# The number only orders the folder; URLs and feeds use the slug alone.
LAST=$(ls "$TARGET_DIR" | sed -nE 's/^([0-9]{4})-.*/\1/p' | sort -n | tail -1)
NEXT=$(printf "%04d" $((10#${LAST:-0} + 1)))
FILENAME="$NEXT-$SLUG.md"
FILEPATH="$TARGET_DIR/$FILENAME"

# Create markdown file with prefilled headers
cat <<EOF > "$FILEPATH"
---
title: "$2"
category: "$1"
createdDate: "$DATE"
modifiedDate: "$DATE"
tags: []
garden: "seedling"
summary: ""
---

EOF


echo "New post created: $FILEPATH"
