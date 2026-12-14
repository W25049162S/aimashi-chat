import {readSSE} from './stream'
import {marked} from 'marked'
import clean from 'dompurify'
import {get,set} from 'idb-keyval'
import {createIcons,PanelLeft,ChevronDown,SquarePen,Settings2,ScanLine,Files,Table2,PenLine,Paperclip,Camera,SendHorizontal,Globe,Brain,X} from 'lucide'
const $=s=>document.querySelector(s),id=s=>$('#'+s),click=(s,f)=>id(s).onclick=f, el=(tag,parent,t='')=>{let n=document.createElement(tag);n.textContent=t;parent.append(n);return n},btn=(p,t,f)=>{let b=el('button',p,t);b.onclick=f;return b}
const icons=()=>createIcons({icons:{PanelLeft,ChevronDown,SquarePen,Settings2,ScanLine,Files,Table2,PenLine,Paperclip,Camera,SendHorizontal,Globe,Brain,X}})
for(let d of document.querySelectorAll('dialog')){btn(d,'✕',()=>d.close()).className='close'}
icons()
const pinned=['deepseek-flash','deepseek-v4-flash','deepseek-v4-pro','kimi-k3.1-pro']
const levels={off:'快速',low:'轻度',high:'深度',max:'极致'},modes={auto:'自动联网',on:'联网开',off:'联网关'}
let cfg={model:pinned[1],web:'auto',effort:'high'},chats=[],chat={items:[]},files=[],controller,loading=0,local=true
if(location.hash.startsWith('#activate='))history.replaceState(null,'',location.pathname)
try{
 const old=JSON.parse(localStorage.hermesCfg||'{}')
 if(pinned.includes(old?.model))cfg.model=old.model
 if(Object.hasOwn(levels,old?.effort))cfg.effort=old.effort
 if(Object.hasOwn(modes,old?.web))cfg.web=old.web
 delete localStorage.hermesToken
 await set('hermesSafe',null)
 chats=await get('hermesChats')||[]
}catch{local=false}
const q=id('question'),log=$('article'),main=$('main'),hint=t=>id('hint').textContent=t||(local?'记录仅存于此浏览器 · 请核实重要信息':'浏览器存储不可用 · 记录仅本次有效'),show=s=>{$('dialog[open]')?.close();id(s).showModal()},bottom=()=>main.scrollTop=main.scrollHeight
function sync(){try{localStorage.hermesCfg=JSON.stringify(cfg)}catch{}id('modelName').textContent=cfg.model;id('level').textContent=levels[cfg.effort];id('webLabel').textContent=modes[cfg.web];id('online').classList.toggle('active',cfg.web!=='off');hint()}
sync()
function choose(){const p=id('list');p.replaceChildren();for(const m of pinned){let b=btn(p,m,()=>{cfg.model=m;sync();id('chooser').close()});b.setAttribute('aria-pressed',String(m===cfg.model))}show('chooser')}
click('models',choose)
function controls(idBtn,name,k,opts,desc){click(idBtn,()=>{
 const p=id(name+'Choices');p.replaceChildren()
 Object.entries(opts).forEach(([v,t],i)=>{const b=btn(p,'',()=>{cfg[k]=v;sync();id(name+'Panel').close()});el('strong',b,t);el('span',b,desc[i]);b.setAttribute('aria-pressed',String(cfg[k]===v))});show(name+'Panel')
})}
controls('online','web','web',modes,['时效问题或明确要求时搜索','每次提问都搜索','只使用模型和对话内容'])
controls('effort','think','effort',levels,['关闭思考，直接回答','简单分析','适合复杂问题','最高强度，适合难题'])
function keywords(text){
 if(cfg.web==='off'||!text.trim())return ''
 if(cfg.web==='auto'&&!/(搜索|联网|上网|查一?下|查查|查找|新闻|最近|最新|近况|现价|今天|今日|昨天|明天|近期|实时|目前|现在|当下|行情|天气|股价|汇率|今年|本周|本月|刚刚|最新消息|current|today|latest|news|search)/i.test(text))return ''
 return Array.from(text.replace(/https?:\/\/\S+|[\w.+-]+@[\w.-]+|sk-[a-zA-Z0-9_-]+|\d{8,}/g,' ').replace(/请你|请帮我|帮我|给我|请|联网|上网|搜索一下|搜索|查一?下|查找|查查|告诉我|有哪些|是什么|怎么样|如何了|吗|呢|[，。？！：、?!]/g,' ').replace(/\s+/g,' ').trim()).slice(0,90).join('')
}
function references(d,m){
 if(!m.sources?.length)return
 let box=el('details',d);box.className='refs';el('summary',box,'联网来源 · '+m.sources.length+' 条 · '+m.query)
 m.sources.forEach((r,i)=>{if(!/^https?:\/\//i.test(r.url))return;let a=el('a',box,'['+(i+1)+'] '+r.title);a.href=r.url;a.target='_blank';a.rel='noopener noreferrer';el('small',a,[r.source,new URL(r.url).hostname,r.date&&new Date(r.date).toLocaleDateString()].filter(Boolean).join(' · '))})
}
click('settings',()=>show('info'))
click('manage',()=>id('historyBtn').click())
async function api(path,opts){
 const r=await fetch('https://aimashi-chat-service.steadythrush2.chatgpt.site/chat',{...opts,credentials:'omit',redirect:'error',referrerPolicy:'origin'})
 if(!r.ok)throw Error(({424:'未检索到资料，请换关键词或关闭联网后再试',400:'当前模型无法处理此内容，图片请尝试 Kimi',413:'附件或上下文过大，请新建对话或减少附件',429:'服务商暂时繁忙，请稍后重试',403:'当前网络访问受限，请换个网络重试'})[r.status]||'服务暂不可用，请稍后再试')
 return r
}
function persist(){set('hermesChats',chats).catch(()=>alert('浏览器保存失败，请及时导出重要回复'))}
function openChat(c={items:[]}){if(controller)return hint('请先停止生成');chat=c;files=[];q.value='';q.style.height='auto';chips();id('history').close();draw()}
click('fresh',()=>openChat());click('historyBtn',()=>{let h=id('records');h.replaceChildren();if(!chats.length)el('p',h,'还没有对话');for(let c of chats){let row=el('div',h);row.className='row';el('span',btn(row,'',()=>openChat(c)),c.items[0].text.slice(0,36));btn(row,'删除',()=>{if(controller||!confirm('删除这条对话？'))return;chats=chats.filter(x=>x!==c);persist();row.remove();if(c===chat)openChat()})}show('history')})
click('clear',()=>{if(!controller&&confirm('永久清空本机全部对话？')){chats=[];persist();openChat()}})
function chips(){let c=id('chips');c.replaceChildren();files.forEach((f,i)=>btn(c,f.name+' ×',()=>{files.splice(i,1);chips()}))}
for(let b of document.querySelectorAll('[data-input],[data-task]'))b.onclick=()=>{if(b.dataset.task)q.value=b.dataset.task;if(b.dataset.input)id(b.dataset.input).click();else q.focus()}
for(let input of [id('files'),id('camera')])input.onchange=async()=>{let a=[...input.files];input.value='';loading++;hint('正在解析附件…');try{for(let f of a){if(files.length>=5||f.size>20*1024*1024)throw Error('最多 5 个附件，单个限 20 MB');files.push(await (await import('./files.js')).read(f));chips()}}catch(e){alert('附件读取失败：'+e.message)}finally{loading--;hint()}}
function render(n,t){n.innerHTML=clean.sanitize(marked.parse(t,{breaks:true}),{ALLOWED_TAGS:'p br ul li ol strong em pre code table thead tbody tr td th h1 h2 h3 h4 blockquote hr del'.split(' '),ALLOWED_ATTR:[]})}
function draw(){id('welcome').hidden=!!chat.items.length;log.replaceChildren()
for(let m of chat.items){let d=el('div',log);if(m.role==='user'){d.className='user';d.textContent=m.text;for(let f of m.files)if(f.img)el('img',d).src=f.img;else el('div',d,'▤ '+f.name)}
else{d.className='bot';el('b',d,'爱马仕 · '+m.model+(m.effort?' · '+levels[m.effort]:''));let n=el('div',d);n.className='answer';render(n,m.text);references(d,m);let a=el('div',d);a.className='actions';btn(a,'复制',async()=>{try{await navigator.clipboard.writeText(m.text);hint('已复制')}catch{prompt('复制回复',m.text)}});for(let t of ['Word','Excel','PDF'])btn(a,t,async()=>{try{hint('生成中…');await (await import('./files.js')).output(t,n);hint()}catch(e){alert(e.message)}})}}
bottom()}
function message(m){if(m.role==='assistant')return {role:m.role,content:m.text};let text=m.text+m.files.filter(f=>f.text).map(f=>'\n附件 '+f.name+'\n'+f.text).join(''),pics=m.files.filter(f=>f.img).map(f=>({type:'image_url',image_url:{url:f.img}}));return {role:'user',content:pics.length?[{type:'text',text},...pics]:text}}
async function send(){
if(controller)return controller.abort()
if(loading)return hint('请等待附件解析')

if(!cfg.model)return choose()
if(!q.value.trim()&&!files.length)return q.focus()
let user={role:'user',text:q.value.trim()||'请分析附件',files},answer={role:'assistant',text:'',model:cfg.model,query:keywords(q.value),effort:cfg.effort}
chat.items.push(user);q.value='';q.style.height='auto';q.blur();files=[];chips();draw();let pending=el('div',log,answer.query?'正在联网搜索 · '+answer.query:'正在思考…');pending.className='bot';bottom()
controller=new AbortController();id('send').textContent='停止';let timer=setTimeout(()=>controller?.abort(),240000)
try{
let messages=chat.items.slice(-13).map(message)
function fits(ms){let chars=0,pics=0;for(let m of ms){if(typeof m.content==='string')chars+=m.content.length;else for(let x of m.content){if(x.type==='text')chars+=x.text.length;else pics++}}return chars<=60000&&pics<=5&&new Blob([JSON.stringify(ms)]).size<9900000}
while(messages.length>1&&!fits(messages))messages.splice(0,2)
if(!fits(messages))throw Error('本次附件过大，请减少文件后再发')
let r=await api('/chat/completions',{method:'POST',signal:controller.signal,headers:{'Content-Type':'text/plain'},body:JSON.stringify({messages,model:answer.model,query:answer.query,effort:answer.effort,stream:true})})
if(r.headers.get('content-type')?.includes('json'))answer.text=(await r.json()).choices?.[0]?.message?.content
else await readSSE(r,data=>{if(data.sources){answer.sources=data.sources;pending.textContent='已检索 '+data.sources.length+' 条资料，正在整理…';return}if(data.error)throw Error('模型响应异常');answer.text+=data.choices?.[0]?.delta?.content||'';let follow=main.scrollHeight-main.scrollTop-main.clientHeight<100;pending.textContent=answer.text||(answer.sources?'已检索 '+answer.sources.length+' 条资料，正在整理…':'正在思考…');if(follow)bottom()},controller.signal)
if(answer.query&&!answer.sources){answer.text='';throw Error('联网检索未成功，请重试')}
if(!answer.text)throw Error('模型未返回文本，请更换聊天模型')
hint()
}catch(e){hint(controller.signal.aborted?'已停止或请求超时':e instanceof TypeError?'网络连接失败，请切换网络或在 Safari 中重试':e.message);if(answer.text)answer.text+='\n\n[回复中断]'}
finally{clearTimeout(timer);controller=null;id('send').innerHTML='<i data-lucide="send-horizontal"></i>';icons();if(answer.text){chat.items.push(answer);chats=[chat,...chats.filter(x=>x!==chat)];persist()}else{chat.items.pop();files=user.files;q.value=user.text;chips()}draw()}}
click('send',send);q.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&matchMedia('(pointer:fine)').matches){e.preventDefault();send()}};q.oninput=()=>{q.style.height='auto';q.style.height=q.scrollHeight+'px'}

if(window.visualViewport){
 const view=window.visualViewport
 const resize=()=>{if($('dialog[open]')||view.scale>1.01)return
 document.body.style.height=Math.round(view.height)+'px'
 document.body.style.top=Math.round(view.offsetTop)+'px'
 if(document.activeElement===q)bottom()}
 for(const event of ['resize','scroll'])view.addEventListener(event,()=>requestAnimationFrame(resize))
 document.addEventListener('close',()=>setTimeout(resize,180),true)
 q.addEventListener('blur',()=>setTimeout(resize,300))
 resize()
}

