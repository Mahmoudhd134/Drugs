import fs from 'node:fs'
import path from 'node:path'

/**
 * Keeps the project's own rules out of reach of comments in the code. ESLint can only ignore every comment of a file
 * or none (`noInlineConfig`), and a rule can't report the comment that switches it off, so the files are read here, when
 * the configuration loads, and a refused comment stops the lint.
 */

const WEB_ROOT = path.resolve(import.meta.dirname, '..')
const CODE_FILE = /\.[cm]?[jt]sx?$/
/** `eslint-disable`, `-line` and `-next-line`: up to the end of the line, or of the block comment. */
const DISABLE = [/\/\/\s*eslint-disable(?:-next-line|-line)?(?![\w-])(.*)/g, /\/\*\s*eslint-disable(?:-next-line|-line)?(?![\w-])([^]*?)\*\//g]
/** The block comment that sets rules for its file. */
const SET_RULES = /\/\*\s*eslint\s([^]*?)\*\//g

/** What is wrong with the lint comments of this code: `[line, why]` for each refused one. */
export function refusedComments(code, protectedRules) {
  const refused = []
  const lineOf = index => code.slice(0, index).split('\n').length
  for (const match of DISABLE.flatMap(pattern => [...code.matchAll(pattern)])) {
    // The text after " -- " is the reason
    const names = match[1].split(/\s-{2,}\s/)[0].split(',').map(name => name.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean)
    if (names.length === 0) refused.push([lineOf(match.index), 'name the rule it switches off'])
    for (const name of names) if (protectedRules.includes(name)) refused.push([lineOf(match.index), `${name} can't be switched off`])
  }
  for (const match of code.matchAll(SET_RULES)) refused.push([lineOf(match.index), 'rules are set in eslint.config.js, not in a comment'])
  return refused
}

/** Stops the lint when a code file below `folder` has a comment that switches off one of the rules. */
export function refuseSwitchingOff(folder, protectedRules) {
  const root = path.join(WEB_ROOT, folder)
  const problems = fs.readdirSync(root, { recursive: true }).filter(file => CODE_FILE.test(file)).flatMap(file =>
    refusedComments(fs.readFileSync(path.join(root, file), 'utf8'), protectedRules)
      .map(([line, why]) => `${folder}/${file.split(path.sep).join('/')}:${line} ${why}`))
  if (problems.length > 0) throw new Error(`Lint comments:\n- ${problems.join('\n- ')}`)
}
