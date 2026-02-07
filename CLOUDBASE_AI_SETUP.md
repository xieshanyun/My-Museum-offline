# CloudBase AI 配置说明

## 为什么使用CloudBase AI？

1. **免费额度充足**：每月100万tokens免费
2. **无需配置API Key**：开箱即用
3. **国内访问快速**：无网络延迟
4. **安全可靠**：腾讯云提供的企业级服务

## 快速集成步骤

### 步骤1：开通CloudBase环境

```bash
# 安装CloudBase CLI
npm install -g @cloudbase/cli

# 登录
tcb login

# 创建环境
tcb env create
```

### 步骤2：初始化项目

```bash
# 下载CloudBase模板
tcb template download my-museum

# 安装依赖
npm install

# 配置环境ID
tcb env list  # 记录环境ID
```

### 步骤3：启用AI服务

访问：https://tcb.cloud.tencent.com/ai

选择以下模型之一：
- `hunyuan-2.0-instruct-20251111` (推荐)
- `deepseek-v3.2` (可选)
- `hunyuan-image` (图片生成)

### 步骤4：修改前端代码

在 `index.html` 中引入CloudBase SDK：

```html
<script src="https://unpkg.com/@cloudbase/js-sdk@1.11.0/dist/index.js"></script>
```

在 `app.js` 中初始化CloudBase：

```javascript
// 替换原有的初始化代码
const app = cloudbase.init({
  env: 'your-env-id' // 从 tcb env list 获取
});

const cloud = app.cloud;

// AI分析函数
async function analyzeWithCloudBaseAI(content) {
  const ai = await cloud.extend.AI();

  const result = await ai.generateText({
    model: 'hunyuan-2.0-instruct-20251111',
    messages: [
      {
        role: 'system',
        content: '你是一个专业的文档分析助手，帮助用户提取和整理文档信息。'
      },
      {
        role: 'user',
        content: buildAnalysisPrompt(content, true)
      }
    ]
  });

  return result.reply;
}

// 使用CloudBase AI替换原有的AI调用
async function analyzeContentWithAI(content) {
  showLoading();

  try {
    const aiResponse = await analyzeWithCloudBaseAI(content);
    importData.extractedInfo = parseAIResponse(aiResponse);
    showImportPreview(importData.extractedInfo);
    updateImportStep(3);
  } catch (error) {
    console.error('AI分析失败:', error);
    showImportError('AI分析失败: ' + error.message);
  } finally {
    hideLoading();
  }
}
```

### 步骤5：移除API配置UI

简化后的智能导入界面不再需要：
- ❌ AI服务选择器
- ❌ API Key输入框
- ❌ API使用引导

只需要：
- ✅ 粘贴链接
- ✅ 粘贴内容
- ✅ 自动生成简介开关

### 步骤6：部署

```bash
# 部署到CloudBase Hosting
tcb hosting deploy

# 部署成功后会显示访问URL
```

## 成本估算

假设每篇文章分析消耗约1000 tokens：

| 月导入数量 | tokens消耗 | 费用（混元Pro） | 费用（混元Lite） |
|-----------|-----------|-------------------|-------------------|
| 100篇     | 10万      | ¥0.80              | ¥0.40              |
| 500篇     | 50万      | ¥4.00              | ¥2.00              |
| 1000篇    | 100万     | ¥8.00              | ¥4.00              |

**免费额度**：每月100万tokens，足够大部分用户使用！

## 注意事项

1. **环境配置**
   - 确保在CloudBase控制台开通了AI服务
   - 检查环境ID是否正确

2. **错误处理**
   - 超出免费额度后需要升级套餐
   - 添加降级策略（如使用本地规则分析）

3. **性能优化**
   - 对相同内容实现缓存
   - 分批处理大量导入
   - 添加加载进度提示

## 完整代码示例

查看 `DEPLOYMENT_GUIDE.md` 了解更多集成方案。
