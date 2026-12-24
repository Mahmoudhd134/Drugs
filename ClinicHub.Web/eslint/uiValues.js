import fs from 'node:fs'
import path from 'node:path'
import { __unstable__loadDesignSystem } from '@tailwindcss/node'
import tseslint from 'typescript-eslint'
import oldPages from './oldPages.js'
import oldLibraryUses from './oldLibraryUses.js'
import { bare, inFile, isChecked, isClassName } from './classSources.js'
import { faultsOf, faultsOfDrawing } from '../tools/ui-checks/rules.mjs'

/**
 * The parts (src/ui) and every new page: a colour, size, time, font or weight written by hand, a left or right side, or a
 * name that doesn't exist is an error. A class is checked by the css it makes, so it can only use the names of
 * src/ui/theme/names.css; a style, and a text that is a value, is checked as it is written. A class that isn't written where it
 * can be checked is an error too, and so is a library that brings a look of its own.
 * The pages of oldPages.js are older than the rule.
 */
const WEB_ROOT = path.resolve(import.meta.dirname, '..')
const gone = [...oldPages, ...oldLibraryUses].filter(page => !fs.existsSync(path.join(WEB_ROOT, page)))
if (gone.length > 0) throw new Error(`eslint/oldPages.js or oldLibraryUses.js: remove, no longer there: ${gone.join(', ')}`)

// Their classes and the new pages' are made from different values: a page must stand in one of the two sheets, never in both
const oldSheet = [...fs.readFileSync(path.join(WEB_ROOT, 'src', 'index.css'), 'utf8').matchAll(/^@source "\.\/(.*)";/gm)].map(match => `src/${match[1]}`)
const apart = [...oldPages.filter(page => !oldSheet.includes(page)), ...oldSheet.filter(page => !oldPages.includes(page))]
if (apart.length > 0) throw new Error(`src/index.css and eslint/oldPages.js differ: ${apart.join(', ')}`)

const sheet = path.join(WEB_ROOT, 'src', 'ui', 'ui.css')
const tailwind = await __unstable__loadDesignSystem(fs.readFileSync(sheet, 'utf8'), { base: path.dirname(sheet) })

const checked = new Map()
/** What is wrong with one class; null when nothing is. */
function faultOfClass(name) {
  if (!checked.has(name)) {
    const [css] = tailwind.candidatesToCss([name])
    const fault = css === null ? { what: 'unknown name' } : faultsOfDrawing(css)[0]
    checked.set(name, fault ? (fault.text ? `${fault.what} (${fault.text})` : fault.what) : null)
  }
  return checked.get(name)
}

/** Markers other classes look at (group, peer) make no css of their own. */
const MARKER = /^(?:group|peer)(?:\/[\w-]+)?$/

/** A number here is no length. */
const UNITLESS = /^(?:.*opacity|flex.*|order|zoom|z-index|line-height|(?:-webkit-)?line-clamp|font-weight|scale|grid-.*|columns|column-count|orphans|widows|aspect-ratio|tab-size|animation-iteration-count|--.*)$/

/** What a new page is made with; the parts alone take what they are built on. Anything else brings a look of its own. */
const LIBRARIES = /^(?:react|react-dom|react-router-dom|react-i18next|i18next|@tanstack\/react-query|axios|lucide-react)(?:\/|$)/
const LIBRARIES_OF_PARTS = /^(?:@base-ui\/react|react-aria-components|@internationalized\/date)(?:\/|$)/

/** A text that is a value and no sentence: every word of it is a number with its unit, a colour, or a word of css. */
const VALUE_WORD = /^(?:-?[\d.]+(?:[a-z]+|%)?|#[0-9a-f]{3,8}|[a-z-]+\(.*|[^\s(]*\)|solid|dashed|dotted|double|inset|none|auto|normal|bold|italic|ease(?:-in|-out|-in-out)?|linear|infinite|transparent|currentcolor|[,/])[,;]?$/i
const isValue = text => {
  const words = text.trim().split(/\s+/)
  // «#1234» is the number of something
  return words[0] !== '' && !/^#\d{4}$/.test(text.trim()) && words.every(word => VALUE_WORD.test(word) || (/^[a-z]+[,;]?$/i.test(word) && faultsOf(`color: ${word.replace(/[,;]$/, '')}`).length > 0))
}

/** Every text or number an expression can become, each with its place. */
function readValues(node) {
  switch (node?.type) {
    case 'Literal':
      return typeof node.value === 'string' || typeof node.value === 'number' ? [{ node, text: node.value }] : []
    case 'UnaryExpression':
      return node.operator === '-' ? readValues(node.argument) : []
    case 'TemplateLiteral':
      // What is put in stands for itself elsewhere
      return [{ node, text: node.quasis.map(part => part.value.cooked).join('var(--tw-x)') }]
    case 'LogicalExpression':
      return [...readValues(node.left), ...readValues(node.right)]
    case 'ConditionalExpression':
      return [...readValues(node.consequent), ...readValues(node.alternate)]
    default:
      return []
  }
}

const uiValues = {
  meta: {
    type: 'problem',
    docs: { description: 'Every value comes from a name of the theme' },
    schema: [],
    messages: {
      className: 'Class "{{name}}": {{what}}. The names: src/ui/theme/names.md.',
      value: '{{what}}: "{{text}}". Every value comes from a name: src/ui/theme/names.md.',
      hiddenClass: 'Write the classes here, in cx() or in a constant made with cx(), so that they can be checked.',
      library: '"{{name}}" has a look of its own. A new page is made of the parts of src/ui and the icons of lucide-react (docs/design/ui-parts.md).',
      oneSide: '"{{name}}" moves to one side: write its "rtl:" twin beside it.',
    },
  },
  create(context) {
    const { sourceCode } = context
    const file = path.relative(WEB_ROOT, context.filename).split(path.sep).join('/')
    const find = inFile(sourceCode, context.filename)
    const classTexts = new Set()
    /** The values already checked with their property. */
    const written = new Set()

    const checkClasses = (node, text) => {
      classTexts.add(node)
      const names = text.split(/\s+/).filter(Boolean)
      const turns = names.some(name => /(?:^|:)rtl:(?:.*:)?-?translate-x-/.test(name))
      for (const name of names) {
        if (!turns && /(?:^|:)-?translate-x-(?!0$)/.test(name)) context.report({ node, messageId: 'oneSide', data: { name } })
        const what = MARKER.test(name) ? null : faultOfClass(name)
        if (what) context.report({ node, messageId: 'className', data: { name, what } })
      }
    }
    const hidden = node => context.report({ node, messageId: 'hiddenClass' })
    /** Every text an expression can become. What it names must have been checked where it was written. */
    const readClasses = given => {
      const node = bare(given)
      switch (node?.type) {
        case undefined:
        case 'JSXEmptyExpression':
          break
        case 'Literal':
          if (typeof node.value === 'string') checkClasses(node, node.value)
          break
        case 'TemplateLiteral':
          // A name put together from pieces can't be checked, and Tailwind wouldn't find it either
          if (node.expressions.length > 0) hidden(node)
          else checkClasses(node, node.quasis[0].value.cooked)
          break
        case 'LogicalExpression':
          if (node.operator !== '&&') readClasses(node.left)
          readClasses(node.right)
          break
        case 'ConditionalExpression':
          readClasses(node.consequent)
          readClasses(node.alternate)
          break
        case 'JSXExpressionContainer':
          readClasses(node.expression)
          break
        case 'ArrowFunctionExpression':
          if (node.body.type === 'BlockStatement') hidden(node)
          else readClasses(node.body)
          break
        default:
          if (!isChecked(node, find)) hidden(node)
      }
    }

    /** A property of a style object, or a drawing's attribute, checked as the line of css it becomes. */
    const checkDeclaration = (node, property, value) => {
      const name = property.startsWith('--') ? property : property.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)
      const values = readValues(value)
      // With a value known only at run time the property itself is still read
      for (const { node: at, text } of values.length > 0 ? values : [{ node, text: '' }]) {
        written.add(at)
        for (const fault of faultsOfDrawing(`${name}: ${typeof text === 'number' && text !== 0 && !UNITLESS.test(name) ? `${text}px` : text};`))
          context.report({ node: at, messageId: 'value', data: { what: fault.what, text: `${property}: ${text}` } })
      }
    }

    const checkStyle = given => {
      const node = bare(given)
      const object = node?.type === 'Identifier' ? bare(find(node.name, node)?.init) : node
      if (object?.type !== 'ObjectExpression' || written.has(object)) return
      written.add(object)
      for (const property of object.properties)
        if (property.type === 'Property' && !property.computed) checkDeclaration(property, String(property.key.name ?? property.key.value), property.value)
    }
    const checkLibrary = ({ source }) => {
      const name = source?.value
      if (typeof name !== 'string' || /^[./]/.test(name) || oldLibraryUses.includes(file)) return
      if (!LIBRARIES.test(name) && !(file.startsWith('src/ui/') && LIBRARIES_OF_PARTS.test(name))) context.report({ node: source, messageId: 'library', data: { name } })
    }
    const icons = new Set()

    return {
      ImportDeclaration: node => {
        checkLibrary(node)
        if (node.source.value === 'lucide-react') for (const { local } of node.specifiers) icons.add(local.name)
      },
      'ExportNamedDeclaration, ExportAllDeclaration, ImportExpression': checkLibrary,
      JSXAttribute: node => {
        const { name } = node.name
        if (isClassName(name)) readClasses(node.value)
        if (name === 'style') checkStyle(node.value?.expression)
        // An icon's size as a number: `<Icon size={24}/>`. For anything else a size is a property like others
        const size = bare(node.value?.expression ?? node.value)
        const element = node.parent.name.name ?? ''
        if (name === 'size' && (icons.has(element) || /Icon$/.test(element)) && size?.type === 'Literal' && /^\d/.test(size.value))
          context.report({ node: size, messageId: 'value', data: { what: 'size by hand', text: size.raw } })
      },
      // The same said by an object: `{...{className: "p-4"}}`
      'ObjectExpression > Property': node => {
        if (!node.computed && isClassName(node.key.name ?? node.key.value)) readClasses(node.value)
      },
      'CallExpression[callee.name="cx"]': node => node.arguments.forEach(readClasses),
      // The same said to a drawing: `<path fill="white"/>`, `<svg width={24}/>`
      'JSXAttribute[name.name=/^(?:fill|stroke|color|stopColor|floodColor|width|height|strokeWidth|fontFamily|fontWeight|fontSize)$/]': node => {
        if (/^[a-z]/.test(node.parent.name.name ?? '') && node.value)
          checkDeclaration(node, node.name.name, node.value.type === 'JSXExpressionContainer' ? node.value.expression : node.value)
      },
      'Program:exit': () => {
        for (const token of sourceCode.ast.tokens) {
          if (token.type !== 'String' && token.type !== 'Template' && token.type !== 'JSXText') continue
          const node = sourceCode.getNodeByRangeIndex(token.range[0])
          // A sentence for people is no style, an import path neither, and a class was checked by its css
          if (token.type === 'JSXText' || written.has(node) || written.has(node?.parent) || classTexts.has(node) || classTexts.has(node?.parent) || /Import|Export/.test(node?.parent?.type)) continue
          // A sentence that names a size, an address or a number is no value either
          if (!isValue(token.value.replace(/^['"`}]|(?:['"`]|\$\{)$/g, ''))) continue
          for (const { what, text } of faultsOf(token.value))
            context.report({ node, messageId: 'value', data: { what, text } })
        }
      },
    }
  },
}

export default {
  files: ['src/**/*.{tsx,jsx}', 'src/{app,components,features,ui}/**/*.{ts,mts,cts,js,mjs,cjs}'],
  ignores: ['**/*.test.*', 'src/test/**', 'src/main.tsx', 'src/ui/theme/**', ...oldPages, ...oldPages.map(page => `${page}/**`)],
  languageOptions: { parser: tseslint.parser },
  plugins: { ui: { rules: { values: uiValues } } },
  rules: { 'ui/values': 'error' },
}
