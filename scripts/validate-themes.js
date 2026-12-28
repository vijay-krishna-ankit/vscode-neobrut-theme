const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const manifest = require('../package.json');
const themes = manifest.contributes.themes;
const errors = [];
// Curated VS Code 1.151.1 color IDs used by this project. See CONTRIBUTING.md.
const knownColors = new Set(require('./vscode-color-ids.json'));
const required = ['editor.background', 'editor.foreground', 'tab.activeBackground', 'tab.activeForeground', 'sideBar.background', 'chat.requestBorder', 'diffEditor.insertedTextBackground', 'diffEditor.removedTextBackground', 'editorError.foreground', 'editorWarning.foreground'];
const transparentColors = ['diffEditor.insertedTextBackground', 'diffEditor.removedTextBackground', 'diffEditor.insertedLineBackground', 'diffEditor.removedLineBackground', 'merge.currentHeaderBackground', 'merge.currentContentBackground', 'merge.incomingHeaderBackground', 'merge.incomingContentBackground', 'merge.commonHeaderBackground', 'merge.commonContentBackground'];
const validColor = /^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i;
function luminance(hex) {
  const channels = hex.slice(1).match(/../g).map(v => parseInt(v, 16) / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}
function contrast(a, b) {
  const values = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (values[0] + 0.05) / (values[1] + 0.05);
}
const seen = new Set();
for (const entry of themes) {
  try {
    if (seen.has(entry.path)) throw new Error(`duplicate theme path ${entry.path}`);
    seen.add(entry.path);
    const theme = JSON.parse(fs.readFileSync(path.join(root, entry.path), 'utf8'));
    const colors = theme.colors || {};
    if (theme.name !== entry.label) errors.push(`${entry.path}: name differs from manifest label`);
    if (theme.type !== (entry.uiTheme === 'vs' ? 'light' : 'dark')) errors.push(`${entry.path}: type differs from manifest`);
    for (const key of required) if (!colors[key]) errors.push(`${entry.path}: missing ${key}`);
    for (const [key, value] of Object.entries(colors)) {
      if (!knownColors.has(key)) errors.push(`${entry.path}: unrecognized color ID ${key}; check the VS Code reference`);
      if (typeof value !== 'string' || !validColor.test(value)) errors.push(`${entry.path}: invalid color ${key}: ${value}`);
    }
    for (const key of transparentColors) {
      const value = colors[key];
      if (typeof value === 'string' && validColor.test(value)) {
        const hex = value.slice(1);
        if ((hex.length !== 4 && hex.length !== 8) || parseInt(hex.length === 4 ? hex[3] : hex.slice(6), 16) === (hex.length === 4 ? 15 : 255)) errors.push(`${entry.path}: ${key} must be transparent`);
      }
    }
    for (const [index, rule] of (theme.tokenColors || []).entries()) {
      for (const key of ['foreground', 'background']) {
        const value = rule.settings?.[key];
        if (value !== undefined && (typeof value !== 'string' || !validColor.test(value))) errors.push(`${entry.path}: invalid token rule ${index} ${key}: ${value}`);
      }
    }
    for (const [selector, style] of Object.entries(theme.semanticTokenColors || {})) {
      const value = typeof style === 'string' ? style : style?.foreground;
      if (value !== undefined && (typeof value !== 'string' || !validColor.test(value))) errors.push(`${entry.path}: invalid semantic token ${selector}: ${value}`);
    }
    if (!theme.semanticHighlighting || !Object.keys(theme.semanticTokenColors || {}).length) errors.push(`${entry.path}: semantic highlighting is missing`);
    const comment = (theme.tokenColors || []).find(rule => Array.isArray(rule.scope) && rule.scope.includes('comment'));
    for (const [label, fg, bg] of [['editor', colors['editor.foreground'], colors['editor.background']], ['active tab', colors['tab.activeForeground'], colors['tab.activeBackground']], ['comment', comment?.settings?.foreground, colors['editor.background']]]) {
      if (!/^#[\da-f]{6}$/i.test(fg || '') || !/^#[\da-f]{6}$/i.test(bg || '')) errors.push(`${entry.path}: ${label} contrast requires opaque six-digit colors`);
      else if (contrast(fg, bg) < 4.5) errors.push(`${entry.path}: ${label} contrast ${contrast(fg, bg).toFixed(2)} is below 4.5`);
    }
  } catch (error) { errors.push(`${entry.path}: ${error.message}`); }
}
const actual = fs.readdirSync(path.join(root, 'themes')).filter(f => f.endsWith('.json'));
for (const file of actual) if (!seen.has(`./themes/${file}`)) errors.push(`Unregistered theme: ${file}`);
if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1; }
else console.log(`Validated ${themes.length} themes: color syntax, required surfaces, semantic highlighting, and sampled contrast.`);
