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

### From .vsix file

```bash
code --install-extension flowdrom-1.0.0.vsix
```

### Build from source

```bash
npm install
npm run compile
npm run package
```

## License

MIT
