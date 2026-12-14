# 爱马仕 · 个人 AI 助手

个人项目，与同名品牌无关联。使用 OpenAI 兼容的 /models 和 /chat/completions 接口，需要 HTTPS 和浏览器跨域支持。首次在设置中输入基址、密钥及模型 ID。微信和 Safari 各自保存配置。仅在自己信任的浏览器与站点使用。可选的密钥持久化为本地 AES-GCM 加密，浏览器可自动解密，同源脚本仍可访问，历史对话包含附件，存于本地 IndexedDB。不要在同一域名下托管不受信任的网页。

发送时将最近 13 条消息及对应附件内容发给所选服务商。图片需要视觉模型，扫描 PDF 请转为图片。导出 PDF 为图片版。

流式读取改编自 https://github.com/Wojtekb30/JS-LLM-UI/tree/cd632b8 的 providers.js（Apache-2.0，见 LICENSE.txt）。提取 readSSE，改用 Chat Completions，重写中文界面、附件、历史记录和导出逻辑。第三方许可见 NOTICE.txt。
