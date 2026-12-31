import {build} from 'esbuild'
import {mkdirSync,writeFileSync} from 'node:fs'
const {outputFiles}=await build({entryPoints:['src/main.jsx'],bundle:true,minify:true,write:false,outdir:'dist',charset:'utf8',legalComments:'inline',target:['safari17','chrome120']})
const file=ext=>outputFiles.find(f=>f.path.endsWith(ext)).text
mkdirSync('dist',{recursive:true})
const head='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><title>拾光自习室 · 语法与阅读</title><style>'
writeFileSync('dist/index.html',head+file('.css').replace(/<\/style/gi,'<\\/style')+'</style><body><div id="root"></div><script>'+file('.js').replace(/<\/script/gi,'<\\/script')+'</script></body></html>')
console.log('Offline edition ready in dist/index.html')
