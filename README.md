# Flowdrom - VS Code Extension

Generate SVG transaction timing diagrams from **flowdrom** JSON definitions embedded in markdown comments.

## Features

- **Parse `<!-- flowdrom: ... -->` comments** in markdown/mmd files
- **Generate SVG diagrams** using the [flowdrom](https://inventiview.github.io/flowdrom/) rendering engine
- **Save SVGs** to a configurable assets directory
- **Auto-insert image links** below comment blocks so diagrams display in rendered documents
- **Fully offline** — no network required, all rendering is self-contained
- **Context menu** and command palette integration

## Usage

1. Add a flowdrom JSON definition inside an HTML comment in your markdown file:

```markdown
<!-- flowdrom:
{
  title: 'Basic Request-Response',
  lanes: ['Client', 'Server'],
  messages: [
    { path: 'Client->Server', label: 'Request', color: 'blue', style: 'solid', fromTime: 0, toTime: 1 },
    { path: 'Server->Client', label: 'Response', color: 'green', style: 'solid', fromTime: 1, toTime: 2 },
  ]
}
-->
```

2. Run the command **"Flowdrom: Render All Diagrams in File"** from the command palette (`Ctrl+Shift+P`) or right-click in the editor.

3. The extension will:
   - Generate an SVG file in the `assets/` subdirectory (configurable)
   - Insert an image link `![title](assets/title.svg)` right below the comment block

## Commands

| Command | Description |
| ------- | ----------- |
| `Flowdrom: Render All Diagrams in File` | Renders all flowdrom blocks in the active file |
| `Flowdrom: Render Diagram at Cursor` | Renders only the flowdrom block at the current cursor position |

## Configuration

| Setting | Default | Description |
| ------- | ------- | ----------- |
| `flowdrom.assetsDirectory` | `"assets"` | Relative path for generated SVG files |
| `flowdrom.autoRenderOnSave` | `false` | Auto-render all diagrams on file save |
| `flowdrom.insertImageLink` | `true` | Auto-insert/update `![](...)` image links below comment blocks |

## Flowdrom JSON Schema

For the full flowdrom JSON schema and user guide, see:
- [Flowdrom User Guide](https://inventiview.github.io/flowdrom/docs/user-guide.html)
- [Flowdrom Online Editor](https://inventiview.github.io/flowdrom/)

### Quick Reference

```js
{
  title: 'Diagram Title',
  lanes: ['Lane1', 'Lane2', 'Lane3'],
  laneGroups: [
    { label: 'Group Name', lanes: ['Lane1', 'Lane2'] }
  ],
  messages: [
    { path: 'Lane1->Lane2', label: 'Message', color: 'blue', style: 'solid', fromTime: 0, toTime: 1 }
  ],
  states: [
    { lane: 'Lane1', label: 'State', color: 'yellow', fromTime: 0, toTime: 0.5 }
  ],
  infoBoxes: [
    { lane: 'Lane2', time: 2, text: '<70,-50>Info text|Line 2' }
  ],
  legend: [
    { label: 'Request', color: 'blue', style: 'solid' }
  ]
}
```

## Installation

### Quick Install (Windows PowerShell)

Copy and paste into PowerShell — no build tools or Git needed:

```powershell
# Prerequisites (skip if already installed, close and reopen terminal after winget install)
winget install OpenJS.NodeJS.LTS

# Install Playwright and its Chromium browser (one-time, ~150 MB)
npm install -g playwright
npx playwright install chromium

# Download and install the extension
curl -L -o flowdrom-1.0.0.vsix https://github.com/shlomiFi/flowdrom-vscode/raw/main/flowdrom-1.0.0.vsix
code --install-extension flowdrom-1.0.0.vsix --force
```

Then reload VS Code: `Ctrl+Shift+P` → **Developer: Reload Window**

### Updating

```powershell
curl -L -o flowdrom-1.0.0.vsix https://github.com/shlomiFi/flowdrom-vscode/raw/main/flowdrom-1.0.0.vsix
code --install-extension flowdrom-1.0.0.vsix --force
```

### Build from source (optional)

Only needed if you want to modify the extension:

```powershell
git clone https://github.com/shlomiFi/flowdrom-vscode.git
cd flowdrom-vscode
npm install
npm run package
code --install-extension flowdrom-1.0.0.vsix --force
```

### Troubleshooting

| Problem | Solution |
| ------- | -------- |
| `winget` not recognized | Update Windows or install [App Installer](https://apps.microsoft.com/detail/9NBLGGH4NNS1) from the Microsoft Store |
| `npm` not recognized after install | Close and reopen your terminal |
| "Playwright is required but not found" | Run `npm install -g playwright` then `npx playwright install chromium` |
| Extension installs but nothing happens on save | Check the file is `.md` or `.mmd`. Check Output panel (`Ctrl+Shift+U` → select "Flowdrom") for errors |
| SVG looks different from the web app | Reload VS Code (`Ctrl+Shift+P` → "Developer: Reload Window") |

### Updating the flowdrom rendering engine

The extension bundles the [flowdrom web renderer](https://inventiview.github.io/flowdrom/) (`web/main.js` and `web/json5.min.js`). When the web app is updated, you can pull the latest renderer into the extension:

```powershell
git clone https://github.com/shlomiFi/flowdrom-vscode.git   # skip if already cloned
cd flowdrom-vscode
npm install
npm run update-flowdrom
npm run package
code --install-extension flowdrom-1.0.0.vsix --force
```

This downloads the latest `main.js` and `json5.min.js` from the [flowdrom GitHub repo](https://github.com/inventiview/flowdrom), backs up the previous versions, and rebuilds the extension.

## Security

This extension works **entirely offline**. Your document content never leaves your machine.
Rendering happens in a local headless Chromium instance using in-memory HTML — no URLs are accessed, no data is transmitted, and no telemetry is collected.

## License

MIT
