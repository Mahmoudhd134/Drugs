import fs from 'node:fs'
import path from 'node:path'
import tseslint from 'typescript-eslint'

/**
 * Where a class comes from. A class can be checked, and made, only where it is written: in a className, in cx(), or in a
 * property whose name says that it is one. What an expression names is followed to there, also into another file.
 */

/** A property, a parameter or an attribute that holds classes: they are checked where it is given. */
export const isClassName = name => /^(?:className|\w+ClassName)$/.test(name ?? '')
const keyOf = property => property.computed ? undefined : String(property.key.name ?? property.key.value)
/** Without what TypeScript adds to it (`as const`). */
export const bare = node => /^TS(?:As|Satisfies|NonNull|TypeAssertion)/.test(node?.type ?? '') ? bare(node.expression) : node

/** The lines of another file; read again when it changed (an editor keeps the lint running). */
const files = new Map()
const readFile = file => {
  const { mtimeMs } = fs.statSync(file)
  if (files.get(file)?.mtimeMs !== mtimeMs) {
    const { ast } = tseslint.parser.parseForESLint(fs.readFileSync(file, 'utf8'), { range: true, loc: true, ecmaFeatures: { jsx: file.endsWith('x') } })
    files.set(file, { mtimeMs, lines: ast.body })
  }
  return files.get(file).lines
}
const fromOther = (file, source, name) => {
  const other = path.resolve(path.dirname(file), source)
  return source.startsWith('.') && /\.[cm]?[jt]sx?$/.test(other) && fs.existsSync(other) ? { find: topOf(other), name } : null
}

/** What a name means at the top of another file. */
const topOf = file => name => {
  for (const line of readFile(file)) {
    if (line.type === 'ImportDeclaration') {
      const taken = line.specifiers.find(specifier => specifier.local.name === name && specifier.imported)
      if (taken) return { from: fromOther(file, line.source.value, taken.imported.name) }
    }
    const declaration = line.type === 'ExportNamedDeclaration' ? line.declaration : line
    if (declaration?.type !== 'VariableDeclaration' || declaration.kind !== 'const') continue
    const found = declaration.declarations.find(({ id }) => id.type === 'Identifier' && id.name === name)
    if (found) return { init: found.init }
  }
  return null
}

const givenAs = id => {
  const property = id.parent.type === 'AssignmentPattern' ? id.parent.parent : id.parent
  return property.type === 'Property' ? keyOf(property) : id.name
}
/** What a name means where it stands in the file that is linted. */
export const inFile = (sourceCode, file) => (name, node) => {
  for (let scope = sourceCode.getScope(node); scope; scope = scope.upper) {
    const definition = scope.set.get(name)?.defs[0]
    if (!definition) continue
    if (definition.type === 'ImportBinding') {
      const { imported } = definition.node
      return imported ? { from: fromOther(file, definition.parent.source.value, imported.name) } : null
    }
    // A parameter, or a piece of something: the property it was given as
    if (definition.type !== 'Variable' || definition.node.id.type !== 'Identifier') return { given: givenAs(definition.name) }
    return definition.parent.kind === 'const' ? { init: definition.node.init } : null
  }
  return null
}

/** Whether every class `node` can become is written where it is checked. `find` says what a name means. */
export const isChecked = (node, find, depth = 0) => {
  const check = part => isChecked(part, find, depth + 1)
  node = bare(node)
  if (depth > 20) return false
  switch (node?.type) {
    case undefined:
      return true
    case 'Literal':
      return typeof node.value !== 'string'
    case 'CallExpression':
      return node.callee.name === 'cx'
    case 'ConditionalExpression':
      return check(node.consequent) && check(node.alternate)
    case 'LogicalExpression':
      return (node.operator === '&&' || check(node.left)) && check(node.right)
    case 'ObjectExpression':
      return node.properties.every(property => check(property.type === 'SpreadElement' ? property.argument : property.value))
    case 'MemberExpression':
      return (!node.computed && isClassName(node.property.name)) || isHeld(node.object, find, depth)
    case 'Identifier':
      return node.name === 'undefined' || isHeld(node, find, depth)
    default:
      return false
  }
}
/** A constant whose value, or whose every value (a map from a state to classes), is checked. */
const isHeld = (given, find, depth) => {
  const node = bare(given)
  if (node.type === 'MemberExpression') return isHeld(node.object, find, depth)
  const found = node.type === 'Identifier' ? find(node.name, node) : null
  if (!found) return false
  if ('given' in found) return isClassName(found.given)
  if ('from' in found) return found.from !== null && isHeld({ type: 'Identifier', name: found.from.name }, found.from.find, depth + 1)
  return isChecked(found.init, find, depth + 1)
}
