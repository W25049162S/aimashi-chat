import {readSSE} from './stream'
import {marked} from 'marked'
import clean from 'dompurify'
import {get,set} from 'idb-keyval'
import {createIcons,PanelLeft,ChevronDown,SquarePen,Settings2,ScanLine,Files,Table2,PenLine,Paperclip,Camera,SendHorizontal,X} from 'lucide'
const $=s=>document.querySelector(s),id=s=>$('#'+s),click=(s,f)=>id(s).onclick=f, el=(tag,parent,t='')=>{let n=document.createElement(tag);n.textContent=t;parent.append(n);return n},btn=(p,t,f)=>{let b=el('button',p,t);b.onclick=f;return b}
const icons=()=>createIcons({icons:{PanelLeft,ChevronDown,SquarePen,Settings2,ScanLine,Files,Table2,PenLine,Paperclip,Camera,SendHorizontal,X}})
for(let d of document.querySelectorAll('dialog')){btn(d,'✕',()=>d.close()).className='close'}
icons()
let cfg=JSON.parse(localStorage.hermesCfg||'{}'), key='', models=[], chats=await get('hermesChats')||[], chat={items:[]}, files=[],controller,loading=0
const pinned=['deepseek-flash','deepseek-v4-flash','deepseek-v4-pro','kimi-k3.1-pro']
const home='https://newapi.fundeai.cn/v1'
const subtle=crypto.subtle, bytes=new TextEncoder(), decode=a=>new TextDecoder().decode(a)
let remembered=false
async function remember(k){
 if(!k){await set('hermesSafe',null);remembered=false;delete localStorage.hermesToken;return}
 const device=await subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt'])
 const iv=crypto.getRandomValues(new Uint8Array(12))
 const sealed=await subtle.encrypt({name:'AES-GCM',iv,additionalData:bytes.encode(cfg.base)},device,bytes.encode(k))
 await set('hermesSafe',{device,iv,sealed});remembered=true;delete localStorage.hermesToken
}
const packet=location.hash.startsWith('#activate=')?location.hash.slice(10):''
if(packet)history.replaceState(null,'',location.pathname+location.search)
try{
 const safe=await get('hermesSafe')
 if(safe&&cfg.base){key=decode(await subtle.decrypt({name:'AES-GCM',iv:safe.iv,additionalData:bytes.encode(cfg.base)},safe.device,safe.sealed));remembered=true}
 else if(localStorage.hermesToken&&cfg.base){key=localStorage.hermesToken;await remember(key)}
}catch{key=''}
if(packet){
 let code
 while((code=prompt('爱马仕 · 请输入私人激活码，仅在自己的设备上使用'))){
 try{
 const a=Uint8Array.from(atob(packet.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
 const pass=await subtle.importKey('raw',bytes.encode(code.trim().toUpperCase()),'PBKDF2',false,['deriveKey'])
 const wrapping=await subtle.deriveKey({name:'PBKDF2',salt:a.slice(0,16),iterations:600000,hash:'SHA-256'},pass,{name:'AES-GCM',length:256},false,['decrypt'])
 const imported=decode(await subtle.decrypt({name:'AES-GCM',iv:a.slice(16,28),additionalData:bytes.encode(home)},wrapping,a.slice(28)))
 cfg={base:home,model:pinned[1]};key=imported
 try{await remember(key)}catch{alert('此浏览器无法持久保存，仅本次有效')}
 break
 }catch{alert('激活码错误或二维码不完整')}
 }
}
const q=id('question'),log=$('article'), main=$('main'), hint=t=>id('hint').textContent=t||(key?'对话保存在本浏览器 · 请核实重要信息':'点击右上角设置，连接你的模型'), show=s=>{$('dialog[open]')?.close();id(s).showModal()}, bottom=()=>main.scrollTop=main.scrollHeight
function sync(){localStorage.hermesCfg=JSON.stringify(cfg);id('modelName').textContent=cfg.model||'选择模型';hint()}
sync()
function configure(){id('base').value=cfg.base||'https://newapi.fundeai.cn/v1';id('key').value=key;id('model').value=cfg.model||'kimi-k3.1-pro';id('keep').checked=remembered;show('config')}
click('settings',configure);click('setup',configure)
click('forget',async()=>{await remember('');cfg={};key='';models=[];delete localStorage.hermesToken;sync();id('config').close();id('key').value=''})
click('save',async()=>{try{let url=new URL(id('base').value.trim());if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash)throw Error();let k=id('key').value.trim();if(!k)return alert('请填写密钥');cfg={base:url.href.replace(/\/+$/,''),model:id('model').value.trim()};key=k;models=[];try{await remember(id('keep').checked?k:'')}catch{alert('本机保存失败，仅本次有效')};sync();choose()}catch{alert('请输入正确的 HTTPS 基址')}})
async function api(path,opts={}){
let r=await fetch(cfg.base+path,{...opts,redirect:'error',credentials:'omit',headers:{Authorization:'Bearer '+key,...opts.headers}})
if(!r.ok)throw Error(({401:'密钥无效，请在设置中检查',403:'没有权限使用此接口',429:'请求过多或额度不足',400:'请求被拒绝，请检查模型是否支持图片或缩短内容',404:'请检查基址和模型 ID'})[r.status]||'接口错误 '+r.status)
return r}
function list(){let s=id('search').value.trim(),p=id('list');p.replaceChildren();let all=[...new Set([s,...pinned,cfg.model,...models].filter(Boolean))].filter(x=>x.toLowerCase().includes(s.toLowerCase()))
for(let m of all)btn(p,(m===cfg.model?'✓ ':'')+m,()=>{cfg.model=m;sync();id('chooser').close()})}
async function choose(){show('chooser');id('search').value='';list();if(!key){id('status').textContent='选择常用模型后，请在连接设置中填写密钥';return}let c=cfg;id('status').textContent='正在读取模型列表…';try{let data=await (await api('/models',{signal:AbortSignal.timeout(15000)})).json();if(c!==cfg)return;models=data.data.map(x=>x.id).filter(x=>typeof x==='string');id('status').textContent=models.length+' 个模型 · 常用模型已置顶';list()}catch(e){id('status').textContent=e.message+'，可手动输入模型 ID'}}
id('search').oninput=list;click('models',choose);click('refresh',choose)
function persist(){set('hermesChats',chats).catch(()=>alert('浏览器保存失败，请及时导出重要回复'))}
function openChat(c={items:[]}){if(controller)return hint('请先停止生成');chat=c;files=[];q.value='';chips();id('history').close();draw()}
click('fresh',()=>openChat());click('historyBtn',()=>{let h=id('records');h.replaceChildren();if(!chats.length)el('p',h,'还没有对话');for(let c of chats){let row=el('div',h);row.className='row';el('span',btn(row,'',()=>openChat(c)),c.items[0].text.slice(0,36));btn(row,'删除',()=>{if(controller||!confirm('删除这条对话？'))return;chats=chats.filter(x=>x!==c);persist();row.remove();if(c===chat)openChat()})}show('history')})
click('clear',()=>{if(!controller&&confirm('永久清空本机全部对话？')){chats=[];persist();openChat()}})
function chips(){let c=id('chips');c.replaceChildren();files.forEach((f,i)=>btn(c,f.name+' ×',()=>{files.splice(i,1);chips()}))}
for(let b of document.querySelectorAll('[data-input],[data-task]'))b.onclick=()=>{if(b.dataset.task)q.value=b.dataset.task;if(b.dataset.input)id(b.dataset.input).click();else q.focus()}
for(let input of [id('files'),id('camera')])input.onchange=async()=>{let a=[...input.files];input.value='';loading++;hint('正在解析附件…');try{for(let f of a){if(files.length>=5||f.size>20*1024*1024)throw Error('最多 5 个附件，单个限 20 MB');files.push(await (await import('./files.js')).read(f));chips()}}catch(e){alert('附件读取失败：'+e.message)}finally{loading--;hint()}}
function render(n,t){n.innerHTML=clean.sanitize(marked.parse(t,{breaks:true}),{ALLOWED_TAGS:'p br ul li ol strong em pre code table thead tbody tr td th h1 h2 h3 h4 blockquote hr del'.split(' '),ALLOWED_ATTR:[]})}
function draw(){id('welcome').hidden=!!chat.items.length;log.replaceChildren()
for(let m of chat.items){let d=el('div',log);if(m.role==='user'){d.className='user';d.textContent=m.text;for(let f of m.files)if(f.img)el('img',d).src=f.img;else el('div',d,'▤ '+f.name)}
else{d.className='bot';el('b',d,'爱马仕 · '+m.model);let n=el('div',d);n.className='answer';render(n,m.text);let a=el('div',d);a.className='actions';btn(a,'复制',async()=>{try{await navigator.clipboard.writeText(m.text);hint('已复制')}catch{prompt('复制回复',m.text)}});for(let t of ['Word','Excel','PDF'])btn(a,t,async()=>{try{hint('生成中…');await (await import('./files.js')).output(t,n);hint()}catch(e){alert(e.message)}})}}
bottom()}
function message(m){if(m.role==='assistant')return {role:m.role,content:m.text};let text=m.text+m.files.filter(f=>f.text).map(f=>'\n附件 '+f.name+'\n'+f.text).join(''),pics=m.files.filter(f=>f.img).map(f=>({type:'image_url',image_url:{url:f.img}}));return {role:'user',content:pics.length?[{type:'text',text},...pics]:text}}
async function send(){
if(controller)return controller.abort()
if(loading)return hint('请等待附件解析')
if(!key)return configure()
if(!cfg.model)return choose()
if(!q.value.trim()&&!files.length)return q.focus()
let user={role:'user',text:q.value.trim()||'请分析附件',files},answer={role:'assistant',text:'',model:cfg.model}
chat.items.push(user);q.value='';files=[];chips();draw();let pending=el('div',log,'正在思考…');pending.className='bot';bottom()
controller=new AbortController();id('send').textContent='停止';let timer=setTimeout(()=>controller?.abort(),240000)
try{
let messages=chat.items.slice(-13).map(message)
let r=await api('/chat/completions',{method:'POST',signal:controller.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({messages,model:answer.model,stream:true})})
if(r.headers.get('content-type')?.includes('json'))answer.text=(await r.json()).choices?.[0]?.message?.content
else await readSSE(r,data=>{if(data.error)throw Error('模型响应异常');answer.text+=data.choices?.[0]?.delta?.content||'';let follow=main.scrollHeight-main.scrollTop-main.clientHeight<100;pending.textContent=answer.text||'正在思考…';if(follow)bottom()},controller.signal)
if(!answer.text)throw Error('模型未返回文本，请更换聊天模型')
hint()
}catch(e){hint(controller.signal.aborted?'已停止或请求超时':e instanceof TypeError?'连接失败，请检查网络、基址及跨域权限':e.message);if(answer.text)answer.text+='\n\n[回复中断]'}
finally{clearTimeout(timer);controller=null;id('send').innerHTML='<i data-lucide="send-horizontal"></i>';icons();if(answer.text){chat.items.push(answer);chats=[chat,...chats.filter(x=>x!==chat)];persist()}else{chat.items.pop();files=user.files;q.value=user.text;chips()}draw()}}
click('send',send);q.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&matchMedia('(pointer:fine)').matches){e.preventDefault();send()}};q.oninput=()=>{q.style.height='auto';q.style.height=q.scrollHeight+'px'}
