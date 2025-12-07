const vscode = require('vscode');
const path = require('path');

/**
 * @param {vscode.ExtensionContext} context
 */
function activate(context) {
    // Register POD preview command
    let disposable = vscode.commands.registerCommand('mojo.previewPod', () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            vscode.window.showErrorMessage('No active editor found');
            return;
        }

        PodPreviewPanel.createOrShow(context.extensionUri, editor.document);
    });

    context.subscriptions.push(disposable);

    // Register command to preview POD to the side
    let disposableSide = vscode.commands.registerCommand('mojo.previewPodSide', () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            vscode.window.showErrorMessage('No active editor found');
            return;
        }

        PodPreviewPanel.createOrShow(context.extensionUri, editor.document, vscode.ViewColumn.Beside);
    });

    context.subscriptions.push(disposableSide);

    // Update preview when document changes
    vscode.workspace.onDidChangeTextDocument(event => {
        if (PodPreviewPanel.currentPanel && event.document === PodPreviewPanel.currentPanel.document) {
            PodPreviewPanel.currentPanel.update(event.document);
        }
    });

    // Update preview when active editor changes
    vscode.window.onDidChangeActiveTextEditor(editor => {
        if (editor && PodPreviewPanel.currentPanel && isPodDocument(editor.document)) {
            PodPreviewPanel.currentPanel.update(editor.document);
        }
    });
}

function isPodDocument(document) {
    // Check if document is POD or contains POD
    const text = document.getText();
    return document.languageId === 'pod' || 
           document.fileName.endsWith('.pod') ||
           text.includes('=head1') || 
           text.includes('=head2') ||
           text.includes('=pod');
}

class PodPreviewPanel {
    static currentPanel = undefined;
    static viewType = 'podPreview';

    constructor(panel, extensionUri, document) {
        this._panel = panel;
        this._extensionUri = extensionUri;
        this._document = document;
        this._disposables = [];

        this._update(document);

        this._panel.onDidDispose(() => this.dispose(), null, this._disposables);

        this._panel.webview.onDidReceiveMessage(
            message => {
                switch (message.command) {
                    case 'alert':
                        vscode.window.showErrorMessage(message.text);
                        return;
                }
            },
            null,
            this._disposables
        );
    }

    static createOrShow(extensionUri, document, viewColumn) {
        const column = viewColumn || vscode.ViewColumn.Beside;

        if (PodPreviewPanel.currentPanel) {
            PodPreviewPanel.currentPanel._panel.reveal(column);
            PodPreviewPanel.currentPanel.update(document);
            return;
        }

        const panel = vscode.window.createWebviewPanel(
            PodPreviewPanel.viewType,
            'POD Preview',
            column,
            {
                enableScripts: true,
                localResourceRoots: [extensionUri],
                retainContextWhenHidden: true
            }
        );

        PodPreviewPanel.currentPanel = new PodPreviewPanel(panel, extensionUri, document);
    }

    update(document) {
        this._document = document;
        this._update(document);
    }

    _update(document) {
        const webview = this._panel.webview;
        this._panel.title = `Preview: ${path.basename(document.fileName)}`;
        this._panel.webview.html = this._getHtmlForWebview(webview, document);
    }

    dispose() {
        PodPreviewPanel.currentPanel = undefined;

        this._panel.dispose();

        while (this._disposables.length) {
            const disposable = this._disposables.pop();
            if (disposable) {
                disposable.dispose();
            }
        }
    }

    _getHtmlForWebview(webview, document) {
        const text = document.getText();
        const html = convertPodToHtml(text);

        return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource} 'unsafe-inline'; script-src ${webview.cspSource};">
    <title>POD Preview</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
            line-height: 1.6;
            padding: 20px;
            max-width: 900px;
            margin: 0 auto;
            color: var(--vscode-editor-foreground);
            background-color: var(--vscode-editor-background);
        }
        h1 {
            font-size: 2em;
            margin-top: 0.67em;
            margin-bottom: 0.67em;
            border-bottom: 2px solid var(--vscode-panel-border);
            padding-bottom: 0.3em;
            color: var(--vscode-editor-foreground);
        }
        h2 {
            font-size: 1.5em;
            margin-top: 1em;
            margin-bottom: 0.5em;
            border-bottom: 1px solid var(--vscode-panel-border);
            padding-bottom: 0.3em;
            color: var(--vscode-editor-foreground);
        }
        h3 {
            font-size: 1.3em;
            margin-top: 1em;
            margin-bottom: 0.5em;
            color: var(--vscode-editor-foreground);
        }
        h4 {
            font-size: 1.1em;
            margin-top: 0.8em;
            margin-bottom: 0.5em;
            color: var(--vscode-editor-foreground);
        }
        p {
            margin: 1em 0;
        }
        code {
            font-family: 'Courier New', Courier, monospace;
            background-color: var(--vscode-textCodeBlock-background);
            padding: 2px 4px;
            border-radius: 3px;
            font-size: 0.9em;
        }
        pre {
            background-color: var(--vscode-textCodeBlock-background);
            padding: 12px;
            border-radius: 4px;
            overflow-x: auto;
            border: 1px solid var(--vscode-panel-border);
        }
        pre code {
            background-color: transparent;
            padding: 0;
        }
        ul, ol {
            margin: 1em 0;
            padding-left: 2em;
        }
        li {
            margin: 0.5em 0;
        }
        dt {
            font-weight: bold;
            margin-top: 1em;
        }
        dd {
            margin-left: 2em;
            margin-bottom: 1em;
        }
        blockquote {
            margin: 1em 0;
            padding-left: 1em;
            border-left: 4px solid var(--vscode-panel-border);
            color: var(--vscode-descriptionForeground);
        }
        a {
            color: var(--vscode-textLink-foreground);
            text-decoration: none;
        }
        a:hover {
            color: var(--vscode-textLink-activeForeground);
            text-decoration: underline;
        }
        .pod-section {
            margin: 2em 0;
        }
        .indent-1 { margin-left: 2em; }
        .indent-2 { margin-left: 4em; }
        .indent-3 { margin-left: 6em; }
        .indent-4 { margin-left: 8em; }
    </style>
</head>
<body>
    ${html}
</body>
</html>`;
    }
}

/**
 * Convert POD to HTML
 * This is a simplified POD parser that handles the most common POD directives
 */
function convertPodToHtml(text) {
    const lines = text.split('\n');
    let html = '';
    let inPod = false;
    let inVerbatim = false;
    let inList = false;
    let listType = '';
    let listLevel = 0;
    let paragraph = '';

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const trimmed = line.trim();

        // Check for POD start/end
        if (trimmed === '=pod') {
            inPod = true;
            continue;
        }
        if (trimmed === '=cut') {
            inPod = false;
            if (paragraph) {
                html += `<p>${formatInlineMarkup(paragraph.trim())}</p>\n`;
                paragraph = '';
            }
            continue;
        }

        // Skip non-POD content unless we're already in POD or see a POD command
        if (!inPod && !trimmed.startsWith('=')) {
            continue;
        }

        // Handle POD commands
        if (trimmed.startsWith('=head1 ')) {
            if (paragraph) {
                html += `<p>${formatInlineMarkup(paragraph.trim())}</p>\n`;
                paragraph = '';
            }
            if (inList) {
                html += closeLists(listLevel, listType);
                inList = false;
                listLevel = 0;
            }
            inPod = true;
            html += `<h1>${escapeHtml(trimmed.substring(7))}</h1>\n`;
            continue;
        }
        if (trimmed.startsWith('=head2 ')) {
            if (paragraph) {
                html += `<p>${formatInlineMarkup(paragraph.trim())}</p>\n`;
                paragraph = '';
            }
            if (inList) {
                html += closeLists(listLevel, listType);
                inList = false;
                listLevel = 0;
            }
            inPod = true;
            html += `<h2>${escapeHtml(trimmed.substring(7))}</h2>\n`;
            continue;
        }
        if (trimmed.startsWith('=head3 ')) {
            if (paragraph) {
                html += `<p>${formatInlineMarkup(paragraph.trim())}</p>\n`;
                paragraph = '';
            }
            if (inList) {
                html += closeLists(listLevel, listType);
                inList = false;
                listLevel = 0;
            }
            inPod = true;
            html += `<h3>${escapeHtml(trimmed.substring(7))}</h3>\n`;
            continue;
        }
        if (trimmed.startsWith('=head4 ')) {
            if (paragraph) {
                html += `<p>${formatInlineMarkup(paragraph.trim())}</p>\n`;
                paragraph = '';
            }
            if (inList) {
                html += closeLists(listLevel, listType);
                inList = false;
                listLevel = 0;
            }
            inPod = true;
            html += `<h4>${escapeHtml(trimmed.substring(7))}</h4>\n`;
            continue;
        }
        if (trimmed.startsWith('=over')) {
            if (paragraph) {
                html += `<p>${formatInlineMarkup(paragraph.trim())}</p>\n`;
                paragraph = '';
            }
            inPod = true;
            listLevel++;
            continue;
        }
        if (trimmed.startsWith('=back')) {
            if (paragraph) {
                html += `<p>${formatInlineMarkup(paragraph.trim())}</p>\n`;
                paragraph = '';
            }
            if (inList && listLevel > 0) {
                html += closeLists(1, listType);
                listLevel--;
                if (listLevel === 0) {
                    inList = false;
                    listType = '';
                }
            }
            continue;
        }
        if (trimmed.startsWith('=item ')) {
            if (paragraph) {
                html += `<p>${formatInlineMarkup(paragraph.trim())}</p>\n`;
                paragraph = '';
            }
            inPod = true;
            const itemText = trimmed.substring(6);
            
            if (!inList) {
                // Detect list type
                if (/^\d+\.?$/.test(itemText)) {
                    listType = 'ol';
                } else if (itemText === '*' || itemText === '•') {
                    listType = 'ul';
                } else {
                    listType = 'dl';
                }
                html += `<${listType}>`;
                inList = true;
            }

            if (listType === 'dl') {
                html += `<dt>${formatInlineMarkup(itemText)}</dt>\n<dd>`;
            } else if (listType === 'ul') {
                html += `<li>`;
            } else {
                html += `<li>`;
            }
            continue;
        }
        if (trimmed.startsWith('=')) {
            // Other POD commands we'll skip
            if (paragraph) {
                html += `<p>${formatInlineMarkup(paragraph.trim())}</p>\n`;
                paragraph = '';
            }
            inPod = true;
            continue;
        }

        if (!inPod) {
            continue;
        }

        // Handle verbatim paragraphs (indented lines)
        if (line.length > 0 && (line[0] === ' ' || line[0] === '\t')) {
            if (paragraph) {
                html += `<p>${formatInlineMarkup(paragraph.trim())}</p>\n`;
                paragraph = '';
            }
            if (!inVerbatim) {
                html += '<pre><code>';
                inVerbatim = true;
            }
            html += escapeHtml(line) + '\n';
            continue;
        } else if (inVerbatim) {
            html += '</code></pre>\n';
            inVerbatim = false;
        }

        // Handle blank lines (paragraph separators)
        if (trimmed === '') {
            if (paragraph) {
                if (inList && listType === 'dl') {
                    html += `${formatInlineMarkup(paragraph.trim())}</dd>\n`;
                } else {
                    html += `<p>${formatInlineMarkup(paragraph.trim())}</p>\n`;
                }
                paragraph = '';
            }
            continue;
        }

        // Accumulate paragraph text
        paragraph += (paragraph ? ' ' : '') + line;
    }

    // Close any remaining open tags
    if (inVerbatim) {
        html += '</code></pre>\n';
    }
    if (paragraph) {
        html += `<p>${formatInlineMarkup(paragraph.trim())}</p>\n`;
    }
    if (inList) {
        html += closeLists(listLevel, listType);
    }

    return html || '<p><em>No POD documentation found</em></p>';
}

function closeLists(count, type) {
    let result = '';
    for (let i = 0; i < count; i++) {
        if (type === 'dl') {
            result = `</${type}>\n` + result;
        } else {
            result = `</li></${type}>\n` + result;
        }
    }
    return result;
}

function formatInlineMarkup(text) {
    // Handle POD inline formatting codes
    // B<text> - bold
    text = text.replace(/B<([^>]+)>/g, '<strong>$1</strong>');
    
    // I<text> - italic
    text = text.replace(/I<([^>]+)>/g, '<em>$1</em>');
    
    // C<text> - code
    text = text.replace(/C<([^>]+)>/g, '<code>$1</code>');
    
    // L<text> - links
    text = text.replace(/L<([^>|]+)\|([^>]+)>/g, '<a href="$2">$1</a>');
    text = text.replace(/L<([^>]+)>/g, '<a href="$1">$1</a>');
    
    // F<text> - filename
    text = text.replace(/F<([^>]+)>/g, '<code>$1</code>');
    
    // E<entity> - entities
    text = text.replace(/E<lt>/g, '&lt;');
    text = text.replace(/E<gt>/g, '&gt;');
    text = text.replace(/E<verbar>/g, '|');
    text = text.replace(/E<sol>/g, '/');
    
    return escapeHtml(text);
}

function escapeHtml(text) {
    // Don't double-escape if already processing inline markup
    if (text.includes('<strong>') || text.includes('<em>') || 
        text.includes('<code>') || text.includes('<a href=')) {
        return text;
    }
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function deactivate() {}

module.exports = {
    activate,
    deactivate
};
