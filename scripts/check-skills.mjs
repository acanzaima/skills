import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const errors = []

function fail(message) {
  errors.push(message)
}

function readText(file) {
  return readFileSync(file, 'utf8')
}

function parseFrontmatter(text, file) {
  const normalized = text.replace(/\r\n/g, '\n')

  if (!normalized.startsWith('---\n')) {
    fail(`${file} is missing frontmatter`)
    return {}
  }

  const end = normalized.indexOf('\n---', 4)
  if (end === -1) {
    fail(`${file} has unterminated frontmatter`)
    return {}
  }

  const body = normalized.slice(4, end)
  const data = {}

  for (const line of body.split(/\r?\n/)) {
    const match = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/)
    if (match) {
      data[match[1]] = match[2].replace(/^["']|["']$/g, '')
    }
  }

  return data
}

function findMarkdownLinks(text) {
  const links = []
  const regex = /\[[^\]]+\]\(([^)]+)\)/g
  let match

  while ((match = regex.exec(text))) {
    const target = match[1]
    if (target && !target.includes('://') && !target.startsWith('mailto:')) {
      links.push(target)
    }
  }

  return links
}

function slugifyHeading(text) {
  return text
    .trim()
    .toLowerCase()
    .replace(/<[^>]*>/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[`*_~]/g, '')
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/\s+/g, '-')
}

const anchorCache = new Map()

function collectAnchors(file) {
  if (anchorCache.has(file)) return anchorCache.get(file)

  const anchors = new Set()
  let inFence = false

  for (const line of readText(file).replace(/\r\n/g, '\n').split('\n')) {
    if (/^\s*```/.test(line)) {
      inFence = !inFence
      continue
    }
    if (inFence) continue

    const match = line.match(/^#{1,6}\s+(.*)$/)
    if (match) anchors.add(slugifyHeading(match[1]))
  }

  if (inFence) fail(`${path.relative(root, file)} has an unclosed Markdown code fence`)
  anchorCache.set(file, anchors)
  return anchors
}

function checkLocalLinks(file) {
  collectAnchors(file)
  const text = readText(file)
  const baseDir = path.dirname(file)

  for (const target of findMarkdownLinks(text)) {
    const [pathPart, rawAnchor] = target.split('#')
    const resolved = path.resolve(baseDir, pathPart || path.basename(file))

    if (!existsSync(resolved)) {
      fail(`${path.relative(root, file)} links to missing file: ${target}`)
      continue
    }

    if (!rawAnchor || !resolved.endsWith('.md')) continue

    const anchor = decodeURIComponent(rawAnchor)
    if (!collectAnchors(resolved).has(anchor)) {
      fail(`${path.relative(root, file)} links to missing anchor: ${target}`)
    }
  }
}

function walkFiles(dir, predicate) {
  const files = []

  for (const entry of readdirSync(dir)) {
    const fullPath = path.join(dir, entry)
    const stat = statSync(fullPath)

    if (stat.isDirectory()) {
      files.push(...walkFiles(fullPath, predicate))
    } else if (predicate(fullPath)) {
      files.push(fullPath)
    }
  }

  return files
}

function checkGoldenCases(skillName) {
  const directory = path.join(root, 'evals', skillName)
  if (!existsSync(directory)) return

  const index = path.join(directory, 'README.md')
  if (!existsSync(index)) return fail(`Missing golden index: ${index}`)
  const contents = readText(index)
  const files = readdirSync(directory)
  const inputs = files.filter(file => file.includes('.input.'))
  const checklists = files.filter(file => file.endsWith('.expected.md'))
  for (const input of inputs) {
    const name = input.split('.input.')[0]
    if (!checklists.includes(name + '.expected.md')) fail(`Missing golden checklist for ${input}`)
  }
  for (const checklist of checklists) {
    const name = checklist.slice(0, -'.expected.md'.length)
    const matches = inputs.filter(file => file.startsWith(name + '.input.'))
    if (matches.length !== 1) fail(`Expected one input for ${checklist}, got ${matches.length}`)
    if (!contents.includes(`](${checklist})`)) fail(`Golden index missing ${checklist}`)
    const text = readText(path.join(directory, checklist))
    for (const heading of ['## Task Prompt', '## Expected Behavior Checklist']) {
      if (!text.includes(heading)) fail(`Missing ${heading} in ${checklist}`)
    }
  }
}

function checkReferenceIndex(skillPath) {
  const index = path.join(skillPath, 'SKILL.md')
  const baseDir = path.dirname(index)
  const linked = new Set(
    findMarkdownLinks(readText(index)).map(target => path.resolve(baseDir, target.split('#')[0]))
  )

  for (const dir of ['reference', 'examples']) {
    const full = path.join(skillPath, dir)
    if (!existsSync(full)) continue
    for (const file of walkFiles(full, f => f.endsWith('.md'))) {
      if (!linked.has(file)) {
        fail(`${path.relative(root, index)} is missing link to ${path.relative(root, file)}`)
      }
      if (readText(file).replace(/\r\n/g, '\n').startsWith('---\n')) {
        fail(`${path.relative(root, file)} should not have YAML frontmatter (only SKILL.md uses frontmatter)`)
      }
    }
  }
}

const skillsDir = path.join(root, 'skills')
if (!existsSync(skillsDir)) {
  fail('skills directory is missing')
} else {
  const skillNames = readdirSync(skillsDir).filter((name) => {
    const fullPath = path.join(skillsDir, name)
    return statSync(fullPath).isDirectory()
  })

  if (skillNames.length === 0) {
    fail('skills directory contains no skills')
  }

  for (const skillName of skillNames) {
    const skillPath = path.join(skillsDir, skillName)
    const skillFile = path.join(skillPath, 'SKILL.md')

    if (!existsSync(skillFile)) {
      fail(`${skillName} is missing SKILL.md`)
      continue
    }

    const text = readText(skillFile)
    const frontmatter = parseFrontmatter(text, path.relative(root, skillFile))

    for (const key of ['name', 'description', 'license']) {
      if (!frontmatter[key]) {
        fail(`${path.relative(root, skillFile)} is missing frontmatter key: ${key}`)
      }
    }

    if (frontmatter.name && frontmatter.name !== skillName) {
      fail(`${path.relative(root, skillFile)} name does not match directory: ${frontmatter.name}`)
    }

    checkGoldenCases(skillName)
    checkReferenceIndex(skillPath)

    for (const markdownFile of walkFiles(skillPath, (file) => file.endsWith('.md'))) {
      checkLocalLinks(markdownFile)
    }
  }
}

const marketplaceFile = path.join(root, '.claude-plugin', 'marketplace.json')
if (existsSync(marketplaceFile)) {
  const marketplace = JSON.parse(readText(marketplaceFile))
  const plugins = Array.isArray(marketplace.plugins) ? marketplace.plugins : []

  for (const plugin of plugins) {
    if (!plugin.name) {
      fail('marketplace plugin is missing name')
    }

    if (!plugin.source) {
      fail(`marketplace plugin ${plugin.name || '<unknown>'} is missing source`)
      continue
    }

    const sourceFromRoot = path.resolve(root, plugin.source)
    const sourceFromManifest = path.resolve(path.dirname(marketplaceFile), plugin.source)
    if (!existsSync(sourceFromRoot) && !existsSync(sourceFromManifest)) {
      fail(`marketplace plugin ${plugin.name || '<unknown>'} source is missing: ${plugin.source}`)
    }
  }
}

for (const readme of ['README.md', 'README.en.md']) {
  const file = path.join(root, readme)
  if (existsSync(file)) {
    checkLocalLinks(file)
  }
}

for (const dir of ['docs', 'evals']) {
  const full = path.join(root, dir)
  if (!existsSync(full)) continue
  for (const markdownFile of walkFiles(full, (file) => file.endsWith('.md'))) {
    checkLocalLinks(markdownFile)
  }
}

if (errors.length > 0) {
  console.error('Skill checks failed:')
  for (const error of errors) {
    console.error(`- ${error}`)
  }
  process.exit(1)
}

console.log('Skill checks passed.')
