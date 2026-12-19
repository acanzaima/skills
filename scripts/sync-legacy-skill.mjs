import { lstatSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { parseArgs } from 'node:util'

const current = 'vue3-engineering-best-practices'
const legacy = 'vue-composition-api-best-practices'
const root = join(import.meta.dirname, '..', 'skills')
const target = join(root, legacy)
const { values: { check } } = parseArgs({ options: { check: { type: 'boolean' } } })

// Keep the generated directory self-contained. Never follow links when reading or pruning it.
function filesIn(dir, prefix = '', files = new Map()) {
  if (!lstatSync(dir).isDirectory()) throw new Error('Expected a directory: ' + dir)
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const file = join(dir, entry.name)
    const relative = join(prefix, entry.name)
    if (entry.isDirectory()) filesIn(file, relative, files)
    else if (entry.isFile()) files.set(relative, readFileSync(file))
    else throw new Error('Expected a regular file or directory: ' + file)
  }
  return files
}

function legacyEntry(source) {
  const text = source.toString('utf8')
  const header = text.match(/^---\r?\n[\s\S]*?\r?\n---(?=\r?\n|$)/)?.[0]
  if (header?.match(/^name: (.+)$/m)?.[1] !== current ||
      !/^metadata:$/m.test(header) || /^  internal:/m.test(header)) {
    throw new Error('Unexpected canonical SKILL.md frontmatter. Check the name and metadata before syncing.')
  }
  const newline = header.includes('\r\n') ? '\r\n' : '\n'
  const updated = header.replace(/^name: .+$/m, 'name: ' + legacy)
    .replace(/^metadata:$/m, 'metadata:' + newline + '  internal: true')
  return Buffer.from(updated + text.slice(header.length))
}

function matches(file, actual, expected) {
  if (!actual) return false
  if (actual.equals(expected)) return true
  // Git can check out Markdown with different line endings on Windows.
  return file.endsWith('.md') &&
    actual.toString('utf8').replaceAll('\r\n', '\n') === expected.toString('utf8').replaceAll('\r\n', '\n')
}

const expected = filesIn(join(root, current))
if (!expected.has('SKILL.md')) throw new Error('Missing canonical SKILL.md')
expected.set('SKILL.md', legacyEntry(expected.get('SKILL.md')))
const actual = lstatSync(target, { throwIfNoEntry: false }) ? filesIn(target) : new Map()
const changed = [...expected.keys()].filter(file => !matches(file, actual.get(file), expected.get(file)))
const stale = [...actual.keys()].filter(file => !expected.has(file))

if (check) {
  if (changed.length || stale.length) {
    for (const file of changed) console.error('Missing or outdated: ' + join(legacy, file))
    for (const file of stale) console.error('Unexpected: ' + join(legacy, file))
    console.error('Run npm run sync:legacy and include the generated files in the same change.')
    process.exitCode = 1
  }
} else {
  for (const file of changed) {
    const output = join(target, file)
    mkdirSync(dirname(output), { recursive: true })
    writeFileSync(output, expected.get(file))
  }
  for (const file of stale) unlinkSync(join(target, file))
  console.log('Synced ' + legacy + ' (' + changed.length + ' written, ' + stale.length + ' removed).')
}
