import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))
const client = fs.readFileSync(path.join(root, 'client.js'), 'utf8')

test('DSH bundle and client manifest are wired', () => {
  assert.equal(pkg.dsh.bundle.patch, './cordis.patch.yml')
  assert.equal(pkg.dsh.client.platform, 'web')
  assert.equal(pkg.exports['./client'], './client.js')
  assert.equal(pkg.exports['.'], './index.js')
  assert.equal(pkg.engines.dsh, '^0.3.0-rc.4')
  assert.ok(pkg.files.includes('client.js'))
  assert.ok(pkg.files.includes('index.js'))
  assert.ok(fs.existsSync(path.join(root, 'cordis.patch.yml')))
})

test('client module id matches the package name', () => {
  const id = client.match(/__ModuleLoader__\.load\(\{\s*id:\s*'([^']+)'/)?.[1]
  assert.equal(id, pkg.name)
})

test('all advertised locale files exist', () => {
  for (const file of ['locale/zh.json', 'locale/en.json']) {
    assert.ok(fs.existsSync(path.join(root, file)), file)
  }
  assert.ok(fs.existsSync(path.join(root, 'icon.svg')))
})
