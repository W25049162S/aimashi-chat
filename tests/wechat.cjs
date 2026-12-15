const {JSDOM}=require(process.env.JSDOM || 'jsdom'),fs=require('fs'),assert=require('node:assert/strict')
const read=p=>fs.readFileSync(p,'utf8')
const wait=t=>new Promise(r=>setTimeout(r,t))
async function test(ua,mode){
 const dom=new JSDOM(read('index.html'),{runScripts:'outside-only',url:'https://w25049162s.github.io/aimashi-chat/',pretendToBeVisual:true})
 const w=dom.window,d=w.document,id=s=>d.getElementById(s)
 try{
 Object.defineProperty(w.navigator,'userAgent',{value:ua})
 w.eval(d.scripts[0].textContent)
 if(!mode){assert.match(d.scripts[1].src,/app.js/);return}
 assert.match(d.scripts[1].src,/compat\/wechat/)
 w.Element.prototype.replaceChildren=undefined
 w.HTMLDialogElement.prototype.showModal=undefined
 w.HTMLDialogElement.prototype.close=undefined
 w.matchMedia=()=>({matches:false})
 w.scrollTo=()=>{}
 w.TextDecoder=TextDecoder
 w.alert=msg=>{throw Error(msg)}
 if(mode==='hang')w.indexedDB={open:()=>({})}
 let requests=0
 w.XMLHttpRequest=class{
   open(method,url){this.url=url}
   setRequestHeader(){}
   send(body){assert.equal(body,'{}');this.onerror();this.onloadend()}
 }
 w.fetch=async(url,opts)=>{
   requests++
   if(mode==='fail')throw new TypeError('Network')
   return {ok:true,headers:new Headers(),text:async()=> 'data: {"choices":[{"delta":{"content":"安卓成功"}}]}\n\ndata: [DONE]\n\n'}
 }
 w.eval(read('compat/wechat.js'))
 await wait(mode==='hang'?2700:100)
 assert.equal(w.wechatReady,true,id('hint').textContent)
 id('models').click()
 assert(id('chooser').hasAttribute('open'))
 id('list').firstChild.click()
 assert(!id('chooser').hasAttribute('open'))
 id('question').value='测试对话'
 id('send').click()
 await wait(130)
 assert.equal(requests,1)
 if(mode==='fail'){assert.match(id('hint').textContent,/N1/);assert.equal(id('question').value,'测试对话')}
 else assert.match(d.querySelector('article').textContent,/安卓成功/)
 console.log(mode,'OK')
 }finally{w.close()}
}
;(async()=>{for(const ua of ['Android Chrome','iPhone MicroMessenger'])await test(ua);for(const mode of ['normal','fail','hang'])await test('Android 10 MicroMessenger/8.0.50',mode)})().catch(e=>{console.error(e.stack);process.exitCode=1})
