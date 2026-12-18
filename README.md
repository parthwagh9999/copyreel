# CopyReel — Searchable Local Browser Clipboard Stack

> Never lose a copied link, quote, color, or snippet—searchable local clipboard stack with password-field protection and merge copy.

**Manifest V3 (`v1.0.0`)** · Local-First · Zero Login · Zero Tracking

![CopyReel Preview](docs/preview.png)

## What It Can Do (Screenshots)

| 1. Clipboard Vault | 2. Color & URL Badges |
| :---: | :---: |
| ![1. Clipboard Vault](docs/01-overview.png)<br>_Auto-captures copies locally across websites cleanly._ | ![2. Color & URL Badges](docs/02-action.png)<br>_Recognizes #HEX color swatches, URLs, code snippets, and emails._ |

| 3. Category & Pin Filters | 4. 1-Click Copy & Reset |
| :---: | :---: |
| ![3. Category & Pin Filters](docs/03-controls.png)<br>_Filter clipboard history instantly by Pins, URLs, Colors, or Code._ | ![4. 1-Click Copy & Reset](docs/04-result.png)<br>_Paste-ready clips with Unpin All and Clear History actions._ |

## Overview
Searchable local clipboard history with live color swatches, pinning, and merge copy. Built using `Toolbar Action Popup, Content Script Page Integration, Background Service Worker` with `chrome.storage.local` persistence and zero external dependencies.

## Features
- Automatic copy/cut capture across webpages and input/textarea fields + 1-click "Capture Clipboard" & manual "+ Add Clip"
- Strict password-field & Incognito privacy exclusion + Pause Recording toggle
- Smart type badges (including single-line & multi-line code detection and live HEX color swatches)
- Dedicated Pinned + Recent sections (pins never hide new clips!), full-clip preview modal, clickable source URLs, and relative timestamps
- Multi-clip batch Merge Copy, JSON Export/Import, and Unpin All / Clear Unpinned / Clear All / Reset Filter controls

## Reset & Data Controls
Dedicated recovery and reset actions are built into the UI so you can clear state cleanly at any point:

- `Reset`
- `Clear Unpinned`
- `Clear All`

## Permissions & Privacy
**Permissions declared in `manifest.json`:** `storage, clipboardWrite, clipboardRead, tabs, scripting`

- **`storage`**: Persists user preferences, rules, and local data inside `chrome.storage` without external servers.
- **`clipboardWrite`**: Copies formatted text, citations, markdown, or images cleanly to the system clipboard.
- **`clipboardRead`**: Used locally to support CopyReel functionality.
- **`tabs`**: Reads/manages open browser tabs, URLs, or titles only when performing user-initiated tab actions.
- **`scripting`**: Injects local styles or reader/helper scripts into pages when requested.

- **Host access (`<all_urls>`)**: Used solely for local DOM integration without sending page data off-device.

All data stays inside your browser profile. See [PRIVACY.md](PRIVACY.md).

## Install Locally (Developer Mode)
1. Clone or download this repository:
   ```bash
   git clone https://github.com/parthwagh9999/copyreel.git
   ```
2. Open Chrome and go to `chrome://extensions`.
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the cloned `copyreel` folder.

## Project Structure
```text
copyreel/
.gitignore
LICENSE.md
PRIVACY.md
README.md
background.js
manifest.json
content/
  copy_capture.js
docs/
  preview.png
  01-overview.png
  02-action.png
  03-controls.png
  04-result.png
icons/
  icon128.png
  icon16.png
  icon48.png
popup/
  popup.css
  popup.html
  popup.js
```

## License
Source-Available for **Personal, Non-Commercial Use Only**. See [LICENSE.md](LICENSE.md).
