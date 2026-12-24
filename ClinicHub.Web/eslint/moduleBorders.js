import fs from 'node:fs'
import path from 'node:path'
import tseslint from 'typescript-eslint'
import crossings from './moduleCrossings.js'

/**
 * Module borders: a module (a folder of src/features) uses another module only through features/<module>/contract.
 * Everything outside src/features is open to all. The uses that existed before the rule are listed in
 * moduleCrossings.js, from file to file; the list may only shrink (docs/design/architecture.md, § 3.7).
 */

const WEB_ROOT = path.resolve(import.meta.dirname, '..')
const FEATURES = path.join(WEB_ROOT, 'src', 'features')
const ARROW = ' -> '
const EXTENSIONS = ['ts', 'tsx', 'mts', 'cts', 'js', 'jsx', 'mjs', 'cjs']
const CODE_FILE = /\.[cm]?[jt]sx?$/
const TEST_FILE = /\.test\.[cm]?[jt]sx?$/

const allowed = readCrossings()

/** The list by `from` file. A bad entry stops the lint: no linted file could report it (a deleted file is never linted). */
function readCrossings() {
  const byFile = new Map()
  const problems = []
  crossings.forEach((entry, i) => {
    const [from, to, ...rest] = entry.split(ARROW)
    if (!from || !to || rest.length > 0) {
      problems.push(`"${entry}" is not written as "from${ARROW}to"`)
      return
    }
    if (i > 0 && crossings[i - 1] >= entry) problems.push(`"${entry}" is repeated or out of order`)
    if (TEST_FILE.test(from) || !CODE_FILE.test(from)) problems.push(`"${from}" is not a file the rule checks`)
    else if (!fs.existsSync(path.join(FEATURES, from))) problems.push(`"${from}" does not exist: remove its entries`)
    byFile.set(from, [...(byFile.get(from) ?? []), to])
  })
  if (problems.length > 0) throw new Error(`eslint/moduleCrossings.js:\n- ${problems.join('\n- ')}`)
  return byFile
}

/** Path below src/features with forward slashes; null for a path outside it. */
function insideFeatures(file) {
  const relative = path.relative(FEATURES, file)
  if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) return null
  return relative.split(path.sep).join('/')
}

/** Absolute path a specifier points to ("/…" is the web root, as in Vite); null for a package. */
function absolutePath(specifier, importer) {
  const clean = specifier.replace(/[?#].*$/, '')
  if (clean.startsWith('/')) return path.join(WEB_ROOT, clean)
  return /^\.\.?(\/|$)/.test(clean) ? path.resolve(path.dirname(importer), clean) : null
}

/** The file behind an import, with its extension or index file when the import leaves them out. */
function resolveFile(target) {
  const suffixes = ['', ...EXTENSIONS.map(ext => `.${ext}`), ...EXTENSIONS.map(ext => `/index.${ext}`)]
  const candidates = suffixes.map(suffix => target + suffix)
  return candidates.find(file => fs.statSync(file, { throwIfNoEntry: false })?.isFile()) ?? target
}

/** The text of a string or of a template without expressions; null when it is only known at run time. */
function fixedText(node) {
  if (node?.type === 'Literal' && typeof node.value === 'string') return node.value
  if (node?.type === 'TemplateLiteral' && node.expressions.length === 0) return node.quasis[0].value.cooked
  return null
}

const isImportMetaGlob = callee =>
  callee.type === 'MemberExpression' && callee.object.type === 'MetaProperty' && callee.property.name === 'glob'

const moduleBorders = {
  meta: {
    type: 'problem',
    docs: { description: 'A module uses another module only through its contract folder' },
    schema: [],
    messages: {
      crossing:
        '"{{to}}" belongs to the module "{{module}}": use it through features/{{module}}/contract (docs/design/architecture.md, 3.7).',
      unknownPath: 'Write the path as plain text, so that the module it belongs to is known.',
      wideGlob: '"{{pattern}}" can reach other modules: start it inside this module or in a contract folder.',
      stale: 'This file no longer uses "{{to}}": remove "{{entry}}" from eslint/moduleCrossings.js.',
    },
  },
  create(context) {
    const from = insideFeatures(context.filename)
    if (from === null) return {}
    const ownModule = from.split('/')[0]
    const listed = allowed.get(from) ?? []
    const used = new Set()

    const isOpen = target => {
      const [module, folder] = target.split('/')
      return module === ownModule || folder === 'contract'
    }

    const checkImport = (node, source) => {
      const text = fixedText(source)
      if (text === null) return context.report({ node, messageId: 'unknownPath' })
      const absolute = absolutePath(text, context.filename)
      const to = absolute && insideFeatures(resolveFile(absolute))
      if (!to || isOpen(to)) return
      if (listed.includes(to)) used.add(to)
      else context.report({ node: source, messageId: 'crossing', data: { to, module: to.split('/')[0] } })
    }

    const checkGlob = (node, pattern) => {
      const text = fixedText(pattern)
      if (text === null) return context.report({ node, messageId: 'unknownPath' })
      if (text.startsWith('!')) return
      // The folder before the first wildcard; one that holds src/features itself reaches every module
      const folder = absolutePath(text.split(/[*?{[(]/)[0].replace(/[^/]*$/, ''), context.filename)
      if (folder === null) return context.report({ node: pattern, messageId: 'unknownPath' })
      const to = insideFeatures(folder)
      const open = to === null ? path.relative(folder, FEATURES).startsWith('..') : isOpen(to)
      if (!open || /[*?{[(].*\.\.\//.test(text))
        context.report({ node: pattern, messageId: 'wideGlob', data: { pattern: text } })
    }

    return {
      ImportDeclaration: node => checkImport(node, node.source),
      ExportAllDeclaration: node => checkImport(node, node.source),
      ExportNamedDeclaration: node => {
        if (node.source) checkImport(node, node.source)
      },
      ImportExpression: node => checkImport(node, node.source),
      // import x = require("…")
      TSExternalModuleReference: node => checkImport(node, node.expression),
      // The type `import("…").Name`
      TSImportType: node => checkImport(node, node.argument.type === 'TSLiteralType' ? node.argument.literal : node.argument),
      CallExpression: node => {
        if (!isImportMetaGlob(node.callee)) return
        const [patterns] = node.arguments
        if (patterns?.type === 'ArrayExpression') patterns.elements.forEach(pattern => checkGlob(node, pattern))
        else checkGlob(node, patterns)
      },
      'Program:exit': node => {
        for (const to of listed)
          if (!used.has(to))
            context.report({ node, loc: { line: 1, column: 0 }, messageId: 'stale', data: { to, entry: from + ARROW + to } })
      },
    }
  },
}

/** Tests are left out: they may set up any module they need, and nothing in the app depends on them. */
export default {
  files: [`src/features/**/*.{${EXTENSIONS}}`],
  ignores: [`**/*.test.{${EXTENSIONS}}`],
  // Also for the files the app's own rules leave out (they take .ts and .tsx only)
  languageOptions: { parser: tseslint.parser },
  plugins: { modules: { rules: { borders: moduleBorders } } },
  rules: { 'modules/borders': 'error' },
}
