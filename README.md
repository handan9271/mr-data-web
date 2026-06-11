# Mr Data Cloud Teacher

一个面向学生的小型网页：主体是机器人老师 **Mr Data**，学生可以问 Cloud Storage、Cloud Computing、AI、Data Centre、Uptime、Cyber Security、Sustainability 等问题。

## 运行

```bash
npm start
```

打开：

```text
http://localhost:4173
```

## 接入 DeepSeek

不要把 API key 写进 `index.html`、`app.js` 或任何前端文件。请用环境变量启动：

```bash
DEEPSEEK_API_KEY="你的 DeepSeek API key" npm start
```

没有配置 `DEEPSEEK_API_KEY` 时，网页会使用本地 Demo Mode 回答常见问题。

## 给学生远程使用：Zeabur

推荐部署方式：GitHub + Zeabur。

原因：

- GitHub 用来保存和更新代码。
- Zeabur 可以运行 Node 服务，也可以保存 Environment Variables。
- DeepSeek API key 可以安全放在 Zeabur Environment Variables 里，不会暴露给学生浏览器。

部署步骤：

1. 把 `mr-data-web` 文件夹上传到一个 GitHub repository。
2. 在 Zeabur 创建 Project。
3. 添加 Service，选择 GitHub/Git，连接你的 GitHub repository。
4. 如果你的 repo 里只有 `mr-data-web` 这个项目，Root Directory 选 `mr-data-web`。如果 repo 根目录就是这些文件，则不用改 Root Directory。
5. 在 Zeabur Service → Variables / Environment Variables 添加：

```text
DEEPSEEK_API_KEY=你的 DeepSeek API key
```

6. 部署完成后，在 Zeabur Service → Domains 里选择 Generate Domain，生成一个 `zeabur.app` 网址。
7. 把这个网址发给学生即可。

Zeabur 会给 Node 服务提供 `PORT` 环境变量。本项目的 `server.mjs` 已经使用 `process.env.PORT`，可以直接部署。

部署后，如果页面能打开但 AI 不回答，优先检查：

- `DEEPSEEK_API_KEY` 是否已经添加到 Zeabur 的环境变量。
- 修改环境变量后是否重新部署 / restart service。
- DeepSeek key 是否有效、余额是否充足。
- Zeabur 日志里是否有 `DeepSeek API error`。

公开网址示例：

```text
https://mr-data.zeabur.app
```

注意：不要使用 GitHub Pages 直接部署这个项目。GitHub Pages 只能托管静态网页，无法安全保存 DeepSeek API key，也不能运行 `/api/chat` 后端代理。

## 文件说明

- `index.html`：页面结构
- `styles.css`：Mr Data 视觉设计和状态动画
- `app.js`：前端聊天交互
- `server.mjs`：静态文件服务和 DeepSeek API 代理
- `api/chat.js`：备用 serverless API 文件；Zeabur Node 部署主要使用 `server.mjs`
- `vercel.json`：备用 Vercel 路由配置；Zeabur 部署可忽略
