#!/usr/bin/env node
/**
 * Bumps the beta release number, writes a notes stub, updates the README
 * Releases section, and syncs package.json version.
 *
 * Usage:
 *   node scripts/bump-release.mjs "Short title" "Optional summary paragraph"
 *
 * Version scheme: 0.<minor>.0-beta.<n>
 * Each run increments <n>. Pass --minor to bump minor and reset beta to 1.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const manifestPath = resolve(root, 'releases/manifest.json')
const readmePath = resolve(root, 'README.md')
const pkgPath = resolve(root, 'package.json')

const args = process.argv.slice(2)
const bumpMinor = args.includes('--minor')
const positional = args.filter((arg) => arg !== '--minor')
const title = positional[0] ?? 'Untitled release'
const summary = positional[1] ?? 'See the notes file for details.'

const gameUrl = 'https://ember-anvil.apps.grok.bot'
const today = new Date().toISOString().slice(0, 10)

const manifest = existsSync(manifestPath)
  ? JSON.parse(readFileSync(manifestPath, 'utf8'))
  : { latest: '0.1.0-beta.0', gameUrl, releases: [] }

const current = manifest.latest || '0.1.0-beta.0'
const match = /^(\d+)\.(\d+)\.(\d+)(?:-beta\.(\d+))?$/.exec(current)
if (!match) {
  console.error(`Cannot parse version: ${current}`)
  process.exit(1)
}

let major = Number(match[1])
let minor = Number(match[2])
let patch = Number(match[3])
let beta = match[4] == null ? 0 : Number(match[4])

if (bumpMinor) {
  minor += 1
  patch = 0
  beta = 1
} else {
  beta += 1
}

const version = `${major}.${minor}.${patch}-beta.${beta}`
const tag = `v${version}`
const notesRel = `releases/${tag}.md`
const notesPath = resolve(root, notesRel)

if (existsSync(notesPath)) {
  console.error(`Notes already exist: ${notesRel}`)
  process.exit(1)
}

const notesBody = `# ${tag} — ${title}

Play: ${gameUrl}

## What’s new

${summary}

## Notes

Personal beta build. Progress still lives in the browser on this device.
`

writeFileSync(notesPath, notesBody)

manifest.latest = version
manifest.gameUrl = gameUrl
manifest.releases = [
  { version, tag, date: today, title, notes: notesRel },
  ...(manifest.releases ?? []),
]
writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`)

const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'))
pkg.version = version
writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`)

const releaseLines = [
  '## Releases',
  '',
  `Latest: **${tag}** — [${title}](${notesRel}) · [Play the game](${gameUrl})`,
  '',
  'Newest first. Adding a release with `node scripts/bump-release.mjs "Title" "Summary"` bumps the beta number, writes the notes file, and refreshes this list.',
  '',
  '| Version | Date | Summary |',
  '| --- | --- | --- |',
  ...manifest.releases.map(
    (entry) =>
      `| [${entry.tag}](${entry.notes}) | ${entry.date} | ${entry.title} |`,
  ),
  '',
]

const readme = readFileSync(readmePath, 'utf8')
const releaseBlock = releaseLines.join('\n')
let nextReadme
if (/## Releases[\s\S]*?(?=\n## )/.test(readme)) {
  nextReadme = readme.replace(/## Releases[\s\S]*?(?=\n## )/, `${releaseBlock}\n`)
} else if (/## Updates/.test(readme)) {
  nextReadme = readme.replace(/## Updates/, `${releaseBlock}\n## Updates`)
} else {
  nextReadme = `${readme.trimEnd()}\n\n${releaseBlock}`
}
writeFileSync(readmePath, nextReadme)

console.log(`Release ${tag} ready.`)
console.log(`Notes: ${notesRel}`)
console.log(`Create the GitHub release after push:`)
console.log(`  gh release create ${tag} --title "${tag} — ${title}" --notes-file ${notesRel} --prerelease`)
