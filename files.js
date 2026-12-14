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
export async function output(t,n){
let text=n.innerText,blob,ext
if(t==='Word'){let d=await load('docx','docx.js');let children=[];for(let child of n.children){if(child.tagName==='TABLE')children.push(new d.Table({rows:Array.from(child.rows,r=>new d.TableRow({children:Array.from(r.cells,c=>new d.TableCell({children:[new d.Paragraph(c.innerText)]}))}))}));else for(let line of child.innerText.split('\n'))children.push(new d.Paragraph({text:line,heading:/^H[1-6]$/.test(child.tagName)?d.HeadingLevel.HEADING_2:undefined}))}blob=await d.Packer.toBlob(new d.Document({sections:[{children}]}));ext='docx'}
else if(t==='Excel'){let w=new (await excel()).Workbook();let tables=[...n.querySelectorAll('table')];function sheet(name,rows){let s=w.addWorksheet(name);s.addRows(rows);s.columns.forEach(c=>{c.width=rows[0].length===1?80:24;c.alignment={wrapText:true,vertical:'top'}});s.getRow(1).font={bold:true,color:{argb:'FFBB4811'}}}
tables.forEach((table,i)=>sheet('表格'+(i+1),Array.from(table.rows,r=>Array.from(r.cells,c=>c.innerText))));sheet('完整回复',text.split('\n').map(x=>x.split('\t')));blob=new Blob([await w.xlsx.writeBuffer()],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});ext='xlsx'}
else{blob=await pdfFile(text);ext='pdf'}
let name='爱马仕-'+Date.now()+'.'+ext,file=new File([blob],name,{type:blob.type})
let d=document.createElement('dialog');document.body.append(d);let a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.textContent='下载 '+name;d.append(a)
if(navigator.canShare?.({files:[file]})){let b=document.createElement('button');b.textContent='分享或存储到文件';b.onclick=()=>navigator.share({files:[file]}).catch(()=>{});d.append(b)}
let p=document.createElement('p');p.textContent='微信若限制下载，请在 Safari 中使用。';d.append(p);let close=document.createElement('button');close.textContent='关闭';close.onclick=()=>d.close();d.append(close);d.onclose=()=>{setTimeout(()=>URL.revokeObjectURL(a.href),60000);d.remove()};d.showModal()}

