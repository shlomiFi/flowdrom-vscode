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

### Prerequisites

- **Node.js** (v16 or later) — [download](https://nodejs.org/)
- **npm** (comes with Node.js)
- **Playwright** — used for pixel-perfect SVG rendering via headless Chromium

Install Playwright globally (one-time setup):

```bash
npm install -g playwright
npx playwright install chromium
```

> The first command installs the Playwright npm package (~3 MB).
> The second downloads the Chromium browser binary (~150 MB). Both are required.

### Install the extension

Clone this repo, build, and install — all in one go:

```bash
git clone https://github.com/intel-sandbox/flowdrom-vscode.git
cd flowdrom-vscode
npm install
npm run package
code --install-extension flowdrom-1.0.0.vsix --force
```

Then reload VS Code: `Ctrl+Shift+P` → **Developer: Reload Window**

### Updating

Pull the latest changes and rebuild:

```bash
cd flowdrom-vscode
git pull
npm install
npm run package
code --install-extension flowdrom-1.0.0.vsix --force
```

### Troubleshooting

| Problem | Solution |
| ------- | -------- |
| "Playwright is required but not found" | Run `npm install -g playwright` then `npx playwright install chromium` |
| Extension installs but nothing happens on save | Check the file is `.md` or `.mmd`. Check Output panel (`Ctrl+Shift+U` → select "Flowdrom") for errors |
| SVG looks different from the web app | Reload VS Code (`Ctrl+Shift+P` → "Developer: Reload Window") |

## Security

This extension works **entirely offline**. Your document content never leaves your machine.
Rendering happens in a local headless Chromium instance using in-memory HTML — no URLs are accessed, no data is transmitted, and no telemetry is collected.

## License

MIT
