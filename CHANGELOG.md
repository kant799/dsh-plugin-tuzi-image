# Changelog

## 0.5.0

- Added workspace image `@` mentions inside the studio prompt. Typing `@` opens
  a searchable workspace image list with keyboard and mouse selection.
- Selecting a workspace image appends it to the ordered reference list (or
  reuses an existing reference) and replaces the `@query` token with its
  `图N` / `Image N` label.
- Added the owner-only `/tuzi-image/files` workspace search route.

## 0.4.0

- Added a pin star to each model card. Pinned models sort ahead of other
  results and the pin list persists in browser `localStorage`.
- Added a dedicated **Current model** bar showing the complete display name
  and model ID; long upstream IDs wrap instead of being truncated.
- Moved the pin control to the card corner so model names use more of the card.

## 0.3.0

- Replaced the fixed model catalog with Tuzi upstream `/v1/models` discovery,
  search, refresh, image-model filtering, and a show-all switch.
- Added clipboard paste, drag-and-drop, file-picker, and workspace-path
  reference images with explicit ordered labels (图一 / 图二 / Image 1 / Image 2).
- Added automatic aspect ratio, clarity, and output-size options that omit the
  forced fields from Tuzi requests.
- Added reference upload, model-list caching, and owner-only studio routes.

## 0.2.0

- Added the visual image studio with model cards, dynamic controls, progress
  feedback, result previews, download/copy actions, history, and bilingual UI.

## 0.1.0

- Initial Tuzi API image generation tool for DeepSeek Harness.
