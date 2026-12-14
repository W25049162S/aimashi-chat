import width from 'string-width'
function linesOf(node,depth=0){
 if(!['OL','UL'].includes(node.tagName))return node.innerText.trim().split(/\n+/)
 return Array.from(node.children).flatMap((li,i)=>{
 let sub=Array.from(li.children).filter(c=>['UL','OL'].includes(c.tagName))
 let copy=li.cloneNode(true);for(let e of copy.querySelectorAll('ul,ol'))e.remove()
 let label=node.tagName==='UL'?'• ':String(node.start+i)+'. '
 return ['    '.repeat(depth)+label+copy.textContent.trim(),...sub.flatMap(c=>linesOf(c,depth+1))]
 })
}
async function word(n){
 const d=await load('docx','docx.js'),children=[],ink='273D46',accent='B4491A'
 const run=(text,size=22,color=ink,bold=false)=>new d.TextRun({text,size,color,bold,font:{ascii:'Calibri',eastAsia:'微软雅黑',hAnsi:'Calibri'}})
 const para=(text,o={})=>new d.Paragraph({spacing:{before:80,after:135,line:355},children:[run(text)],...o})
 const rule={style:d.BorderStyle.SINGLE,color:'DB7337',size:10,space:8}
 for(let x of n.children){
 if(x.tagName==='TABLE'){
 let rows=Array.from(x.rows,r=>Array.from(r.cells,c=>c.innerText))
 let cols=Math.max(...rows.map(r=>r.length))
 let weights=Array.from({length:cols},(_,j)=>Math.min(34,Math.max(9,...rows.slice(0,100).map(r=>width(r[j]||'')))))
 let sizes=weights.map(v=>Math.floor(9300*v/weights.reduce((a,b)=>a+b)))
 children.push(new d.Table({width:{size:9300,type:d.WidthType.DXA},columnWidths:sizes,layout:d.TableLayoutType.FIXED,
 rows:rows.map((row,i)=>new d.TableRow({tableHeader:i===0,children:row.map((v,j)=>new d.TableCell({width:{size:sizes[j],type:d.WidthType.DXA},shading:{fill:i?(i%2?'F2F6F7':'FFFFFF'):ink},margins:{top:80,bottom:80,left:105,right:105},children:[para('',{spacing:{line:280,after:30},children:[run(v,20,i?ink:'FFFFFF',!i)]})]}))}))}))
 children.push(para(''));continue
 }
 let heading=/^H[1-6]$/.test(x.tagName),title=heading&&children.length===0
 for(let line of linesOf(x)){
 if(!line)continue
 if(heading)children.push(para('',{heading:title?d.HeadingLevel.TITLE:d.HeadingLevel.HEADING_2,keepNext:true,spacing:{before:title?130:230,after:title?340:140},...(title?{border:{bottom:rule}}:{}),children:[run(line,title?40:28,title?ink:accent,true)]}))
 else children.push(para(line,{widowControl:true,...(/^\s*(?:\d+\. |• )/.test(line)?{indent:{left:430,hanging:350}}:{})}))
 }
 }
 return d.Packer.toBlob(new d.Document({sections:[{properties:{page:{margin:{left:1250,right:1250,top:1280,bottom:1260}}},headers:{default:new d.Header({children:[para('',{children:[run('HERMÈS    /    AI',18,accent,true)]})]})},footers:{default:new d.Footer({children:[new d.Paragraph({alignment:d.AlignmentType.RIGHT,children:[new d.TextRun({children:[d.PageNumber.CURRENT],color:ink,size:18})]})]})},children}]}))
}
async function workbook(n,text){
 let w=new (await excel()).Workbook()
 function sheet(name,rows,table){
 const s=w.addWorksheet(name,{properties:{tabColor:{argb:'FFC95E24'}}})
 const numeric=/^-?(?:0|[1-9]\d{0,12})(?:\.\d+)?$/
 s.addRows(rows.map((r,i)=>r.map((v,j)=>table&&i&&!/编号|电话|编码|手机|代码|账号|证件/.test(rows[0][j]||'')&&numeric.test(v)?Number(v):v)))
 s.views=[{state:'frozen',ySplit:1,showGridLines:false}]
 if(table&&rows.length>1)s.autoFilter={from:{row:1,column:1},to:{row:rows.length,column:rows[0].length}}
 s.columns.forEach(c=>{let max=12;c.eachCell(x=>max=Math.max(max,Math.ceil(width(x.text)*1.15)+(x.row===1?9:6)));c.width=Math.min(table?46:94,max)})
 s.eachRow((row,i)=>{
 let lines=1
 row.eachCell({includeEmpty:true},(c,j)=>{
 const total=/^(总计|合计|小计)/.test(String(row.getCell(1).value))
 c.font={name:'微软雅黑',size:i===1?12:11,bold:i===1||total,color:{argb:i===1?'FFFFFFFF':total?'FF9E4018':'FF243D46'}}
 c.fill={type:'pattern',pattern:'solid',fgColor:{argb:i===1?'FF273D46':total?'FFFFEAD8':i%2?'FFFFFFFF':'FFF1F5F6'}}
 c.alignment={horizontal:typeof c.value==='number'?'right':'left',vertical:'middle',wrapText:true,indent:1}
 c.border={bottom:{style:i===1?'medium':'thin',color:{argb:i===1?'FFDC7030':'FFE1E8EA'}}}
 if(typeof c.value==='number')c.numFmt=Number.isInteger(c.value)?'#,##0':'#,##0.00####'
 lines=Math.max(lines,Math.ceil(width(c.text)/(s.getColumn(j).width-4)))
 })
 row.height=Math.min(405,Math.max(i===1?33:25,lines*17+9))
 })
 s.pageSetup={orientation:rows[0].length>5?'landscape':'portrait',fitToPage:true,fitToWidth:1,fitToHeight:0,printTitlesRow:'1:1'}
 }
 Array.from(n.querySelectorAll('table')).forEach((t,i)=>sheet('表格'+(i+1),Array.from(t.rows,r=>Array.from(r.cells,c=>c.innerText)),true))
 sheet('完整回复',text.split('\n').map(x=>x.split('\t')),false)
 return new Blob([await w.xlsx.writeBuffer()],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})
}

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
let text=Array.from(n.children).flatMap(x=>linesOf(x)).join('\n'),blob,ext
if(t==='Word'){blob=await word(n);ext='docx'}
else if(t==='Excel'){blob=await workbook(n,text);ext='xlsx'}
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
 for(let line of t.split(/\n+/)){let chars=Array.from(line.trim().replace(/^(?:\d+[.)、]|[•-])\s+/,'').replaceAll('\t','    '));while(chars.length)current.lines.push(chars.splice(0,64).join(''))}
 }
 if(!blocks.length)add(n.innerText.trim().slice(0,50)||'演示文稿')
 const pages=[]
 for(let b of blocks){let cover=blocks.length>1&&pages.length===0&&b.lines.length<=2
 do{pages.push({title:b.title,cover,lines:b.lines.splice(0,cover?2:5)});cover=false}while(b.lines.length)}
 ppt.title=pages[0].title
 pages.forEach(({title,lines,cover},idx)=>{
 const s=ppt.addSlide(),fg=cover?'FFFFFF':'35291F',accent=cover?'FFAC6F':'BA490B'
 s.background={color:cover?'203943':'FCFAF7'}
 function write(t,x,y,w,h,size,style={}){s.addText(t,{x,y,w,h,fontFace:'Microsoft YaHei',fontSize:size,margin:0,color:fg,fit:'shrink',valign:'middle',...style})}
 function bar(x,y,w,h,color){s.addShape(ppt.ShapeType.rect,{x,y,w,h,line:{transparency:100},fill:{color}})}
 bar(.78,.61,.5,.07,accent)
 write('爱马仕     /     AI',1.47,.43,6,.4,12,{color:accent,bold:true})
 write(String(idx+1).padStart(2,'0')+'   /   '+String(pages.length).padStart(2,'0'),10.6,.43,1.9,.4,12,{align:'right',color:accent})
 if(cover){
 bar(10.8,0,2.54,7.5,'2B4C55')
 bar(10.8,0,.08,7.5,'E57A36')
 for(let [x,y,size,color] of [[11.15,1.8,1.56,'E67932'],[11.55,3.59,.76,'EFB787'],[11.7,4.64,.45,'F9E8CF']])s.addShape(ppt.ShapeType.ellipse,{x,y,w:size,h:size,line:{transparency:100},fill:{color}})
 write(title,.82,1.7,9.45,2.4,40,{bold:true})
 lines.forEach((line,i)=>write(line,.85,4.38+i*.95,9.4,.88,19,{color:'FFE5CD'}))
 bar(.85,6.84,9.4,.022,accent)
 }else if(lines.length>=2&&lines.length<=3&&lines.every(t=>width(t)<=86)){
 write(title,.8,1,11.7,1,29,{bold:true})
 const gap=.25,w=(11.65-gap*(lines.length-1))/lines.length
 lines.forEach((t,i)=>{
 let x=.8+i*(w+gap)
 bar(x,2.42,w,4.25,i%2?'F6E9DC':'E6EEF0')
 bar(x,2.42,w,.055,i%2?'CF581F':'264D58')
 write(String(i+1).padStart(2,'0'),x+.25,2.76,w-.5,.62,24,{bold:true,color:accent})
 write(t,x+.25,3.58,w-.5,2.78,18,{valign:'top',color:'243E48'})
 })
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
