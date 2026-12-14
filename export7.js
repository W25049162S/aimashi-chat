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
 const d=await load('docx','docx.js'),children=[],ink=n.project?.palette[1]||'273D46',accent=n.project?.palette[2]||'B4491A'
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
 if(n.project?.f){children.push(para('',{children:[run('经营假设与测算',28,accent,true)]}))
 const f=n.project.f;children.push(para('首年销量 '+f.volume+' 件，单价 '+f.price+' 元，单位变动成本 '+f.cost+' 元，年固定成本 '+f.fixed+' 元，销量年增长 '+f.growth+'%。以下为用户假设推算，不代表实际业绩。'))
 f.rows.forEach(([vol,rev,profit],i)=>children.push(para('第 '+(i+1)+' 年    销量 '+vol+' 件    收入 '+rev.toFixed(2)+' 元    简化经营结余 '+profit.toFixed(2)+' 元')))}
 if(n.project?.refs.length){children.push(para('',{children:[run('资料索引',28,accent,true)]}));n.project.refs.forEach((r,i)=>children.push(para('',{children:[run('〔资料'+(i+1)+'〕'+r.title+'  ',20),new d.ExternalHyperlink({link:r.url,children:[run('查看原文',20,accent)]})]})))}
 return d.Packer.toBlob(new d.Document({sections:[{properties:{page:{margin:{left:1250,right:1250,top:1280,bottom:1260}}},headers:{default:new d.Header({children:[para('',{children:[run('HERMÈS    /    AI',18,accent,true)]})]})},footers:{default:new d.Footer({children:[new d.Paragraph({alignment:d.AlignmentType.RIGHT,children:[new d.TextRun({children:[d.PageNumber.CURRENT],color:ink,size:18})]})]})},children}]}))
}
async function workbook(n,text){
 let w=new (await excel()).Workbook();if(n.project)financial(w,n.project)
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
 if(n.project&&studioSlides(ppt,n,n.project))return new Blob([await ppt.write({outputType:'arraybuffer',compression:true})],{type:'application/vnd.openxmlformats-officedocument.presentationml.presentation'})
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

function financial(w,p){
 const f=p.f,ink=p.palette[1],accent=p.palette[2]
 if(f){
 const s=w.addWorksheet('三年测算',{properties:{tabColor:{argb:'FF'+accent}}})
 s.columns=[{width:30},{width:21},{width:21},{width:21},{width:45}]
 const labels=['年度经营测算','销量年增速','销量（件）','单价（元）','单位变动成本（元）','固定成本（元）','收入（元）','变动成本（元）','贡献毛益（元）','简化经营结余（元）','盈亏平衡销量（件）']
 const notes=['蓝色为可编辑假设','首年为基准年','逐年取整','默认不变','默认不变','默认不变','销量 × 单价','销量 × 单位变动成本','收入扣除变动成本','未计税费、融资及其他损益','按单位贡献向上取整']
 const base=[null,0,f.volume,f.price,f.cost,f.fixed]
 const F=(formula,result)=>({formula,result})
 labels.forEach((label,i)=>{
 let values=[label]
 for(let j=0;j<3;j++){
 const col='BCD'[j],pre='ABC'[j],v=f.rows[j][0],margin=f.price-f.cost
 let val
 if(!i)val='第'+(j+1)+'年'
 else if(i===1)val=j?f.growth/100:'—'
 else if(i===2)val=j?F('ROUND('+pre+'3*(1+'+col+'2),0)',v):v
 else if(i<6)val=j?F(pre+(i+1),base[i]):base[i]
 else if(i===6)val=F(col+'3*'+col+'4',v*f.price)
 else if(i===7)val=F(col+'3*'+col+'5',v*f.cost)
 else if(i===8)val=F(col+'7-'+col+'8',v*margin)
 else if(i===9)val=F(col+'9-'+col+'6',v*margin-f.fixed)
 else val=F('IF('+col+'4>'+col+'5,ROUNDUP('+col+'6/('+col+'4-'+col+'5),0),"不可达")',margin>0?Math.ceil(f.fixed/margin):'不可达')
 values.push(val)
 }
 values.push(notes[i]);let r=s.addRow(values);r.height=i?30:40
 r.eachCell((cell,j)=>{
 let input=j===2&&i>=2&&i<=5||i===1&&j>2&&j<5
 cell.font={name:'微软雅黑',size:11,bold:!i||i===9,color:{argb:'FF'+(!i?'FFFFFF':input?'155BB3':i===9?accent:ink)}}
 cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF'+(!i?ink:input?'EAF4FF':i===9?'F6EDE0':i%2?'F1F5F6':'FFFFFF')}}
 cell.alignment={vertical:'middle',horizontal:j===1||j===5?'left':'right',indent:1}
 if(j>1&&j<5)cell.numFmt=i===1?'0.0%':i===2||i===10?'#,##0':'#,##0.00;[Red](#,##0.00);0.00'
 })
 })
 s.views=[{state:'frozen',xSplit:1,ySplit:1,showGridLines:false}]
 s.pageSetup={orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:1}
 w.calcProperties.fullCalcOnLoad=true
 }
 if(p.refs.length){
 let s=w.addWorksheet('资料索引');s.columns=[{width:14},{width:75},{width:45}]
 s.addRow(['编号','标题或数据','原始链接'])
 p.refs.forEach((r,i)=>s.addRow([i+1,r.title,{text:'查看原文',hyperlink:r.url}]))
 s.eachRow((r,i)=>{r.height=52;r.alignment={wrapText:true,vertical:'middle'};r.font={name:'微软雅黑',bold:i===1,color:{argb:'FF'+ink}}})
 }
}
function studioSlides(ppt,n,p){
 const [,ink,accent]=p.palette,paper='FBF9F4',font='Microsoft YaHei'
 const sections=[];let unit
 for(let x of n.children){
 if(x.tagName==='H2'||x.tagName==='H3'){unit={name:x.textContent,points:[],note:[]};sections.push(unit)}
 else if(unit&&['UL','OL'].includes(x.tagName))unit.points.push(...Array.from(x.children,c=>c.innerText.trim()))
 else if(unit&&x.tagName!=='TABLE')unit.note.push(x.innerText.trim())
 }
 if(!sections.length)return false
 ppt.title=p.title
 let page=0
 function start(dark=false){
 let slide=ppt.addSlide();page++
 slide.background={color:dark?ink:paper}
 function text(t,x,y,w,h,size,color=dark?paper:ink,bold=false,more={}){slide.addText(String(t),{x,y,w,h,fontFace:font,fontSize:size,bold,color,margin:0,fit:'shrink',valign:'middle',...more})}
 function rect(x,y,w,h,color){slide.addShape(ppt.ShapeType.rect,{x,y,w,h,fill:{color},line:{transparency:100}})}
 rect(.78,.62,.58,.055,accent);text(p.title,1.55,.44,8.8,.38,11,undefined,true)
 text('HERMÈS    /    '+String(page).padStart(2,'0'),10.3,.44,2.2,.38,11,undefined,true,{align:'right'})
 return {slide,text,rect}
 }
 {
 const {text,rect}=start(true)
 for(let i=0;i<15;i++){let t=i/14;rect(8.2+i*.296,1.5+1.17*Math.sin(t*3.14),.19,5.1-1.17*Math.sin(t*3.14),i%4===0?paper:accent)}
 text(p.title,.79,1.96,7.08,2.15,42,paper,true)
 text(n.querySelector('p')?.innerText.slice(0,95).replace(/[。.!！]$/,'')||'商业提案',.83,4.34,6.9,1.55,18,paper)
 rect(.8,6.55,6.55,.045,accent)
 }
 sections.forEach(({name,points,note},i)=>{
 let dark=i%4===2,{slide,text,rect}=start(dark)
 const items=(points.length?points:note.join('').split(/[。；]/).filter(Boolean)).slice(0,4)
 const lead=note.join('').split(/[。！？]/)[0]
 text(name,.76,1.12,11.85,1.14,31,undefined,true)
 slide.addNotes([...note,...points].join('\n'))
 if(i%4===3&&items.length===3){
 const w=3.95
 if(lead)text(lead.slice(0,75),.8,2.42,11.75,.85,17)
 rect(1,4.02,10.9,.018,ink)
 items.forEach((t,j)=>{let x=.86+j*w;slide.addShape(ppt.ShapeType.ellipse,{x,y:3.83,w:.4,h:.4,fill:{color:accent},line:{transparency:100}})
 text('0'+(j+1),x,4.48,w-.5,.6,19,accent,true)
 text(t,x,5.19,w-.38,1.55,18,ink,true,{valign:'top'})})
 }else if(i%2===0&&lead){
 rect(.8,2.7,4.24,3.95,dark?paper:ink)
 text(lead.slice(0,80),1.12,3,3.58,3.24,20,dark?ink:paper,true)
 let step=4/Math.max(1,items.length)
 items.forEach((t,j)=>{let y=2.68+j*step;rect(5.52,y,6.93,.015,accent);text('0'+(j+1),5.55,y,.7,step,15,dark?paper:accent,true);text(t,6.29,y,6.12,step,17)})
 }else{
 if(lead)text(lead.slice(0,88),.8,2.36,11.7,1,17)
 let w=11.9/Math.max(1,items.length)
 items.forEach((t,j)=>{let x=.8+j*w;rect(x,3.84,w-.32,.05,accent);text('0'+(j+1),x,4.03,w-.4,.7,23,dark?paper:accent,true);text(t,x,4.98,w-.35,1.6,17,undefined,true,{valign:'top'})})
 }
 })
 if(p.f){
 const {text:metric,rect:block}=start(true),f=p.f
 metric('首年经营假设',.8,1.1,11.4,1,32,paper,true)
 const margin=f.price-f.cost
 const nums=[['每件贡献',(margin).toLocaleString()+' 元'],['年固定成本',(f.fixed/10000).toLocaleString(undefined,{maximumFractionDigits:6})+' 万元'],['盈亏平衡销量',margin>0?Math.ceil(f.fixed/margin).toLocaleString()+' 件':'不可达']]
 nums.forEach(([label,value],i)=>{let x=.82+3.95*i;block(x,3.04,3.54,.04,accent);metric(label,x,3.33,3.5,.64,16,paper);metric(value,x,4.07,3.55,1,27,paper,true)})
 metric('按单价 '+f.price+' 元、单位变动成本 '+f.cost+' 元推算。未计税费、融资及其他损益。',.83,6.39,11.55,.55,14,paper)
 let {slide,text}=start(),labels=['第 1 年','第 2 年','第 3 年']
 text('收入与经营结余测算',.8,1.03,11.6,.8,30,ink,true)
 slide.addChart(ppt.ChartType.bar,['收入','经营结余'].map((name,j)=>({name,labels,values:p.f.rows.map(r=>+r[j+1].toFixed(2))})),{x:.75,y:2,w:11.82,h:4.47,barDir:'col',barGrouping:'clustered',chartColors:[ink,accent],showLegend:true,legendPos:'b',showValue:true,dataLabelPosition:'outEnd',dataLabelFormatCode:'#,##0',valAxisLabelFormatCode:'#,##0',valGridLine:{color:'D8DED9',size:.6},catAxisLabelFontFace:font,valAxisLabelFontFace:font,showCatName:false})
 text('单位：元。按输入假设测算，经营结余为收入扣除变动及固定成本，未计税费和融资。',.85,6.7,11.6,.4,12)
 }
 if(p.refs.length){
 const {text,rect}=start()
 text('数据与研究线索',.8,1,11,.9,29,ink,true)
 text('点击标题查看原始资料。宏观数据仅作背景，研究题录不代表已验证的结论。',.8,6.78,11.7,.44,12)
 p.refs.forEach((r,i)=>{rect(.8,2.2+i*1.13,11.6,.015,accent);text('0'+(i+1),.8,2.2+i*1.13,.8,1,15,accent,true);text(r.title,1.64,2.2+i*1.13,10.7,1,14,ink,false,{hyperlink:{url:r.url}})})
 }
 return true
}
