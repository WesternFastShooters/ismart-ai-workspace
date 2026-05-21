import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { supportedFormats } from './templates.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const outputRoot = path.join(__dirname, 'output')
const manifestPath = path.join(outputRoot, 'manifest.json')
const summaryPath = path.join(outputRoot, 'summary.json')
const minimumTotal = Number(process.env.CORPUS_MIN_TOTAL || 1000)

const manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8'))
const summary = JSON.parse(await fs.readFile(summaryPath, 'utf8'))

if (!Array.isArray(manifest)) {
  throw new Error('manifest.json must be an array')
}

if (manifest.length < minimumTotal) {
  throw new Error(`Expected at least ${minimumTotal} generated documents, got ${manifest.length}`)
}

for (const format of supportedFormats) {
  const formatItems = manifest.filter((item) => item.format === format)
  if (!formatItems.length) {
    throw new Error(`Missing required format coverage for ${format}`)
  }
}

for (const item of manifest.slice(0, 20)) {
  await fs.access(path.join(outputRoot, item.relativePath))
}

if (summary.totalDocuments !== manifest.length) {
  throw new Error(`summary total ${summary.totalDocuments} does not match manifest length ${manifest.length}`)
}

console.log(
  JSON.stringify(
    {
      ok: true,
      totalDocuments: manifest.length,
      formats: summary.formats,
      manifestPath,
    },
    null,
    2,
  ),
)
