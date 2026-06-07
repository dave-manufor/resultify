# Changelog

All notable changes to this project are documented in this file.

## [Unreleased]

### Changed

- Extracted shared helpers into `src/helpers.ts`.
- `@davemanufor/resultify/async` now exports only `ResultAsync` (sync APIs remain on the main entry).
- Removed duplicate workspace integration harnesses; use `integration/` inside the package repo.

## [2.1.0] - 2026-06-07

### Added

- `isErr()` instance method as an alias for `isError()`.
- `deepEquals()` for structural equality of Ok/Err payloads.
- `Result.fromJSON()` to reconstruct Results from `toJSON()` output.
- `SettledResult<T, E>` type and a real `Result.allSettled()` implementation aligned with `Promise.allSettled`.
- `ResultAsync.all()` and `ResultAsync.combine()` for async batching.
- CI workflow with tests, build verification, bundle size budget, and integration smoke tests.
- `npm run check:bundle-size` script.

### Changed

- **Breaking:** `Result.allSettled()` now returns `{ status, value | reason }` objects instead of passing through the input array unchanged.
- Sync `map()` and `flatMap()` now catch thrown values and return `Err`, matching async combinator behavior.
- Async error normalization now preserves non-`Error` rejection/throw values (strings, discriminated unions, plain objects) consistently with `Result.try()`.

### Fixed

- Structured error types were previously coerced to `Error` in `fromPromise`, `fromAsync`, `mapAsync`, and `flatMapAsync`.

## [2.0.0] - 2026

### Added

- Full combinator surface: `flatMap`, `mapErr`, `match`, `orElse`, `unwrapOr`, `tap`, and more.
- `ResultAsync` async pipelines via `@davemanufor/resultify/async`.
- Optional Jest matchers via `@davemanufor/resultify/jest`.
- Subpath exports, source maps, and `sideEffects: false`.

### Changed

- **Breaking:** Removed `E extends Error` constraint — `E` can be any type.

## [1.0.0]

- Initial release with basic `Ok` / `Err`, `map`, and unwrap helpers.
