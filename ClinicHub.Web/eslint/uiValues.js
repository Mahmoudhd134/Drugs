import fs from 'node:fs'
import path from 'node:path'
import { __unstable__loadDesignSystem } from '@tailwindcss/node'
import { faultsOf } from '../tools/ui-checks/rules.mjs'

/**
 * The parts (src/ui) and every new page: a colour, size, time, font or weight written by hand, a left or right side, or a
 * name that doesn't exist is an error. A class is checked by the css it makes, so it can only use the names of
 * src/ui/theme/names.css; a style and any other text is checked as it is written.
 * The folders below are older than the rule. The list may only shrink: remove a folder when its last old page is rebuilt.
 */
const OLD_FOLDERS = [
  'src/app',
  'src/components/common',
  'src/components/layout',
  'src/features/access',
  'src/features/admin',
  'src/features/attachments',
  'src/features/auth',
  'src/features/dosing',
  'src/features/drugs',
  'src/features/prescription',
  'src/features/printTemplates',
  'src/features/protocols',
  'src/features/roles',
  'src/features/staff',
]

const WEB_ROOT = path.resolve(import.meta.dirname, '..')
const gone = OLD_FOLDERS.filter(folder => !fs.existsSync(path.join(WEB_ROOT, folder)))
if (gone.length > 0) throw new Error(`eslint/uiValues.js: remove from OLD_FOLDERS, no longer there: ${gone.join(', ')}`)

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

    return {
      JSXAttribute: node => {
        if (/^(?:className|\w+ClassName)$/.test(node.name.name)) readClasses(node.value)
      },
      'CallExpression[callee.name="cx"]': node => node.arguments.forEach(readClasses),
      // A style object: `{ width: 12 }` is a size by hand too
      'JSXAttribute[name.name="style"] Property > Literal[raw=/^\\d/]': node => {
        const property = node.parent.key.name ?? node.parent.key.value
        if (node.value !== 0 && !/^(?:opacity|flex\w*|order|zoom|--)/.test(property))
          context.report({ node, messageId: 'value', data: { what: 'size by hand', text: node.raw } })
      },
      'JSXAttribute[name.name="style"] Property': node => {
        const property = String(node.key.name ?? node.key.value)
        if (/^(?:left|right)$|(?:Left|Right)(?:$|[A-Z])/.test(property))
          context.report({ node, messageId: 'value', data: { what: 'side, not start or end', text: property } })
      },
      'Program:exit': () => {
        for (const token of sourceCode.ast.tokens) {
          if (token.type !== 'String' && token.type !== 'Template' && token.type !== 'JSXText') continue
          const node = sourceCode.getNodeByRangeIndex(token.range[0])
          // A sentence for people is no style, an import path neither, and a class was checked by its css
          if (token.type === 'JSXText' || classTexts.has(node) || classTexts.has(node?.parent) || /Import|Export/.test(node?.parent?.type)) continue
          for (const { what, text } of faultsOf(token.value))
            context.report({ node, messageId: 'value', data: { what, text } })
        }
      },
    }
  },
}

/** No comment can switch it off: comments that turn rules off are ignored in these files. */
export default {
  files: ['src/**/*.tsx', 'src/ui/**/*.ts'],
  ignores: ['**/*.test.{ts,tsx}', 'src/test/**', 'src/main.tsx', 'src/ui/theme/**', ...OLD_FOLDERS.map(folder => `${folder}/**`)],
  linterOptions: { noInlineConfig: true },
  plugins: { ui: { rules: { values: uiValues } } },
  rules: { 'ui/values': 'error' },
}
