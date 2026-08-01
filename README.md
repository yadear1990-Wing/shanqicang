# 善器仓 ShanQiCang

> 工欲善其事，必先利其器；坐拥良器，万事可期。

善器仓是能荣志合旗下打造的一站式个人数字工作台与效率导航门户。纯前端实现，零后端依赖，所有数据存储于浏览器本地 (LocalStorage)，开箱即用，隐私优先。

## 核心特性

- **零后端依赖** — 纯 HTML/CSS/JavaScript 实现，无需服务器、数据库或任何后端服务
- **本地优先** — 所有用户数据存储在浏览器 LocalStorage，不上传任何服务器，完全离线可用
- **可拖拽布局** — 首页七大核心区块支持自由拖拽排序，布局方案本地持久化
- **可编辑 Slogan** — 首页标题旁的 Slogan 支持点击即时编辑，首次访问显示引导语
- **响应式设计** — 适配桌面端、平板和移动端，侧栏可折叠
- **数据备份** — 支持一键导出 JSON 备份文件，随时导入恢复
- **温暖极简设计** — Apple Minimal Light 风格，温暖米白背景 + 自然绿强调色

## 功能模块

### 工作台

| 模块 | 说明 |
|------|------|
| **私人控制台** | 首页仪表盘，集成时钟、聚合搜索、常用网址导航、核心应用入口、快捷便签、分类导航、能荣志合生态 |
| **知识库** | Markdown 笔记管理，支持新建/搜索/实时预览，本地持久化 |
| **AI 日记** | 基于扣子 Coze API 的智能日记生成，输入心得自动复盘 |
| **锤子便签** | 外链快捷入口 |
| **51la 统计** | 外链快捷入口 |
| **爱站** | 外链快捷入口 |

### 效率工具

| 模块 | 说明 |
|------|------|
| **人情世故** | 人脉关系维护与记录（外链应用） |
| **任务看板 (FocusFlow)** | 专注任务管理，番茄钟计时，内嵌应用模式 |
| **记账本** | 收支管理，月度汇总图表，分类统计 |
| **习惯打卡** | 每日习惯追踪，连续打卡记录 |
| **快捷书签** | 一键收藏常用网址，极简管理 |
| **计算换算** | 标准计算器 + 长度/重量/温度/汇率单位换算 |
| **网址转二维码** | 输入即生成，支持短链转换、渐变填色、Logo 叠加、多种点阵样式 |

### 珍藏库

| 模块 | 说明 |
|------|------|
| **珍藏 Skills** | 高频 AI 技能 Prompt 库，一键复制即取即用 |
| **常用命令** | 高频命令速查表，涵盖搜索引擎/AI 指令/服务器/macOS 终端，一键复制 |

## 技术栈

| 类别 | 技术 |
|------|------|
| 核心语言 | HTML5 / CSS3 / 原生 JavaScript (ES6+) |
| 数据存储 | LocalStorage (浏览器本地) |
| 字体 | Inter + JetBrains Mono + Noto Sans SC (Google Fonts) |
| 第三方库 | marked.js (Markdown 渲染)、qrcode-generator (二维码生成) |
| AI 接口 | 扣子 Coze API (AI 日记功能，用户自行配置) |
| 短链服务 | is.gd API (二维码工具中的短链转换) |
| 设计系统 | 自定义 CSS Design Tokens，温暖米白 + 自然绿配色 |

## 项目结构

```
shanqicang/
├── index.html              # 主页面（含所有视图与导航结构）
├── css/
│   ├── style.css           # 核心样式（Design Tokens / 布局 / 侧栏 / 组件）
│   └── modules.css         # 模块样式（首页 / FocusFlow / 知识库 / 记账 / 二维码等）
├── js/
│   ├── app.js              # 应用核心（路由 / 存储 / 工具函数 / 设置 / 数据初始化）
│   ├── home.js             # 首页模块（时钟 / 搜索 / 网址导航 / 便签 / 拖拽布局）
│   ├── focusflow.js        # FocusFlow 任务看板（番茄钟 / 通知 / iframe 嵌入）
│   ├── knowledge.js        # 知识库（Markdown 笔记 CRUD / 搜索 / 预览）
│   ├── aidiary.js          # AI 日记（Coze API 对话 / 复盘生成 / 历史记录）
│   ├── finance.js          # 记账本（收支记录 / 月度图表 / 分类统计）
│   ├── habit.js            # 习惯打卡（习惯管理 / 每日打卡 / 连续记录）
│   ├── tools.js            # 工具集（计算器 / 单位换算 / 二维码生成器）
│   ├── skills.js           # 珍藏 Skills（AI 技能 Prompt 管理）
│   └── cheatsheet.js       # 常用命令（命令速查表管理）
└── README.md               # 项目说明文档
```

## 快速开始

### 1. 部署运行

善器仓是纯静态项目，无需构建步骤：

```bash
# 方式一：直接打开
用浏览器直接打开 index.html 即可使用

# 方式二：本地服务器（推荐，避免 file:// 协议限制）
cd shanqicang
python3 -m http.server 8000
# 浏览器访问 http://localhost:8000

# 方式三：部署到任意静态托管服务
# Nginx / Vercel / Netlify / GitHub Pages / 云存储 等
```

### 2. 配置 AI 日记（可选）

AI 日记功能需要配置扣子 Coze API：

1. 点击右上角 **设置** 按钮
2. 填入 Coze API Token（格式：`pat_xxx...`）
3. 填入 Bot ID
4. API 地址默认 `https://api.coze.cn`，可按需修改
5. 配置自动保存，立即生效

> 未配置 API 时不影响其他功能正常使用。

### 3. 数据备份与恢复

- **导出备份**：点击侧栏底部状态栏 → 导出 JSON 备份文件
- **导入恢复**：点击侧栏底部状态栏 → 导入恢复 → 选择 JSON 备份文件
- **清空数据**：设置面板 → 清空全部（谨慎操作，不可恢复）

> 建议定期导出备份，清理浏览器缓存前务必先备份。

## 架构设计

### 模块化架构

```
window.SQC (全局命名空间)
├── Store        # localStorage 封装（get/set/del/all/exportJSON/importJSON）
├── Modal        # 模态框管理（open/openNode/close）
├── confirmBox   # 确认对话框
├── toast        # 轻提示
├── route        # 路由切换
├── NS.modules   # 各功能模块注册（init / onShow 生命周期）
├── ensureDefaults  # 默认数据初始化
└── 工具函数      # $ / $$ / esc / uid / fmtDate / fmtDateTime / todayKey
```

每个功能模块通过 `NS.modules[name] = { init(), onShow() }` 注册，由 `app.js` 统一调度。

### 数据存储

所有数据以 `sqc_` 为前缀存储在 localStorage 中：

| Key | 说明 |
|-----|------|
| `sqc_navSites` | 分类导航网址列表 |
| `sqc_top8Sites` | 常用网址导航 (Top 8) |
| `sqc_coreApps` | 首页核心应用配置 |
| `sqc_notes` | 知识库笔记 |
| `sqc_diaries` | AI 日记历史 |
| `sqc_records` | 记账收支记录 |
| `sqc_habits` | 习惯打卡数据 |
| `sqc_bookmarks` | 快捷书签 |
| `sqc_todos` | FocusFlow 任务列表 |
| `sqc_ffConfig` | 番茄钟配置 |
| `sqc_ffStats` | 番茄钟统计 |
| `sqc_quickNote` | 快捷便签内容 |
| `sqc_settings` | 应用设置 (Coze API) |
| `sqc_homeLayout` | 首页拖拽布局顺序 |
| `sqc_customSlogan` | 自定义 Slogan |
| `sqc_cheatData` | 常用命令数据 |
| `sqc_skillsData` | Skills 技能数据 |
| `sqc_qrHistory` | 二维码生成历史 |

### 缓存策略

所有 CSS 和 JS 文件通过 `?v=3.11` 版本号参数实现缓存控制，更新版本号即可强制浏览器刷新缓存。

## 设计规范

### 配色系统

| 角色 | 色值 | 用途 |
|------|------|------|
| 背景基色 | `#F7F6F0` | 温暖米白主背景 |
| 面板白色 | `#FFFFFF` | 卡片/面板背景 |
| 强调绿 | `#2CA77F` | 主交互色/品牌色 |
| 嫩绿 | `#B7EF45` | 装饰高亮 |
| 文字深色 | `#0C0C0C` | 主要文本 |
| 文字浅色 | `#8A8A8A` | 辅助文本 |
| 边框 | `rgba(0,0,0,0.06)` | 极细边框 |
| 成功 | `#2CA77F` | 成功状态 |
| 警告 | `#E8A317` | 警告状态 |
| 危险 | `#DC4444` | 危险/删除操作 |

### 动效规范

| 变量 | 值 | 用途 |
|------|-----|------|
| `--t-fast` | `0.18s` | 快速反馈（hover/active） |
| `--t` | `0.28s` | 标准过渡 |
| `--t-slow` | `0.45s` | 慢速过渡 |
| `--ease` | `cubic-bezier(.22,.61,.36,1)` | 标准缓动 |

## 浏览器兼容性

- Chrome / Edge 90+ 
- Firefox 88+
- Safari 14+（部分毛玻璃效果需 18+）
- 移动端 iOS Safari 14+ / Chrome Mobile

> 依赖 ES6+、LocalStorage、Canvas API、Clipboard API。

## 版本历史

| 版本 | 主要更新 |
|------|---------|
| v3.11 | 可编辑 Slogan 功能，首次访问引导语 |
| v3.10 | 网址转二维码工具（短链/渐变/Logo/多种样式） |
| v3.9 | 常用命令 (Cheatsheet) 模块 |
| v3.8 | 珍藏 Skills 模块 |
| v3.7 | 新闻资讯分类扩展 |
| v3.6 | 能荣志合生态站点扩展 |
| v3.5 | 侧边栏外链（锤子便签/51la/爱站） |
| v3.4 | 模块拖拽布局功能 |
| v3.3 | TDK 注入与 SEO 基础优化 |
| v3.2 | Bug 修复与稳定性优化 |
| v3.0 | 温暖极简设计系统重构 |

## 外部服务依赖

| 服务 | 用途 | 是否必需 |
|------|------|---------|
| Google Fonts | Web 字体加载 | 否（有系统字体降级） |
| marked.js (CDN) | Markdown 渲染 | 知识库/AI日记功能需要 |
| qrcode-generator (CDN) | 二维码生成 | 二维码工具需要 |
| 扣子 Coze API | AI 日记生成 | 仅 AI 日记功能需要 |
| is.gd API | 短链转换 | 仅二维码短链功能需要 |

## 能荣志合生态

善器仓是能荣志合生态的一部分，首页集成了以下生态站点快捷入口：

- 明人堂 — 名人文化与知识平台
- 若涟屋 — 诗意生活美学空间
- 家装易 — 一站式家装服务
- 别墅装修 — 高端别墅装修设计
- 服装定做 — 专业服装定制服务
- 西服定做 — 商务西服量体裁衣
- 岚道米酒 — 传统工艺手工米酒
- 阿正翡翠陪逛 — 专业翡翠陪逛服务
- 天价翡翠陪逛 — 高端翡翠鉴赏陪逛
- 图片壁纸 — 高清图片壁纸资源
- 能荣聚合 — 能荣志合聚合平台
- 飞手库 — 无人机飞手人才库
- 天功低空经济 — 低空经济产业平台

## 开发说明

### 修改默认数据

各模块的默认预置数据在 `js/app.js` 的 `ensureDefaults()` 函数中定义。修改后新用户首次访问将使用新默认值，已有用户不受影响（数据已存入 localStorage）。

### 新增模块

1. 在 `index.html` 中添加 `<section class="view" data-view="modulename">` 视图
2. 在侧栏添加 `<a class="nav-item" data-route="modulename">` 导航项
3. 在 `js/app.js` 的 `TITLES` 对象中注册路由标题
4. 创建 `js/modulename.js`，通过 `NS.modules.modulename = { init(), onShow() }` 注册
5. 在 `index.html` 底部引入脚本并更新版本号

### 版本号管理

更新代码后，需将 `index.html` 中所有 `?v=X.X` 参数统一递增，确保浏览器刷新缓存。

## License

(c) 能荣志合. All rights reserved.
