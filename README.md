# My Museum - 个人文档博物馆

一个精致的文档管理和作品展示应用，采用博物馆式的视觉语言，支持作品分类、时间轴浏览、编年史管理等功能。

## ✨ 核心功能

### 📚 作品管理
- **完整作品信息**：标题、简介、内容/链接、封面、标签
- **IP 宇宙**：IP 类型（原创/同人）、IP 名称、子系列、作品位置
- **时间维度**：创作时间轴、作品背景时间、简单时间线
- **分类体系**：主分类（工作/学习/创作）、体裁/形式
- **智能关联**：相关作品、灵感来源、衍生作品

### 📅 时间轴
- 按时间顺序展示所有作品
- 支持年份、月份分组
- 优雅的时间线布局

### 🗂️ 分类浏览
- 工作文档
- 学习笔记
- 创作作品

### 📖 编年史
- 独立编年史管理
- 鱼骨流程图展示
- 原因/背景和结果/影响
- 可关联到多个作品

### ⭐ 精选展览
- 收藏的作品
- 置顶的作品
- 精美展示卡片

### 🔍 搜索和筛选
- 实时搜索作品、IP、标签
- 按分类筛选
- 按时间排序

### 💬 评论功能
- 为作品添加评论
- 时间戳显示

## 🚀 快速开始

### 方式一：直接打开（推荐）

1. 在文件管理器中找到 `index.html`
2. 双击打开，在浏览器中运行

**无需任何依赖，开箱即用！**

### 方式二：本地服务器

如果你有 Node.js 环境，可以使用 live-server：

```bash
cd "My museum"
npx live-server
```

或使用 VS Code 的 Live Server 插件。

## 💾 数据存储

应用使用 **localStorage** 进行本地数据持久化：

- 所有作品数据存储在浏览器本地
- 所有编年史数据存储在浏览器本地
- 刷新页面不会丢失数据
- 清除浏览器缓存会丢失数据

### 导出/导入数据

如果你想备份或迁移数据：

1. **导出**：打开浏览器开发者工具 (F12)，在 Console 中输入：
   ```javascript
   console.log(JSON.parse(localStorage.getItem('works')))
   console.log(JSON.parse(localStorage.getItem('chronicles')))
   ```
2. **导入**：手动复制 JSON 数据到 localStorage

## 📊 数据模型

### 作品 (Work)
```javascript
{
    id: String,              // 作品 ID
    title: String,          // 标题（必填）
    summary: String,        // 简介/摘要
    content_type: String,    // 内容类型：document/link
    content: String,        // 文本内容
    link: String,          // 外部链接
    cover: String,         // 封面图片（Base64）
    tags: Array<String>,    // 标签数组
    ip_type: String,       // IP 类型：原创/同人
    ip_name: String,       // IP 名称（必填）
    sub_series: String,    // 子系列/章节
    position: String,      // 作品位置
    main_category: String, // 主分类：工作文档/学习笔记/创作作品
    genre: String,        // 体裁/形式
    start_create_date: String, // 开始创作日期
    publish_date: String,      // 发布/完成日期
    is_fictional: String,      // 是否架空：true/false
    time_tag: String,          // 时间标签
    related_works: Array<String>, // 相关作品 ID
    inspiration_source: String,  // 灵感来源
    derived_works: String,       // 衍生作品
    chronicle_id: String,       // 关联的编年史 ID
    simple_timeline: Array,      // 简单时间线
    created_at: String,         // 创建时间
    updated_at: String,         // 更新时间
    is_starred: Boolean,        // 是否收藏
    is_pinned: Boolean,         // 是否置顶
    comments: Array             // 评论
}
```

### 编年史 (Chronicle)
```javascript
{
    id: String,              // 编年史 ID
    title: String,          // 标题（必填）
    time_tag: String,       // 时间标签
    description: String,    // 描述
    top_bones: Array,       // 原因/背景（鱼骨上半部）
    bottom_bones: Array,    // 结果/影响（鱼骨下半部）
    created_at: String,    // 创建时间
    updated_at: String     // 更新时间
}
```

## 🎨 设计特点

### 色彩系统
- **主色调**：棕褐色 #8B4513（博物馆经典色）
- **强调色**：金色 #D4AF37（展品标识）
- **背景色**：米白色 #F5F5DC（纸张质感）

### 字体组合
- **标题**：Playfair Display（优雅衬线体）
- **代码/技术**：JetBrains Mono（等宽字体）
- **正文**：Noto Sans SC（中文无衬线体）

### 组件设计
- TDesign 组件库（企业级设计系统）
- 卡片式布局
- 流畅的动画过渡
- 响应式设计

## 📱 页面结构

### 导航栏
- 时间轴
- 分类
- 编年史
- 展览
- 新建按钮

### 页面功能

#### 时间轴页面
- 按发布日期排序
- 日期分组展示
- 快速预览

#### 分类页面
- 主分类卡片
- 作品数量统计
- 点击筛选

#### 编年史页面
- 编年史列表
- 鱼骨图展示
- 创建/删除

#### 展览页面
- 收藏作品
- 置顶作品
- 精美展示

## 🔧 技术栈

- **前端框架**：原生 JavaScript
- **样式**：CSS3 + TDesign 组件
- **数据存储**：localStorage（本地存储）
- **图标**：Font Awesome 6
- **字体**：Google Fonts

## 📝 使用说明

### 创建作品
1. 点击「新建」按钮
2. 填写基础信息（标题、简介、内容）
3. 配置 IP 宇宙（IP 类型、名称、系列）
4. 设置时间维度（创作时间、背景时间）
5. 选择分类体系（主分类、体裁）
6. 添加智能关联（相关作品、灵感、衍生）
7. 关联或创建编年史
8. 保存

### 查看编年史
1. 进入「编年史」页面
2. 点击编年史查看鱼骨图
3. 查看原因/背景和结果/影响

### 收藏和置顶
1. 点击作品卡片查看详情
2. 点击「收藏」或「置顶」按钮
3. 在「展览」页面查看所有收藏和置顶作品

### 搜索作品
1. 在顶部搜索框输入关键词
2. 实时搜索标题、简介、标签、IP
3. 点击分类卡片筛选特定分类

## 📄 许可证

MIT

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！
