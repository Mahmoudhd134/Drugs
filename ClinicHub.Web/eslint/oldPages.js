/**
 * The pages older than src/ui: they keep their own look, and the rule of the values (uiValues.js) passes them by. Everything
 * else in src is new. src/index.css makes the classes of these and of nothing else. The list may only shrink: remove a line
 * when its last old page is rebuilt, there too. A new page never goes into one of these folders.
 */
export default [
  'src/app/App.tsx',
  'src/app/AppProviders.tsx',
  'src/app/ClinicLayout.tsx',
  'src/app/FirstAllowedPage.tsx',
  'src/app/chunkReload.ts',
  'src/app/navigation.tsx',
  'src/app/theme.ts',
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
