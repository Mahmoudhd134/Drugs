import { bare } from './classSources.js'

/**
 * What the value of a style can become, as far as it is written: a text, a number, a constant (also of another file), a map,
 * a sum. `find` (classSources.js) says what a name means. What is known only at run time says nothing.
 */

/** In a sum these say how many, not how much. */
const COUNTS = new Set([0, 1, 2, 0.5])
const DEEPEST = 10

/** What a name stands for, with the way to find names where it is written. */
const meaningOf = (name, node, find) => {
  let found = find(name, node)
  for (let depth = 0; found?.from && depth < DEEPEST; depth++) {
    const { from } = found
    found = from.find(from.name)
    find = from.find
  }
  return found?.init ? { node: found.init, find } : null
}

/** The values of a map: the one that is named, or each. */
const entriesOf = (member, find, depth) => {
  const key = member.computed ? undefined : member.property.name
  return objectsOf(member.object, find, depth + 1).flatMap(({ node, find: there }) => {
    const properties = node.properties.filter(property => property.type === 'Property')
    const named = properties.filter(property => key !== undefined && !property.computed && String(property.key.name ?? property.key.value) === key)
    return (key === undefined ? properties : named).map(property => ({ node: property.value, find: there }))
  })
}

/** Every object an expression can be. */
export const objectsOf = (given, find, depth = 0) => {
  const node = bare(given)
  const each = part => objectsOf(part, find, depth + 1)
  if (depth > DEEPEST) return []
  switch (node?.type) {
    case 'ObjectExpression':
      return [{ node, find }]
    case 'ConditionalExpression':
      return [...each(node.consequent), ...each(node.alternate)]
    case 'LogicalExpression':
      return [...each(node.left), ...each(node.right)]
    case 'Identifier': {
      const meaning = meaningOf(node.name, node, find)
      return meaning ? objectsOf(meaning.node, meaning.find, depth + 1) : []
    }
    case 'MemberExpression':
      return entriesOf(node, find, depth).flatMap(entry => objectsOf(entry.node, entry.find, depth + 1))
    default:
      return []
  }
}

/** Every text or number an expression can become, with the place where it is written. */
export const valuesOf = (given, find, depth = 0) => {
  const node = bare(given)
  const each = part => valuesOf(part, find, depth + 1)
  const sum = parts => parts.flatMap(each).filter(({ text }) => typeof text === 'string' || !COUNTS.has(text))
  if (depth > DEEPEST) return []
  switch (node?.type) {
    case 'Literal':
      return typeof node.value === 'string' || typeof node.value === 'number' ? [{ node, text: node.value }] : []
    case 'UnaryExpression':
      return node.operator === '-' ? each(node.argument) : []
    case 'TemplateLiteral': {
      // What isn't written stands for itself elsewhere
      const put = node.expressions.map(expression => {
        const values = each(expression)
        return (values.find(({ text }) => text !== 0) ?? values[0])?.text ?? 'var(--tw-x)'
      })
      return [{ node, text: node.quasis.map((part, index) => part.value.cooked + (put[index] ?? '')).join('') }]
    }
    case 'BinaryExpression':
      return /^[-+*/]$/.test(node.operator) ? sum([node.left, node.right]) : []
    case 'CallExpression':
      return node.callee.object?.name === 'Math' ? sum(node.arguments) : []
    case 'LogicalExpression':
      return [...(node.operator === '&&' ? [] : each(node.left)), ...each(node.right)]
    case 'ConditionalExpression':
      return [...each(node.consequent), ...each(node.alternate)]
    case 'Identifier': {
      const meaning = meaningOf(node.name, node, find)
      return meaning ? valuesOf(meaning.node, meaning.find, depth + 1) : []
    }
    case 'MemberExpression':
      return entriesOf(node, find, depth).flatMap(entry => valuesOf(entry.node, entry.find, depth + 1))
    default:
      return []
  }
}
