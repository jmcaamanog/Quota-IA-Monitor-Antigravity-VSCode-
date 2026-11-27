import * as assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import test from 'node:test';
import { resolveCustomAvatarPaths } from '../src/ui/avatarPaths';

test('resolveCustomAvatarPaths returns nulls for empty or missing directories', () => {
  const empty = resolveCustomAvatarPaths('');
  assert.equal(empty[100], null);
  assert.equal(empty[0], null);

  const missing = resolveCustomAvatarPaths(path.join(os.tmpdir(), 'non-existent-avatar-dir-xyz'));
  assert.equal(missing[80], null);
});

test('resolveCustomAvatarPaths resolves mixed image extensions and default fallback', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-avatars-'));
  try {
    fs.writeFileSync(path.join(tempDir, '100.png'), 'png');
    fs.writeFileSync(path.join(tempDir, '40.svg'), '<svg/>');
    fs.writeFileSync(path.join(tempDir, '0.webp'), 'webp');
    fs.writeFileSync(path.join(tempDir, 'default.jpg'), 'jpg');
    fs.writeFileSync(path.join(tempDir, '80.txt'), 'ignored');

    const resolved = resolveCustomAvatarPaths(tempDir);
    assert.equal(resolved[100], path.join(tempDir, '100.png'));
    assert.equal(resolved[40], path.join(tempDir, '40.svg'));
    assert.equal(resolved[0], path.join(tempDir, '0.webp'));
    // Levels without specific image fall back to default.jpg; 80.txt is ignored
    assert.equal(resolved[80], path.join(tempDir, 'default.jpg'));
    assert.equal(resolved[60], path.join(tempDir, 'default.jpg'));
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('resolveCustomAvatarPaths returns null for missing levels when no default exists', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-avatars-nodef-'));
  try {
    fs.writeFileSync(path.join(tempDir, '100.png'), 'png');
    const resolved = resolveCustomAvatarPaths(tempDir);
    assert.equal(resolved[100], path.join(tempDir, '100.png'));
    assert.equal(resolved[80], null);
    assert.equal(resolved[0], null);
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});
