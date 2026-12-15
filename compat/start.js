async function loadWeChatHistory(set,get) {
  let timer
  try {
    return await Promise.race([
      set('hermesSafe',null).then(()=>get('hermesChats')),
      new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('storage timeout')),2500)})
    ])
  } finally { clearTimeout(timer) }
}
if (!Element.prototype.replaceChildren) {
  Element.prototype.replaceChildren=function(...items) {
    this.textContent=''
    this.append(...items)
  }
}
if (!Promise.allSettled) Promise.allSettled=items=>Promise.all(Array.from(items,
  p=>Promise.resolve(p).then(value=>({status:'fulfilled',value}),reason=>({status:'rejected',reason}))))
for(const modal of document.querySelectorAll('dialog')) {
  if(typeof modal.showModal==='function')continue
  modal.showModal=function(){this.setAttribute('open','');document.body.classList.add('modal-open')}
  modal.close=function(){
    if(!this.hasAttribute('open'))return
    this.removeAttribute('open')
    document.body.classList.remove('modal-open')
    this.dispatchEvent(new Event('close'))
  }
}
const resizeWeChat=()=>{
  const view=window.visualViewport
  if(view && view.scale>1.02)return
  document.documentElement.style.setProperty('--wx-height',Math.round(view?view.height:innerHeight)+'px')
}
for(const name of ['pageshow','resize','orientationchange','focusin','focusout']){
  window.addEventListener(name,()=>{resizeWeChat();setTimeout(resizeWeChat,400)})
}
if(window.visualViewport)visualViewport.addEventListener('resize',resizeWeChat)
resizeWeChat()
