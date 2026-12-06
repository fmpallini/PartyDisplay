## Version Bump

The version lives in **2 files**. `tauri.conf.json` reads it from `app/package.json`; lock files update themselves.

1. `cd app && npm version X.Y.Z --no-git-tag-version` — updates `package.json` and `package-lock.json`.
2. Set `version = "X.Y.Z"` under `[workspace.package]` in `app/src-tauri/Cargo.toml`.
3. `cd app/src-tauri && cargo check` — updates `Cargo.lock`.
