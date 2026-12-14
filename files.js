async function load(name,path){if(!window[name])await new Promise((ok,no)=>{let s=document.createElement('script');s.src=path;s.onload=ok;s.onerror=()=>no(Error('组件加载失败，请重试'));document.head.append(s)});return window[name]}
const excel=()=>load('ExcelJS','exceljs.min.js')
export async function read(f){
let name=f.name,text='',ext=name.split('.').pop().toLowerCase()
if(f.type.startsWith('image/')||/^(png|jpg|jpeg|webp|heic)$/.test(ext)){
let im=new Image();im.src=URL.createObjectURL(f);try{await im.decode();let c=document.createElement('canvas'),s=Math.min(1,1600/Math.max(im.width,im.height));c.width=im.width*s;c.height=im.height*s;let ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(im,0,0,c.width,c.height);return {name,img:c.toDataURL('image/jpeg',.85)}}finally{URL.revokeObjectURL(im.src)}}
if(ext==='docx')text=(await (await load('mammoth','mammoth.browser.min.js')).extractRawText({arrayBuffer:await f.arrayBuffer()})).value
else if(ext==='xlsx'){let w=new (await excel()).Workbook();await w.xlsx.load(await f.arrayBuffer());w.eachSheet(s=>{text+='\n'+s.name+'\n';s.eachRow(r=>{let cells=[];r.eachCell((c,i)=>cells[i-1]=c.text);text+=cells.join('\t')+'\n'})})}
else if(ext==='pdf'){let pdf=await import('./pdf.min.js');pdf.GlobalWorkerOptions.workerSrc='./pdf.worker.min.js';let doc=await pdf.getDocument({data:await f.arrayBuffer(),isEvalSupported:false}).promise;try{for(let i=1;i<=doc.numPages;i++)text+=(await (await doc.getPage(i)).getTextContent()).items.map(x=>x.str).join(' ')+'\n'}finally{await doc.destroy()}}
else if(['txt','md','csv'].includes(ext))text=await f.text()
else throw Error('支持图片、DOCX、XLSX、PDF、TXT、CSV 和 Markdown')
if(!text.trim())throw Error('没有可读文字，扫描件请转为图片上传')
if(text.length>40000){if(!confirm('文件较长，只发送前 4 万字？'))throw Error('已取消');text=text.slice(0,40000)}
return {name,text}}
async function pdfFile(text){
const {PDFDocument}=await load('PDFLib','pdf-lib.min.js'),doc=await PDFDocument.create(),c=document.createElement('canvas');c.width=1240;c.height=1754;let ctx=c.getContext('2d'),y
function start(){ctx.fillStyle='white';ctx.fillRect(0,0,1240,1754);ctx.fillStyle='#be4b10';ctx.font='bold 30px sans-serif';ctx.fillText('爱马仕    /    AI',90,100);ctx.fillStyle='#292420';ctx.font='28px sans-serif';y=180}
async function page(){let im=await doc.embedJpg(c.toDataURL('image/jpeg',.94));doc.addPage([595,842]).drawImage(im,{width:595,height:842});start()}
async function line(t){if(y>1660)await page();ctx.fillText(t,90,y);y+=46}
start();for(let t of text.split('\n')){let row='';for(let ch of t){if(ctx.measureText(row+ch).width>1060){await line(row);row=''}row+=ch}await line(row)}await page();return new Blob([await doc.save()],{type:'application/pdf'})}
export async function output(t,n,raw=false){
let text=n.innerText,blob,ext
if(t==='Word'){let d=await load('docx','docx.js');let children=[];for(let child of n.children){if(child.tagName==='TABLE')children.push(new d.Table({rows:Array.from(child.rows,r=>new d.TableRow({children:Array.from(r.cells,c=>new d.TableCell({children:[new d.Paragraph(c.innerText)]}))}))}));else for(let line of child.innerText.split('\n'))children.push(new d.Paragraph({text:line,heading:/^H[1-6]$/.test(child.tagName)?d.HeadingLevel.HEADING_2:undefined}))}blob=await d.Packer.toBlob(new d.Document({sections:[{children}]}));ext='docx'}
else if(t==='Excel'){let w=new (await excel()).Workbook();let tables=[...n.querySelectorAll('table')];function sheet(name,rows){let s=w.addWorksheet(name);s.addRows(rows.map((r,i)=>r.map(v=>i&&/^-?(?:0|[1-9]\d{0,12})(?:\.\d+)?$/.test(v)?Number(v):v)));s.views=[{state:'frozen',ySplit:1}];s.columns.forEach(c=>{c.width=rows[0].length===1?80:24;c.alignment={wrapText:true,vertical:'top'}});s.getRow(1).font={bold:true,color:{argb:'FFBB4811'}}}
tables.forEach((table,i)=>sheet('表格'+(i+1),Array.from(table.rows,r=>Array.from(r.cells,c=>c.innerText))));sheet('完整回复',text.split('\n').map(x=>x.split('\t')));blob=new Blob([await w.xlsx.writeBuffer()],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});ext='xlsx'}
else if(t==='PPT'){blob=await deck(n);ext='pptx'}else{blob=await pdfFile(text);ext='pdf'}
if(raw)return blob
let name='爱马仕-'+Date.now()+'.'+ext,file=new File([blob],name,{type:blob.type})
let d=document.createElement('dialog');document.body.append(d);let a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.textContent='下载 '+name;d.append(a)
if(navigator.canShare?.({files:[file]})){let b=document.createElement('button');b.textContent='分享或存储到文件';b.onclick=()=>navigator.share({files:[file]}).catch(()=>{});d.append(b)}
let p=document.createElement('p');p.textContent='微信若限制下载，请在 Safari 中使用。';d.append(p);let close=document.createElement('button');close.textContent='关闭';close.onclick=()=>d.close();d.append(close);d.onclose=()=>{setTimeout(()=>URL.revokeObjectURL(a.href),60000);d.remove()};d.showModal()}


async function deck(n){
 const P=await load('PptxGenJS','pptxgen.bundle.js'),ppt=new P()
 ppt.layout='LAYOUT_WIDE';ppt.author='爱马仕 AI';ppt.theme={headFontFace:'Microsoft YaHei',bodyFontFace:'Microsoft YaHei',lang:'zh-CN'}
 const blocks=[];let current
 const add=title=>{current={title,lines:[]};blocks.push(current)}
 for(let node of n.children){
 let t=node.innerText.trim();if(!t)continue
 if(/^H[12]$/.test(node.tagName)){add(t);continue}
 if(!current)add('内容摘要')
 for(let line of t.split(/\n+/)){let chars=Array.from(line.trim().replaceAll('\t','    '));while(chars.length)current.lines.push(chars.splice(0,64).join(''))}
 }
 if(!blocks.length)add(n.innerText.trim().slice(0,50)||'演示文稿')
 const pages=[]
 for(let b of blocks){let cover=blocks.length>1&&pages.length===0&&b.lines.length<=2
 do{pages.push({title:b.title,cover,lines:b.lines.splice(0,cover?2:5)});cover=false}while(b.lines.length)}
 ppt.title=pages[0].title
 pages.forEach(({title,lines,cover},idx)=>{
 const s=ppt.addSlide(),fg=cover?'FFFFFF':'35291F',accent=cover?'FFC798':'BA490B'
 s.background={color:cover?'813008':'FCFAF7'}
 function write(t,x,y,w,h,size,style={}){s.addText(t,{x,y,w,h,fontFace:'Microsoft YaHei',fontSize:size,margin:0,color:fg,fit:'shrink',valign:'middle',...style})}
 function bar(x,y,w,h,color){s.addShape(ppt.ShapeType.rect,{x,y,w,h,line:{transparency:100},fill:{color}})}
 bar(.78,.61,.5,.07,accent)
 write('爱马仕     /     AI',1.47,.43,6,.4,12,{color:accent,bold:true})
 write(String(idx+1).padStart(2,'0')+'   /   '+String(pages.length).padStart(2,'0'),10.6,.43,1.9,.4,12,{align:'right',color:accent})
 if(cover){
 write(title,.82,1.7,11.65,2.4,44,{bold:true})
 lines.forEach((line,i)=>write(line,.85,4.38+i*.95,11.5,.88,19,{color:'FFE5CD'}))
 bar(.85,6.84,11.6,.022,accent)
 }else{
 write(title,.8,1,11.7,1,30,{bold:true})
 const step=4.8/Math.max(3,lines.length)
 lines.forEach((line,i)=>{let y=2.12+i*step;bar(.82,y,11.6,.012,'E7D8CB');write(String(i+1).padStart(2,'0'),.84,y,.78,step,15,{bold:true,color:accent});write(line,1.64,y,10.72,step,line.length>34?17:21)})
 }
 })
 return new Blob([await ppt.write({outputType:'arraybuffer',compression:true})],{type:'application/vnd.openxmlformats-officedocument.presentationml.presentation'})
}
export async function illustration(raw){
 const xml=raw.match(/<svg\b[\s\S]*?<\/svg>/i)?.[0]
 if(!xml||xml.length>350000||/<!DOCTYPE|<!ENTITY/i.test(xml))throw Error('插图未完整生成，请重试或简化描述')
 const doc=new DOMParser().parseFromString(xml.replace(/&(?!#\d+;|#x[\da-f]+;|amp;|lt;|gt;|quot;|apos;)/gi,'&amp;'),'image/svg+xml')
 const root=doc.documentElement
 if(root.localName!=='svg'||doc.querySelector('parsererror'))throw Error('插画格式不完整，请重新生成')
 const allowed=new Set('svg g path rect circle ellipse line polyline polygon text tspan defs linearGradient radialGradient stop clipPath'.split(' '))
 const attrs=new Set('viewBox transform d x y x1 y1 x2 y2 cx cy r rx ry width height points fill stroke stroke-width stroke-linecap stroke-linejoin stroke-dasharray opacity stroke-opacity fill-opacity fill-rule font-size font-family font-weight text-anchor dominant-baseline letter-spacing offset stop-color stop-opacity gradientUnits gradientTransform id clip-path fx fy'.split(' '))
 if(doc.querySelectorAll('*').length>4000)throw Error('图形过于复杂，请简化描述')
 for(const e of [root,...root.querySelectorAll('*')]){
 if(!allowed.has(e.tagName)){e.remove();continue}
 for(const a of [...e.attributes])if(!attrs.has(a.name)||/[\\:]/.test(a.value)||(/url\s*\(/i.test(a.value)&&!/^url\(#[\w-]+\)$/.test(a.value)))e.removeAttributeNode(a)
 }
 root.setAttribute('xmlns','http://www.w3.org/2000/svg')
 if(!root.hasAttribute('viewBox'))root.setAttribute('viewBox','0 0 '+(parseFloat(root.getAttribute('width'))||1200)+' '+(parseFloat(root.getAttribute('height'))||900))
 let [,,w,h]=root.getAttribute('viewBox').trim().split(/[\s,]+/).map(Number)
 if(!(w>0&&h>0&&w/h>=.2&&w/h<=5))throw Error('图像尺寸异常，请重试')
 const c=document.createElement('canvas'),scale=1800/Math.max(w,h)
 c.width=Math.round(w*scale);c.height=Math.round(h*scale)
 root.setAttribute('width',c.width);root.setAttribute('height',c.height)
 const img=new Image(),url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(root)],{type:'image/svg+xml'}))
 try{img.src=url;await img.decode();c.getContext('2d').drawImage(img,0,0);return await new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('图片生成失败')),'image/png'))}finally{URL.revokeObjectURL(url)}
}
