import fs from 'node:fs'
import path from 'node:path'
import { __unstable__loadDesignSystem } from '@tailwindcss/node'
import tseslint from 'typescript-eslint'
import oldPages from './oldPages.js'
import { faultsOf } from '../tools/ui-checks/rules.mjs'

/**
 * The parts (src/ui) and every new page: a colour, size, time, font or weight written by hand, a left or right side, or a
 * name that doesn't exist is an error. A class is checked by the css it makes, so it can only use the names of
 * src/ui/theme/names.css; a style and any other text is checked as it is written.
 * The pages of oldPages.js are older than the rule.
 */
const WEB_ROOT = path.resolve(import.meta.dirname, '..')
const gone = oldPages.filter(page => !fs.existsSync(path.join(WEB_ROOT, page)))
if (gone.length > 0) throw new Error(`eslint/oldPages.js: remove, no longer there: ${gone.join(', ')}`)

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
    const fault = css === null ? { what: 'unknown name' } : faultsOf(css)[0]
    checked.set(name, fault ? (fault.text ? `${fault.what} (${fault.text})` : fault.what) : null)
  }
  return checked.get(name)
}

/** Markers other classes look at (group, peer) make no css of their own. */
const MARKER = /^(?:group|peer)(?:\/[\w-]+)?$/

/** A number here is no length. */
const UNITLESS = /^(?:opacity|flex.*|order|zoom|z-index|line-height|font-weight|scale|grid-.*|column-count|orphans|widows|aspect-ratio|--.*)$/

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
    },
  },
  create(context) {
    const { sourceCode } = context
    const classTexts = new Set()
    /** The values already checked with their property. */
    const written = new Set()

    const checkClasses = (node, text) => {
      classTexts.add(node)
      for (const name of text.split(/\s+/).filter(Boolean)) {
        const what = MARKER.test(name) ? null : faultOfClass(name)
        if (what) context.report({ node, messageId: 'className', data: { name, what } })
      }
    }
    /** Every text an expression can become. */
    const readClasses = node => {
      switch (node?.type) {
        case 'Literal':
          if (typeof node.value === 'string') checkClasses(node, node.value)
          break
        case 'TemplateLiteral':
          // A name put together from pieces can't be checked, and Tailwind wouldn't find it either
          if (node.expressions.length > 0) context.report({ node, messageId: 'hiddenClass' })
          else checkClasses(node, node.quasis[0].value.cooked)
          break
        case 'BinaryExpression':
          context.report({ node, messageId: 'hiddenClass' })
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
          if (node.body.type !== 'BlockStatement') readClasses(node.body)
          break
      }
    }

    /** A property of a style object, or a drawing's attribute, checked as the line of css it becomes. */
    const checkDeclaration = (node, property, value) => {
      const name = property.startsWith('--') ? property : property.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)
      const values = readValues(value)
      // With a value known only at run time the property itself is still read
      for (const { node: at, text } of values.length > 0 ? values : [{ node, text: '' }]) {
        written.add(at)
        for (const fault of faultsOf(`${name}: ${typeof text === 'number' && text !== 0 && !UNITLESS.test(name) ? `${text}px` : text};`))
          context.report({ node: at, messageId: 'value', data: { what: fault.what, text: `${property}: ${text}` } })
      }
    }

    return {
      JSXAttribute: node => {
        if (/^(?:className|\w+ClassName)$/.test(node.name.name)) readClasses(node.value)
      },
      'CallExpression[callee.name="cx"]': node => node.arguments.forEach(readClasses),
      'JSXAttribute[name.name="style"] Property': node => {
        if (!node.computed) checkDeclaration(node, String(node.key.name ?? node.key.value), node.value)
      },
      // An icon's size as a number: `<Icon size={24}/>`
      'JSXAttribute[name.name="size"] > JSXExpressionContainer > Literal[raw=/^\\d/]': node =>
        context.report({ node, messageId: 'value', data: { what: 'size by hand', text: node.raw } }),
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
          for (const { what, text } of faultsOf(token.value))
            context.report({ node, messageId: 'value', data: { what, text } })
        }
      },
    }
  },
}

export default {
  files: ['src/**/*.{tsx,jsx}', 'src/ui/**/*.{ts,mts,cts,js,mjs,cjs}'],
  ignores: ['**/*.test.*', 'src/test/**', 'src/main.tsx', 'src/ui/theme/**', ...oldPages, ...oldPages.map(page => `${page}/**`)],
  languageOptions: { parser: tseslint.parser },
  plugins: { ui: { rules: { values: uiValues } } },
  rules: { 'ui/values': 'error' },
}
