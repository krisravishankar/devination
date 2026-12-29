import { build } from 'esbuild'
import {
  readFileSync as read,
  writeFileSync as write,
  copyFileSync as copy,
  readdirSync as list,
  existsSync,
} from 'node:fs'
const get = (file) => read(file, 'utf8')
const cli = await build({
  entryPoints: ['app/cli.ts'],
  platform: 'node',
  target: 'node22',
  format: 'cjs',
  bundle: true,
  minify: true,
  outfile: 'dist/devination.cjs',
  metafile: true,
})
const js = list('dist/assets').find((k) => k.startsWith('index-') && k.endsWith('.js'))
const css = list('dist/assets').find((k) => k.endsWith('.css'))
const web = await build({
  entryPoints: ['dist/assets/' + js],
  bundle: true,
  platform: 'browser',
  format: 'iife',
  define: { 'import.meta.url': 'document.baseURI', 'import.meta.resolve': 'undefined' },
  minify: true,
  write: false,
  legalComments: 'inline',
})
const code = web.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
const images = Object.fromEntries(
  list('public/art').map((k) => [
    k.split('.')[0],
    'data:image/webp;base64,' + read('public/art/' + k).toString('base64'),
  ]),
)
if (Object.keys(images).length !== 13) throw Error('Incomplete illustrations')
const libs = new Set([
  'motion',
  'gifenc',
  'framer-motion',
  'motion-dom',
  'motion-utils',
  'react',
  'react-dom',
  'scheduler',
  'lucide-react',
  '@fontsource/cinzel',
  '@fontsource/cormorant-garamond',
  '@fontsource-variable/dm-sans',
  'tailwindcss',
])
for (const input of Object.keys(cli.metafile.inputs)) {
  const name = input
    .split('node_modules/')
    .at(-1)
    .match(/^(?:@[\w-]+\/)?[\w.-]+/)?.[0]
  if (name && existsSync('node_modules/' + name + '/package.json')) libs.add(name)
}
let notice =
  'Devination 1.4.0 · Third-party notices\n\nAI tool icons from @lobehub/icons-static-svg © LobeHub, MIT. Trademarks belong to their respective owners. This independent tool is unaffiliated with assistant providers.\n'
for (const name of libs) {
  const root = 'node_modules/' + name + '/'
  const license = list(root).find((k) => /^licen[sc]e(\..*)?$/i.test(k))
  if (license) notice += '\n\n' + name + '\n' + get(root + license)
  else notice += '\n' + name + ' · ' + JSON.parse(get(root + 'package.json')).license
}
write('dist/NOTICE.txt', notice)
const html = get('dist/index.html')
  .replace(/<script type="module"[^>]*><\/script>/, '')
  .replace(
    /<link rel="stylesheet"[^>]*>/,
    () => '<style data-app>' + get('dist/assets/' + css) + '</style>',
  )
  .replace(
    '</body>',
    () =>
      '<script data-app>window.art=' +
      JSON.stringify(images) +
      '</script><script data-app>' +
      code +
      '</script></body>',
  )
write('dist/Devination.html', html)
write('dist/index.html', html)
for (const name of ['devination.cjs', 'Devination.html', 'NOTICE.txt'])
  copy('dist/' + name, 'plugins/devination/' + name)
console.log('Built GitHub plugin for Claude Code, Copilot CLI and Codex.')
