const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'neubrut-validation-'));
try {
  fs.mkdirSync(path.join(fixture, 'scripts'));
  fs.cpSync(path.join(root, 'themes'), path.join(fixture, 'themes'), { recursive: true });
  for (const file of ['validate-themes.js', 'vscode-color-ids.json']) fs.copyFileSync(path.join(__dirname, file), path.join(fixture, 'scripts', file));
  fs.copyFileSync(path.join(root, 'package.json'), path.join(fixture, 'package.json'));
  const run = () => spawnSync(process.execPath, [path.join(fixture, 'scripts', 'validate-themes.js')], { encoding: 'utf8' });
  assert.equal(run().status, 0, 'original themes should pass');
  const file = path.join(fixture, 'themes', 'neubrut-concrete.json');
  const original = fs.readFileSync(file, 'utf8');
  const theme = JSON.parse(original);
  theme.colors['chat.inputBorder'] = '#123456';
  fs.writeFileSync(file, JSON.stringify(theme));
  let result = run();
  assert.equal(result.status, 1);
  assert.match(result.stderr, /unrecognized color ID chat\.inputBorder/);
  delete theme.colors['chat.inputBorder'];
  for (const color of ['#123456', '#123456ff', '#123f']) {
    theme.colors['diffEditor.insertedTextBackground'] = color;
    fs.writeFileSync(file, JSON.stringify(theme));
    result = run();
    assert.equal(result.status, 1);
    assert.match(result.stderr, /diffEditor\.insertedTextBackground must be transparent/);
  }
  theme.colors['diffEditor.insertedTextBackground'] = '#1234';
  fs.writeFileSync(file, JSON.stringify(theme));
  assert.equal(run().status, 0, 'four-digit transparent colors should pass');
  console.log('Validator regression checks passed.');
} finally {
  const resolved = fs.realpathSync(fixture);
  const tempRoot = fs.realpathSync(os.tmpdir());
  if (path.dirname(resolved) !== tempRoot || !path.basename(resolved).startsWith('neubrut-validation-')) throw new Error('Unexpected fixture path');
  fs.rmSync(resolved, { recursive: true, force: true });
}
