# 📚 书籍Best10生成器

一个现代化的Web应用，帮助你创建个性化的书单排行榜图片，完美适配社交媒体分享。

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE)
[![React](https://img.shields.io/badge/React-19.2-61dafb.svg)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178c6.svg)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-7.2-646cff.svg)](https://vitejs.dev/)
[![Deploy](https://github.com/sasakiyori/mybest10/actions/workflows/deploy.yml/badge.svg)](https://github.com/sasakiyori/mybest10/actions/workflows/deploy.yml)

🌐 **在线体验**: [https://sasakiyori.github.io/mybest10/](https://sasakiyori.github.io/mybest10/)

## 使用方式

选择版式后点击海报上的格子。输入部分书名，从候选版本中选择封面，或上传本机图片。搜索选中后会跳到下一个空格。使用「互换位置」后再点目标格子即可换书。导出时自动去掉选中框、加号和虚线，允许保留空格。

| 版式 | 内容 | PNG / JPG 尺寸 |
| --- | --- | --- |
| 封面宫格 | 每行五本，显示排名和书名 | 宽 1920，高 1194 / 1840 / 2486 / 3132 |
| 长榜单 | 前三名按 2、1、3 排列，其余名次逐行显示，含作者 | 宽 1920，高 2010 / 3060 / 4110 / 5160 |
| 喜好表 | 五列三行，逐格编辑标签，导出只显示封面与标签 | 1920 × 2200 |

两种榜单共用书目，可选 Top 5、10、15、20（上表高度按此顺序列出），默认 Top 10。缩短榜单会隐藏后续名次，清空书目也只影响当前显示的名次。喜好表独立保存。

在「画面风格」中分别选择标题和正文（喜好表标签）的字体。字体取自本机，缺少对应字体时由浏览器替代。榜单可勾选「作品名加书名号」，只影响预览和导出。

三种版式共用字体、配色、底图和封面适配选项。选择色块会移除自定义底图。默认居中裁切，完整显示会保留白边。图片在浏览器内压缩，草稿写入当前站点的 IndexedDB。清理站点数据会删除草稿。首次打开尝试读取旧版书名、作者、内嵌封面和标题，旧版远程封面需要重新选择。

## 本地运行

Windows 用户安装 Node.js 22.12 或更高版本后，双击根目录的 **一键启动.cmd**。首次运行会联网安装依赖，然后自动打开 [本地编辑器](http://localhost:5188/mybest10/)。再次双击会复用已运行的服务。使用期间请保留启动窗口，关闭窗口即可停止服务。

手动启动时可在仓库根目录执行以下命令。

```sh
npm ci
npm run dev -- --port 5188 --strictPort
```

打开终端打印的 /mybest10/ 地址。开发和预览服务都内置书籍接口，无需另开服务。使用 npm test 运行测试，npm run build 构建，npm run preview 预览。

## 搜索和部署

- 书名输入停顿 350 毫秒后查询 /api/books?q=书名。服务端访问豆瓣读书联想接口，只接受固定格式的封面标识。联想结果缓存五分钟。该接口可能限流，无法保证所有书名、错别字或版本都能命中。
- 没有候选或请求失败时，浏览器尝试 Open Library。两个来源都不可用时仍可上传本地封面。只有检索词和所请求的在线封面会发往相应服务。
- Vercel 使用 api/books.js。纯静态托管无法运行该接口。可在 server 目录安装依赖并执行 npm start，在 HTTPS 服务后提供 /api/books，再把完整接口 URL 写入构建变量 VITE_BOOK_API。GitHub Pages 工作流从同名仓库变量读取。未配置时静态站点依赖 Open Library 和本地上传。
- 编辑器入口为 src/App.tsx，src/Poster.tsx 共用预览和导出布局，src/Search.tsx 管理候选，src/studio.ts 负责图片归一化、草稿和导出。

## 🤝 贡献指南

欢迎贡献代码！请遵循以下步骤：

1. Fork项目
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 开启Pull Request

### 代码规范

- 使用ESLint进行代码检查
- 遵循TypeScript最佳实践
- 编写测试覆盖新功能
- 添加必要的代码注释

## 📄 许可证

本项目采用 Apache 2.0 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情

## 🙏 致谢

- [豆瓣读书](https://book.douban.com/) - 提供书籍数据
- [百度图片](https://image.baidu.com/) - 提供图片搜索
- [Google Books API](https://developers.google.com/books) - 提供书籍封面
- [Open Library](https://openlibrary.org/) - 提供开放书籍数据
- [React](https://react.dev/) - UI框架
- [Vite](https://vitejs.dev/) - 构建工具
- [Tailwind CSS](https://tailwindcss.com/) - 样式框架

## 📞 联系方式

如有问题或建议，欢迎提交 [Issue](https://github.com/sasakiyori/mybest10/issues) 或 [Pull Request](https://github.com/sasakiyori/mybest10/pulls)。

---

Made with ❤️ by [sasakiyori](https://github.com/sasakiyori)
