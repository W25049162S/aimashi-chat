import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import test from 'node:test'
import assert from 'node:assert/strict'
const src=readFileSync('app.js','utf8')
const code=src.slice(src.indexOf('const cloudOrigin='),src.indexOf('function Qt(){Ya()'))
const cloud='https://aimashi-chat-service.steadythrush2.chatgpt.site'
for(const origin of [cloud,'https://w25049162s.github.io']){
 test('network fallback on '+origin,async()=>{
  const calls=[],link={hidden:true}
  const ctx={location:{origin},navigator:{onLine:true},document:{getElementById:()=>link},
    fetch:async(url,opts)=>{calls.push([url,opts.credentials,opts.body]);throw new TypeError()},
    XMLHttpRequest:class{
      open(method,url){this.url=url}
      setRequestHeader(){}
      send(body){
        calls.push([this.url,body])
        this.status=body==='{}'?400:200
        this.responseText='ok'
        this.onload()
        this.onloadend()
      }
    }}
  runInNewContext(code,ctx)
  const opts={body:'private question',signal:new AbortController().signal}
  await assert.rejects(ctx.Ml('',opts),/N2/)
  const url=origin===cloud?'/chat':cloud+'/chat'
  assert.deepEqual(calls,[[url,'same-origin',opts.body],[url,'{}']])
  const result=await ctx.Ml('',opts)
  assert.equal(await result.text(),'ok')
  assert.equal(calls.length,3)
 })
}
