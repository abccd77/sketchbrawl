# 纸上奇兵 SketchBrawl

[English](./README.md) | 中文

**在网页的作业本上随便画一个小人或怪物，它会根据你画的形状自动生成生命、攻击、速度等战斗属性，然后直接上场和其他涂鸦自动开打。** 全程在浏览器本地运行，不需要服务器、不用 API 密钥、不加载外部 CDN，还能一键导出斗士卡 PNG 或发 `#brawl=` 链接约好友对战。

- 仓库地址：[https://github.com/abccd77/sketchbrawl](https://github.com/abccd77/sketchbrawl)
- 在线开玩（GitHub Pages）：[https://abccd77.github.io/sketchbrawl/](https://abccd77.github.io/sketchbrawl/)

## 怎么玩

1. 选择纸张：横线本、数学格子或草稿纸。
2. 用圆珠笔、荧光笔或橡皮来画，也可以点一键涂鸦。
3. 查看属性拆解：生命、攻击、速度、射程、暴击、击退，以及这些数字为什么根据你的画法算出来。
4. 进行单挑、三人混战或无尽纸潮。
5. 导出斗士卡 PNG，或复制 `#brawl=` 挑战链接发给朋友。

界面可在 English 与简体中文之间一键切换。

## 主题包

`src/themes/` 内置两套主题：

- 经典课堂草稿
- 神话速写本 2027

`SKILL.md` 说明智能体如何设计、校验并打包新主题。

## 本地运行与开发

推荐直接点开上方在线页面游玩；如需在本地运行，请启动本地服务（浏览器禁止用 `file://` 直接加载 ES 模块）：

```bash
npm test
npm run sync
npm start
```

`npm run sync` 会把 `src/` 同步到 `docs/`，避免 GitHub Pages 与源码不一致。测试使用 Node 内置测试运行器，零外部依赖。

## 许可证

MIT
