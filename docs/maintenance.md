# v8 维护指南

[原站](https://w25049162s.github.io/aimashi-chat/?v=8) · [原始基线](https://github.com/w25049162s/aimashi-chat/commit/6b5470936579d40b3a8c01834f97e335e842cbfe)

| 分类 | 文件 | 维护要点 |
|---|---|---|
| 页面 | index.html、style.css | 保留相对路径和移动端安全边距 |
| 对话 | main.js、stream.js | 模型请求、历史、附件入口和 SSE 解析 |
| 文件 | export7.js、files.js | 导出源码和页面动态加载的文件模块 |
| 入口产物 | app.js | 页面实际执行的模块，单改 main.js 不会生效 |
| 第三方资源 | docx.js、exceljs.min.js、mammoth.browser.min.js、pdf*.js、pptxgen.bundle.js | 保留许可，PDF worker 与主库配套更新 |
| 验证 | tools/、tests/ | 离线检查和原站内容比对 |

## 本地检查

在仓库根目录使用 Node.js 24，无需安装 npm 包。

~~~sh
node tools/check.mjs
node --test tests/stream.test.mjs
node tools/check.mjs --live
~~~

最后一条需要 Git、curl 和网络，比较 HEAD 与原站 v8 的根目录 JS、HTML、CSS，忽略未提交修改。分叉或升级后出现差异时先检查目标地址和版本。
预览可运行 python -m http.server 8080 --bind 127.0.0.1 后打开 http://127.0.0.1:8080/ 。发送消息会访问真实云服务，请用虚构样本。

## 发布前

基线缺少 package.json、依赖锁和完整构建命令。先找回构建配置，核对 app.js 和 files.js 的生成过程，再调整源码或移动资源。同步更新页面与动态加载的版本号。保留 .nojekyll。检查新会话、流式取消、附件预览、文档导出和手机窄屏。独立云服务需另行核实管理权限。禁止把密钥、用户对话、附件或本机交接记录提交到公开站点。
