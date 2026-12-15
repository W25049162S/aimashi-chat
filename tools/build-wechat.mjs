import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const read = path => readFileSync(path,'utf8').replace(/\r\n/g,'\n')
const build = input => execFileSync(process.env.ESBUILD || 'esbuild',
  ['--target=chrome70','--minify','--legal-comments=inline','--charset=utf8'],
  {input,encoding:'utf8',maxBuffer:2000000})
let source=read('app.js')
function replace(from,to) {
  if(source.split(from).length!==2)throw Error('Check bundle before rebuilding: '+from)
  source=source.replace(from,()=>to)
}
replace('await Aa("hermesSafe",null),_e=await Al("hermesChats")||[]',
  '_e=await loadWeChatHistory(Aa,Al)||[]')
replace('function Qt(){Ya(),Aa(', 'function Qt(){Ya(),Tl&&Aa(')
source=source.replaceAll('./files.js?v=8','./compat/files-wechat.js?v=8.2')
const input='(async function(){ "use strict";\n'+read('compat/start.js')+'\n'+source+
  '\nwindow.wechatReady=true;\n})().catch(function(){window.wechatError()})'
writeFileSync('compat/wechat.js',build(input))
writeFileSync('compat/files-wechat.js',build(read('files.js').replace('./pdf.min.js','../pdf.min.js')))
