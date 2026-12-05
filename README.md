# FOCUS HUB

A responsive productivity command center featuring a Quick Launch app grid, Pomodoro focus timer, daily task manager, notifications, customizable profile avatar, and light/dark themes.

## Features

- **Quick Launch**: Searchable app shortcuts filtered by category (`All`, `Dev`, `Work`, `Media`), with custom Add/Edit/Pin/Delete support and launch counters.
- **Focus Timer**: Drift-free Pomodoro countdown (`Focus`, `Short Break`, `Long Break`) with circular progress ring, linked-task selector, Web Audio completion chime, desktop notifications, and today's session log.
- **Tasks Manager**: Priority tags (`High`, `Med`, `Low`), status/priority filters, progress bar, quick inline add, and one-click focus linking.
- **Customizable Profile & Theme**: Light/dark mode toggle, editable display name & header motto, and customizable avatar (photo upload, image URL, initials monogram, icon presets, and accent colors).
- **Zero Build Step & Offline Persistence**: Built with HTML, Tailwind CSS (CDN), and modular vanilla JS with `localStorage` persistence and JSON export/import backup.

## Run Locally

- **Direct**: Open `index.html` in any modern browser.
- **Local Server (Windows PowerShell)**:
  ```powershell
  powershell -ExecutionPolicy Bypass -File .\serve.ps1
  ```
  Then visit `http://localhost:8080/`.

## Deploy on GitHub Pages

1. Push this folder to a GitHub repository.
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch** (`main` / `/ (root)`).
4. Save to publish your live Focus Hub URL.

## Developer

Developed by **Angsuman Goswami**.
