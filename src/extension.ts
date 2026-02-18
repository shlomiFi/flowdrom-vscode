import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import { findFlowdromBlocks, titleToFilename, findExistingImageLink, FlowdromBlock } from './parser';
import { renderFlowdromSvg, closeBrowser } from './renderer';

let extensionPath: string = '';

export function activate(context: vscode.ExtensionContext) {
  extensionPath = context.extensionPath;
  console.log('Flowdrom extension activated');

  // Register command: Render all diagrams in file
  const renderAllCmd = vscode.commands.registerCommand('flowdrom.renderAll', async () => {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
      vscode.window.showWarningMessage('No active editor. Open a markdown file first.');
      return;
    }
    await renderAllDiagrams(editor);
  });

  // Register command: Render diagram at cursor
  const renderCurrentCmd = vscode.commands.registerCommand('flowdrom.renderCurrent', async () => {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
      vscode.window.showWarningMessage('No active editor. Open a markdown file first.');
      return;
    }
    await renderDiagramAtCursor(editor);
  });

  // Auto-render on save if configured
  const onSaveListener = vscode.workspace.onDidSaveTextDocument(async (document) => {
    const config = vscode.workspace.getConfiguration('flowdrom');
    const autoRender = config.get<boolean>('autoRenderOnSave', false);
    if (!autoRender) { return; }

    const langId = document.languageId;
    if (langId !== 'markdown' && langId !== 'mermaid') { return; }

    const editor = vscode.window.visibleTextEditors.find(e => e.document === document);
    if (editor) {
      await renderAllDiagrams(editor, true);
    }
  });

  context.subscriptions.push(renderAllCmd, renderCurrentCmd, onSaveListener);
}

export async function deactivate() {
  await closeBrowser();
}

/**
 * Render all flowdrom diagram blocks in the current file.
 */
async function renderAllDiagrams(editor: vscode.TextEditor, silent = false): Promise<void> {
  const document = editor.document;
  const text = document.getText();
  const blocks = findFlowdromBlocks(text);

  if (blocks.length === 0) {
    if (!silent) {
      vscode.window.showInformationMessage('No flowdrom comment blocks found in this file.');
    }
    return;
  }

  let successCount = 0;
  let errorCount = 0;

  // Process blocks from bottom to top so line edits don't shift positions
  for (let i = blocks.length - 1; i >= 0; i--) {
    try {
      await processBlock(editor, blocks[i], i);
      successCount++;
    } catch (err: any) {
      errorCount++;
      const msg = err?.message || String(err);
      vscode.window.showErrorMessage(`Flowdrom error in block ${i + 1}: ${msg}`);
    }
  }

  if (!silent) {
    if (errorCount === 0) {
      vscode.window.showInformationMessage(`Flowdrom: Rendered ${successCount} diagram(s) successfully.`);
    } else {
      vscode.window.showWarningMessage(`Flowdrom: ${successCount} rendered, ${errorCount} error(s).`);
    }
  }
}

/**
 * Render the flowdrom block at the current cursor position.
 */
async function renderDiagramAtCursor(editor: vscode.TextEditor): Promise<void> {
  const document = editor.document;
  const text = document.getText();
  const blocks = findFlowdromBlocks(text);
  const cursorLine = editor.selection.active.line;

  // Find the block that contains or is closest to the cursor
  const block = blocks.find(b => cursorLine >= b.startLine && cursorLine <= b.endLine);

  if (!block) {
    // Check if cursor is within a few lines after a block (on the image link)
    const nearBlock = blocks.find(b => cursorLine >= b.startLine && cursorLine <= b.endLine + 3);
    if (nearBlock) {
      try {
        await processBlock(editor, nearBlock, blocks.indexOf(nearBlock));
        vscode.window.showInformationMessage('Flowdrom: Diagram rendered successfully.');
      } catch (err: any) {
        vscode.window.showErrorMessage(`Flowdrom error: ${err?.message || String(err)}`);
      }
      return;
    }
    vscode.window.showWarningMessage('No flowdrom comment block found at cursor position.');
    return;
  }

  try {
    await processBlock(editor, block, blocks.indexOf(block));
    vscode.window.showInformationMessage('Flowdrom: Diagram rendered successfully.');
  } catch (err: any) {
    vscode.window.showErrorMessage(`Flowdrom error: ${err?.message || String(err)}`);
  }
}

/**
 * Process a single flowdrom block:
 * 1. Parse the JSON
 * 2. Render SVG
 * 3. Save to assets directory
 * 4. Insert/update image link in document
 */
async function processBlock(editor: vscode.TextEditor, block: FlowdromBlock, index: number): Promise<void> {
  const document = editor.document;
  const config = vscode.workspace.getConfiguration('flowdrom');
  const assetsDir = config.get<string>('assetsDirectory', 'assets');
  const insertLink = config.get<boolean>('insertImageLink', true);

  // Parse and render using Playwright (headless Chromium)
  const svgContent = await renderFlowdromSvg(block.jsonContent, extensionPath);

  // Determine paths
  const docDir = path.dirname(document.uri.fsPath);
  const outputDir = path.resolve(docDir, assetsDir);
  const filename = titleToFilename(block.title, index);
  const outputPath = path.join(outputDir, filename);
  const relativePath = path.posix.join(
    assetsDir.replace(/\\/g, '/'),
    filename
  );

  // Create assets directory if needed
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  // Write SVG file
  fs.writeFileSync(outputPath, svgContent, 'utf-8');

  // Insert or update image link
  if (insertLink) {
    const lines = document.getText().split('\n');
    const imageAlt = block.title || `flowdrom diagram ${index + 1}`;
    const newImageLine = `![${imageAlt}](${relativePath})`;

    // Check for existing image link after this block
    const existing = findExistingImageLink(lines, block.endLine, filename);

    if (existing) {
      // Update existing image link
      const existingLine = document.lineAt(existing.lineIndex);
      const editRange = new vscode.Range(
        existingLine.range.start,
        existingLine.range.end
      );
      await editor.edit(editBuilder => {
        editBuilder.replace(editRange, newImageLine);
      });
    } else {
      // Insert new line after the comment block
      const insertPosition = new vscode.Position(block.endLine + 1, 0);

      // Check if we need to add a newline
      const textAfter = block.endLine + 1 < lines.length ? lines[block.endLine + 1] : undefined;
      const needsNewlineBefore = textAfter !== undefined && textAfter.trim() !== '';

      await editor.edit(editBuilder => {
        const insertText = (needsNewlineBefore ? '\n' : '') + newImageLine + '\n';
        editBuilder.insert(insertPosition, insertText);
      });
    }
  }
}
