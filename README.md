# 爱马仕 · 个人 AI 助手

个人项目，与同名品牌无关联。客户版无需填写密钥，模型由独立云端服务调用。浏览器本地 IndexedDB 保存对话，设备之间不自动同步。

发送时将最近 13 条消息及对应附件内容发给所选服务商。图片需要视觉模型，扫描 PDF 请转为图片。导出 PDF 为图片版。

流式读取改编自 https://github.com/Wojtekb30/JS-LLM-UI/tree/cd632b8 的 providers.js（Apache-2.0，见 LICENSE.txt）。提取 readSSE，改用 Chat Completions，重写中文界面、附件、历史记录和导出逻辑。第三方许可见 NOTICE.txt。
联网默认自动匹配时效词，可手动开启或关闭。检索词发往必应、Google 新闻和维基百科，回复依据搜索摘要。思考参数由模型服务商执行。
v5 支持直接生成 DOCX、XLSX、PPTX、PDF、PNG。PptxGenJS 4.0.1 用于构建可编辑演示文稿。图片由文本模型生成矢量图形后在本机转为 PNG。
v6 集成 Fuse.js 7.1.0 (Apache-2.0) 和 Autosize 6.0.1 (MIT)，加入浏览器 Web Speech API 听写和朗读、Kimi 图片识字、会话置顶与搜索、输入草稿和浅色深色外观。音频可能由系统语音服务商处理。识别结果由用户核对后发送。
v7 联网诊断使用固定的维基百科测试词。Markdown-it 15.0.3 负责列表与表格，string-width 7.2.0 计算中英文列宽。客户端文件生成源码 export7.js，esbuild 打包时 external:./pdf.min.js。
v8 商业计划书工作室。集成 SlideSpeak/slide-design-skill 的 pitch 设计方法（MIT），使用 PptxGenJS 原生图表与讲者备注、ExcelJS 动态公式、docx 文件。按需调用 World Bank Indicators 与 Crossref REST。参考 https://sequoiacap.com/article/writing-a-business-plan/ 和 https://aws.amazon.com/executive-insights/content/product-management-at-amazon/ 。数据假设请核对。

## 开发与维护

[代码分类、运行与验证](docs/maintenance.md) · [流式读取测试](tests/stream.test.mjs) · [版本比对工具](tools/check.mjs)
