# Momentum Desktop – Windows 64-bit

This folder packages the **unmodified Momentum website** from this repository
into a Windows desktop application with Electron. Its only generated web copy
lives at `desktop/web/` (ignored by Git). The installed/portable executable
never needs access to GitHub Pages to open the planner.

## Build in GitHub Actions

Open **Actions → Build Momentum Windows EXE → Run workflow**. After a successful
run, download the `Momentum-Windows-x64` artifact. It contains:

- `Momentum-7.3.0-x64-Portable.exe` – run without installation.
- `Momentum-7.3.0-x64-Setup.exe` – install the desktop application.

The builder downloads Electron and the OFL-licensed Vazirmatn font *during the
build*. All bundled program assets, including the font, are local at runtime.
GitHub sync still requires an internet connection and a valid token.

## Local development (Node 22 / Windows)

```powershell
cd desktop
npm install
npm test
npm run bundle:web
npm run verify
npm start
npm run dist:win
```

## Data and security

- Windows data is stored in the user's separate Electron profile under `%APPDATA%/Momentum-Desktop`.
- Browser (Chrome/Edge/Safari) localStorage does **not** automatically move into the desktop app. Export a JSON backup from the browser and import it in the desktop app, or configure encrypted GitHub synchronization while online.
- Keep separate backups before any synchronization or import.
- The Electron renderer has Node integration disabled, context isolation, sandboxing and web security enabled. The custom `momentum://app` URL is a **local** secure origin needed for IndexedDB/WebCrypto.
- This project does not embed a token or passphrase, does not alter `momentum-data`, and does not change the GitHub Pages app's files.
- Both EXEs are currently **unsigned**. Windows SmartScreen may show a publisher warning until code signing is configured.
- GitHub Actions artifacts expire after 30 days; the installed program does not expire. This is not a self-updater.
