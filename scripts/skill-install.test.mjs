import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const repo = resolve(import.meta.dirname, '..')
const cli = fileURLToPath(import.meta.resolve('skills/bin/cli.mjs'))
const current = 'vue3-engineering-best-practices'
const legacy = 'vue-composition-api-best-practices'

function add(t, ...args) {
  const cwd = mkdtempSync(join(tmpdir(), 'acan-skill-install-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  const result = spawnSync(process.execPath, [cli, 'add', repo, '--no-config', ...args], {
    cwd,
    encoding: 'utf8',
    env: {
      ...process.env, HOME: cwd, USERPROFILE: cwd, XDG_CONFIG_HOME: join(cwd, '.config'),
      CODEX_HOME: join(cwd, '.codex'), DISABLE_TELEMETRY: '1', INSTALL_INTERNAL_SKILLS: '0', CI: '1',
    },
  })
  if (result.error) throw result.error
  assert.equal(result.status, 0, result.stderr + result.stdout)
  return { cwd, stdout: result.stdout }
}

test('default discovery and the Claude Code bundle only expose the current Vue skill', t => {
  const { stdout } = add(t, '--list')
  assert.ok(stdout.includes(current), stdout)
  assert.ok(!stdout.includes(legacy), stdout)
  const { plugins } = JSON.parse(readFileSync(join(repo, '.claude-plugin/marketplace.json'), 'utf8'))
  const bundle = plugins.find(plugin => plugin.name === 'acan-skills-bundle')
  assert.ok(bundle.skills.includes('./skills/' + current))
  assert.ok(!bundle.skills.includes('./skills/' + legacy))
  assert.ok(!plugins.some(plugin => plugin.name === legacy))
  for (const readme of ['README.md', 'README.en.md']) {
    const text = readFileSync(join(repo, readme), 'utf8')
    assert.ok(text.includes('npx skills add acanzaima/skills --skill ' + legacy), readme)
    assert.ok(text.includes('npm run sync:legacy'), readme)
  }
})

for (const selector of [current, legacy, '*', null]) {
  const args = selector ? ['--skill', selector] : []
  test(['skills add', ...args, 'installs a complete standalone copy'].join(' '), t => {
    const name = selector === legacy ? legacy : current
    const { cwd, stdout } = add(t, ...args, '-a', 'codex', '--copy', '-y', '--json')
    const results = JSON.parse(stdout)
    assert.ok(results.some(entry => entry.name === name && entry.status === 'installed'), stdout)
    if (name === current) assert.ok(!results.some(entry => entry.name === legacy), stdout)

    const installed = join(cwd, '.agents/skills', name)
    const entry = readFileSync(join(installed, 'SKILL.md'), 'utf8')
    assert.equal(entry.match(/^name: (.+)$/m)?.[1], name)
    assert.equal(/^  internal: true$/m.test(entry), name === legacy)
    const lock = JSON.parse(readFileSync(join(cwd, 'skills-lock.json'), 'utf8'))
    assert.ok(lock.skills[name])
    assert.ok(!lock.skills[name === legacy ? current : legacy])
    const source = join(repo, 'skills', name)
    for (const file of readdirSync(source, { recursive: true, withFileTypes: true })) {
      if (!file.isFile()) continue
      const original = join(file.parentPath, file.name)
      const copy = join(installed, relative(source, original))
      assert.ok(readFileSync(original).equals(readFileSync(copy)), copy)
    }
  })
}
