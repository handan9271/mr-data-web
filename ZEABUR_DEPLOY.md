# Zeabur Deployment Guide

这是 Mr Data 网页给学生远程使用的部署指南。

## 1. 上传到 GitHub

把 `mr-data-web` 文件夹上传到一个 GitHub repository。

如果 repository 里还有其他资料文件，部署时需要在 Zeabur 设置：

```text
Root Directory: mr-data-web
```

如果 repository 根目录就是 `index.html`、`server.mjs`、`package.json` 这些文件，则不用设置 Root Directory。

## 2. 在 Zeabur 新建服务

1. 打开 Zeabur Dashboard。
2. Create Project。
3. Add Service。
4. 选择 GitHub/Git。
5. 选择你的 repository。
6. Framework / runtime 让 Zeabur 自动识别 Node.js 即可。

## 3. 设置环境变量

在 Zeabur Service 的 Environment Variables / Variables 添加：

```text
DEEPSEEK_API_KEY=你的 DeepSeek API key
```

建议重新生成一个新的 DeepSeek key 再填入，因为旧 key 已经在聊天里出现过。

## 4. 部署和公开访问

部署完成后，在 Service 的 Domains 区域：

1. 点击 Generate Domain。
2. 得到一个 `zeabur.app` 网址。
3. 打开网址测试聊天。
4. 把网址发给学生。

## 5. 常见问题

### 页面能打开，但 AI 不回答

检查：

- `DEEPSEEK_API_KEY` 是否写对。
- 改环境变量后是否重新部署或重启服务。
- DeepSeek key 是否有效、余额是否充足。
- Zeabur Logs 里是否有 `DeepSeek API error`。

### 显示 Demo Mode

说明服务没有读取到 `DEEPSEEK_API_KEY`。添加环境变量后重新部署即可。

### 需要端口设置吗？

不需要手动写死端口。Zeabur 会提供 `PORT` 环境变量，本项目已经使用：

```js
process.env.PORT
```
