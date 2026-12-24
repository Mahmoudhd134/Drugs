import fs from 'node:fs'
import path from 'node:path'
import { __unstable__loadDesignSystem } from '@tailwindcss/node'
import tseslint from 'typescript-eslint'
import oldPages from './oldPages.js'
import oldLibraryUses from './oldLibraryUses.js'
import { bare, inFile, isChecked, isClassName } from './classSources.js'
import { objectsOf, valuesOf } from './writtenValues.js'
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

/**
 * What a new page is made with; the parts alone take what they are built on. Any other may bring a look of its own: one that
 * draws nothing is added here.
 */
const LIBRARIES = /^(?:react|react-dom|react-router-dom|react-i18next|i18next|i18next-browser-languagedetector|@tanstack\/react-query|axios|lucide-react|zod|date-fns)(?:\/|$)/
const LIBRARIES_OF_PARTS = /^(?:@base-ui\/react|react-aria-components|@internationalized\/date)(?:\/|$)/

/** A text that is a value and no sentence: every word of it is a number with its unit, a colour, or a word of css. */
const VALUE_WORD = /^(?:-?[\d.]+(?:[a-z]+|%)?|#[0-9a-f]{3,8}|[a-z-]+\(.*|[^\s(]*\)|solid|dashed|dotted|double|inset|none|auto|normal|bold|italic|ease(?:-in|-out|-in-out)?|linear|infinite|transparent|currentcolor|[,/])[,;]?$/i
const isValue = text => {
  const words = text.trim().split(/\s+/)
  // «#1234» is the number of something
  return words[0] !== '' && !/^#\d+$/.test(text.trim()) && words.every(word => VALUE_WORD.test(word) || (/^[a-z]+[,;]?$/i.test(word) && faultsOf(`color: ${word.replace(/[,;]$/, '')}`).length > 0))
}

/** One number with its unit alone says nothing by itself: «30s» may be data. In a style it is read there. */
const LONE_SIZE = /^-?[\d.]+[a-z]+$/i

/** Where the file of an import is, from the web root; null for a library. */
const targetOf = (file, name) => /^[./]/.test(name) ? path.posix.normalize(name.startsWith('/') ? name.slice(1) : path.posix.join(path.posix.dirname(file), name)) : null
const isOld = target => oldPages.some(page => target === page || target.startsWith(`${page}/`))
const drawn = new Map()
/** Whether a file of today's pages draws: a component, or what is made with their library, or passes one on. */
function drawsOld(target) {
  if (!isOld(target)) return false
  if (/\.[jt]sx$/.test(target)) return true
  if (!drawn.has(target)) {
    drawn.set(target, false)
    const at = path.join(WEB_ROOT, target)
    const code = fs.statSync(at, { throwIfNoEntry: false })?.isFile() ? fs.readFileSync(at, 'utf8') : ''
    const passedOn = [...code.matchAll(/^export\s+(?!type\b)[^;'"]*from\s+['"]([^'"]+)['"]/gm)].map(match => targetOf(target, match[1]))
    drawn.set(target, /^import\s+(?!type\b)[^;'"]*['"]@(?:mui|emotion)\//m.test(code) || passedOn.some(other => other !== null && drawsOld(other)))
  }
  return drawn.get(target)
}
/** Only types of it, or its lists (`NAV_ITEMS`): nothing is drawn with them. */
const isNoPart = node => (node.importKind ?? node.exportKind) === 'type' || (node.specifiers?.length > 0 && node.specifiers.every(specifier =>
  (specifier.importKind ?? specifier.exportKind) === 'type' || /^[A-Z][A-Z\d]*(?:_[A-Z\d]+)+$/.test((specifier.imported ?? specifier.local).name ?? '')))

const uiValues = {
  meta: {
    type: 'problem',
    docs: { description: 'Every value comes from a name of the theme' },
    schema: [],
    messages: {
      className: 'Class "{{name}}": {{what}}. The names: src/ui/theme/names.md.',
      value: '{{what}}: "{{text}}". Every value comes from a name: src/ui/theme/names.md.',
      hiddenClass: 'Write the classes here, in cx() or in a constant made with cx(), so that they can be checked.',
      library: '"{{name}}" may have a look of its own. A new page is made of the parts of src/ui and the icons of lucide-react (docs/design/ui-parts.md). One that draws nothing is added to LIBRARIES in eslint/uiValues.js.',
      oldPart: '"{{name}}" draws for today\'s pages. A new page is made of the parts of src/ui (docs/design/ui-parts.md).',
      styleElement: 'A new page has no css of its own: its classes come from the names (docs/design/ui-parts.md).',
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

    /** A property of a style object, or a drawing's attribute, checked as the line of css it becomes. `there`: how names are found where it is written. */
    /** A number says pixels, also written as a text: `strokeWidth="3"`. */
    const isPlainNumber = (name, text) => typeof text === 'number' || (!name.startsWith('--') && /^(?:\d+\.?\d*|\.\d+)$/.test(text))

    const checkDeclaration = (node, property, value, there = find, at = node) => {
      const name = property.startsWith('--') ? property : property.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)
      const values = valuesOf(value, there)
      // With a value known only at run time the property itself is still read
      for (const { node: origin, text } of values.length > 0 ? values : [{ node, text: '' }]) {
        written.add(origin)
        for (const fault of faultsOfDrawing(`${name}: ${isPlainNumber(name, text) && Number(text) !== 0 && !UNITLESS.test(name) ? `${text}px` : text};`))
          context.report({ node: at, messageId: 'value', data: { what: fault.what, text: `${property}: ${text}` } })
      }
    }

    /** Every object the style can be, with what is spread into it. One of another file is reported where it is used. */
    const checkStyle = (given, there = find, at = null) => {
      for (const { node: object, find: own } of objectsOf(given, there)) {
        if (written.has(object)) continue
        written.add(object)
        const place = own === find ? null : at ?? given
        for (const property of object.properties) {
          if (property.type === 'SpreadElement') checkStyle(property.argument, own, place)
          else if (!property.computed) checkDeclaration(property, String(property.key.name ?? property.key.value), property.value, own, place ?? property)
        }
      }
    }
    /** `element.animate(keyframes, 300)` or `{duration: 300}`. */
    const checkAnimation = ([frames, how]) => {
      const list = bare(frames)
      for (const frame of list?.type === 'ArrayExpression' ? list.elements : [list]) if (frame) checkStyle(frame)
      const times = [...valuesOf(how, find), ...objectsOf(how, find).flatMap(({ node, find: own }) => node.properties
        .filter(property => property.type === 'Property' && /^(?:duration|delay|endDelay)$/.test(property.key.name ?? '')).flatMap(property => valuesOf(property.value, own)))]
      for (const { text } of times) if (typeof text === 'number' && text !== 0) context.report({ node: how, messageId: 'value', data: { what: 'time by hand', text } })
    }
    const checkLibrary = node => {
      const { source } = node
      const name = source?.value
      if (typeof name !== 'string' || oldLibraryUses.includes(file)) return
      const target = targetOf(file, name)
      if (target !== null) {
        if (!isNoPart(node) && drawsOld(target)) context.report({ node: source, messageId: 'oldPart', data: { name } })
      } else if (!LIBRARIES.test(name) && !(file.startsWith('src/ui/') && LIBRARIES_OF_PARTS.test(name))) context.report({ node: source, messageId: 'library', data: { name } })
    }
    const icons = new Set()
    const isIcon = ({ name: { name } }) => icons.has(name) || /Icon$/.test(name ?? '')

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
        if (!isIcon(node.parent)) return
        const value = bare(node.value?.expression ?? node.value)
        if (name === 'size') {
          for (const { text } of valuesOf(value, find))
            if (/^[\d.]+/.test(text) && Number(text) !== 0) context.report({ node, messageId: 'value', data: { what: 'size by hand', text } })
        } else if (/^(?:color|fill|stroke|width|height|strokeWidth)$/.test(name) && value) checkDeclaration(node, name, value)
      },
      'JSXOpeningElement[name.name="style"]': node => {
        if (!file.startsWith('src/ui/')) context.report({ node, messageId: 'styleElement' })
      },
      // The same said to an element that is already there
      AssignmentExpression: ({ left, right }) => {
        if (left.type !== 'MemberExpression' || left.computed) return
        if (left.property.name === 'className') readClasses(right)
        if (left.object.type === 'MemberExpression' && left.object.property.name === 'style') checkDeclaration(right, left.property.name, right)
      },
      'CallExpression[callee.type="MemberExpression"]': ({ callee: { object, property }, arguments: given }) => {
        const of = object.type === 'MemberExpression' ? object.property.name : undefined
        if (of === 'classList' && /^(?:add|replace|toggle)$/.test(property.name)) (property.name === 'toggle' ? given.slice(0, 1) : given).forEach(readClasses)
        if (property.name === 'setProperty' && given[0]?.type === 'Literal' && given[1]) checkDeclaration(given[1], String(given[0].value), given[1])
        if (property.name === 'animate' && given.length === 2) checkAnimation(given)
      },
      // The same said by an object: `{...{className: "p-4"}}`
      'ObjectExpression > Property': node => {
        if (!node.computed && isClassName(node.key.name ?? node.key.value)) readClasses(node.value)
      },
      'CallExpression[callee.name="cx"]': node => node.arguments.forEach(readClasses),
      // The same said to a drawing: `<path fill="white"/>`, `<svg width={24}/>`
      'JSXAttribute[name.name=/^(?:fill|stroke|color|stopColor|floodColor|width|height|fontFamily|fontWeight|fontSize)$/]': node => {
        const element = node.parent.name.name ?? ''
        // Inside a drawing a width is counted in its own units, and a picture has the size of its file
        if (/^[a-z]/.test(element) && node.value && (element === 'svg' || !/^(?:width|height)$/.test(node.name.name)))
          checkDeclaration(node, node.name.name, node.value.type === 'JSXExpressionContainer' ? node.value.expression : node.value)
      },
      'Program:exit': () => {
        for (const token of sourceCode.ast.tokens) {
          if (token.type !== 'String' && token.type !== 'Template' && token.type !== 'JSXText') continue
          const node = sourceCode.getNodeByRangeIndex(token.range[0])
          // A sentence for people is no style, an import path neither, and a class was checked by its css
          if (token.type === 'JSXText' || written.has(node) || written.has(node?.parent) || classTexts.has(node) || classTexts.has(node?.parent) || /Import|Export/.test(node?.parent?.type)) continue
          // A sentence that names a size, an address or a number is no value either
          const text = token.value.replace(/^['"`}]|(?:['"`]|\$\{)$/g, '')
          if (!isValue(text) || (LONE_SIZE.test(text) && !/^JSX/.test(node?.parent?.type))) continue
          for (const fault of faultsOf(token.value))
            context.report({ node, messageId: 'value', data: { what: fault.what, text: fault.text } })
        }
      },
    }
  },
}

export default {
  files: ['src/**/*.{tsx,jsx}', 'src/**/*.{ts,mts,cts,js,mjs,cjs}'],
  ignores: ['**/*.test.*', 'src/test/**', 'src/main.tsx', 'src/ui/theme/**', ...oldPages, ...oldPages.map(page => `${page}/**`)],
  languageOptions: { parser: tseslint.parser },
  plugins: { ui: { rules: { values: uiValues } } },
  rules: { 'ui/values': 'error' },
}
