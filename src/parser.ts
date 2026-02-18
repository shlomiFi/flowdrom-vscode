/**
 * Parser for flowdrom comment blocks in markdown files.
 * Finds <!-- flowdrom: ... --> blocks and extracts the JSON configuration.
 */

export interface FlowdromBlock {
  /** The full text of the comment block including <!-- flowdrom: and --> */
  fullMatch: string;
  /** The JSON5 string inside the comment */
  jsonContent: string;
  /** Start offset (character index) of the comment in the document */
  startOffset: number;
  /** End offset (character index) of the comment in the document */
  endOffset: number;
  /** Line number where the comment block starts (0-based) */
  startLine: number;
  /** Line number where the comment block ends (0-based) */
  endLine: number;
  /** The title extracted from the JSON (if available) */
  title?: string;
}

/**
 * Find all <!-- flowdrom: ... --> comment blocks in a document text.
 */
export function findFlowdromBlocks(text: string): FlowdromBlock[] {
  const blocks: FlowdromBlock[] = [];
  const lines = text.split('\n');

  let inBlock = false;
  let blockStartLine = -1;
  let blockStartOffset = -1;
  let braceDepth = 0;
  let jsonContent = '';
  let blockLines: string[] = [];

  let currentOffset = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lineLength = line.length + 1; // +1 for newline

    if (!inBlock) {
      // Look for the start of a flowdrom comment
      const startMatch = line.match(/<!--\s*flowdrom\s*:/i);
      if (startMatch) {
        inBlock = true;
        blockStartLine = i;
        blockStartOffset = currentOffset;
        blockLines = [line];

        // Extract the part after "flowdrom:"
        const afterMarker = line.substring(line.indexOf(':') + 1);
        jsonContent = afterMarker;

        // Count braces in this line
        braceDepth = countBraces(afterMarker);

        // Check if the comment closes on the same line
        if (line.includes('-->') && line.indexOf('-->') > (startMatch.index! + startMatch[0].length)) {
          // Remove --> from jsonContent
          const endIdx = jsonContent.lastIndexOf('-->');
          if (endIdx >= 0) {
            jsonContent = jsonContent.substring(0, endIdx);
          }
          finishBlock(i, currentOffset + lineLength);
        }
      }
    } else {
      blockLines.push(line);

      // Check for end of comment
      const endIdx = line.indexOf('-->');
      if (endIdx >= 0) {
        // Add content up to -->
        jsonContent += '\n' + line.substring(0, endIdx);
        finishBlock(i, currentOffset + lineLength);
      } else {
        jsonContent += '\n' + line;
        braceDepth += countBraces(line);
      }
    }

    currentOffset += lineLength;
  }

  function countBraces(str: string): number {
    let depth = 0;
    for (const ch of str) {
      if (ch === '{') { depth++; }
      else if (ch === '}') { depth--; }
    }
    return depth;
  }

  function finishBlock(endLine: number, endOffset: number) {
    const fullMatch = blockLines.join('\n');
    const trimmedJson = jsonContent.trim();

    // Try to extract title using regex (avoids needing json5 in Node)
    let title: string | undefined;
    const titleMatch = trimmedJson.match(/title\s*:\s*['"]([^'"]+)['"]/);
    if (titleMatch) {
      title = titleMatch[1];
    }

    blocks.push({
      fullMatch,
      jsonContent: trimmedJson,
      startOffset: blockStartOffset,
      endOffset: endOffset,
      startLine: blockStartLine,
      endLine: endLine,
      title,
    });

    // Reset state
    inBlock = false;
    blockStartLine = -1;
    blockStartOffset = -1;
    braceDepth = 0;
    jsonContent = '';
    blockLines = [];
  }

  return blocks;
}

/**
 * Generate a sanitized filename from a title string.
 */
export function titleToFilename(title: string | undefined, index: number): string {
  if (!title) {
    return `flowdrom-diagram-${index + 1}.svg`;
  }
  return title
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[:/\\*?"<>|]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    + '.svg';
}

/**
 * Check if there's already an image link right after the comment block.
 * Returns the line number of the existing image link, or -1 if not found.
 */
export function findExistingImageLink(
  lines: string[],
  commentEndLine: number,
  expectedFilename: string
): { lineIndex: number; fullLine: string } | null {
  // Look at lines right after the comment block end
  for (let i = commentEndLine + 1; i < Math.min(commentEndLine + 4, lines.length); i++) {
    const line = lines[i].trim();
    if (line === '') { continue; }

    // Check for markdown image link: ![...](...)
    if (line.startsWith('![')) {
      return { lineIndex: i, fullLine: lines[i] };
    }

    // If there's non-empty content that is NOT an image link, stop looking
    break;
  }
  return null;
}
