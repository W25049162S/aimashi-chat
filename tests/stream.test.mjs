import test from 'node:test'
import assert from 'node:assert/strict'
import {readSSE} from '../stream.js'

test('逐字节分块保留中文、事件名及末尾数据，跳过 DONE', async () => {
  const bytes = new TextEncoder().encode('event: delta\r\ndata: {"text":"你好"}\r\n\r\ndata: [DONE]\n\ndata: {"end":true}')
  const body = new ReadableStream({
    start(c) {
      for (const byte of bytes) c.enqueue(Uint8Array.of(byte))
      c.close()
    }
  })
  const events = []
  await readSSE({body}, (...args) => events.push(args))
  assert.deepEqual(events, [[{text:'你好'},'delta'],[{end:true},'']])
  assert.equal(body.locked, false)
})
test('格式错误时抛出异常并释放读取锁', async () => {
  const response = new Response('data: broken\n\n')
  await assert.rejects(readSSE(response, () => {}), SyntaxError)
  assert.equal(response.body.locked, false)
})
test('取消请求后停止读取', async () => {
  const signal = AbortSignal.abort()
  await assert.rejects(readSSE(new Response(''), () => {}, signal), {name:'AbortError'})
})
test('旧版浏览器仅提供 aborted 属性时仍能读取', async () => {
  const events = []
  await readSSE(new Response('data: {"ok":true}\n\n'), e => events.push(e), {aborted:false})
  assert.deepEqual(events,[{ok:true}])
})
test('没有可读流时从同一响应接收完整文本', async () => {
  const events = []
  await readSSE({text:async ()=>'data: {"字":"好"}\r\n\r\ndata: [DONE]\n\n'}, e=>events.push(e))
  assert.deepEqual(events,[{字:'好'}])
})
