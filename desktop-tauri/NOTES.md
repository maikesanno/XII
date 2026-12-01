# Tauri-альтернатива (легче Electron)

Если десктоп нужен лёгкий (5–10 МБ вместо ~100+ МБ Electron):

1. `cargo install tauri-cli` / `npm i -D @tauri-apps/cli`
2. `npx tauri init` — frontend = `../index.html` (статика, без сборки).
3. В Rust-команде `install_file` пиши файлы в папки DAW (аналог Electron IPC выше).
4. `npx tauri build` → установщики Windows (.msi/.exe) и macOS (.dmg).

Плюс Tauri: меньше вес, Rust-безопасность. Минус: нужен Rust toolchain.
Рекомендация: для MVP — Electron (быстрее), для релиза — Tauri.
