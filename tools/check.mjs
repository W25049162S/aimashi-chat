import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
const git=(...args)=>execFileSync('git',args,{maxBuffer:10_000_000})
const paths=git('ls-files').toString().trim().split('\n').filter(x=>/^(?:compat\/)?[^/]+\.(js|css|html)$/.test(x))
for(const path of paths)if(path.endsWith('.js'))execFileSync(process.execPath,['--check',path])
console.log('Syntax OK',paths.filter(p=>p.endsWith('.js')).length)
if(process.argv.includes('--live')){
 const hash=data=>createHash('sha256').update(data).digest('hex')
 await Promise.all(paths.map(async path=>{
 const url='https://w25049162s.github.io/aimashi-chat/'+(path==='index.html'?'':path)+'?v=8.2'
 const {stdout:body}=await promisify(execFile)('curl',['-fsSL','--max-time','35',url],{encoding:'buffer',maxBuffer:10_000_000})
 const same=hash(body)===hash(git('show','HEAD:'+path))
 console.log(path,same?'OK':'DIFF')
 if(!same)process.exitCode=1
 }))
}
