# 智能导入API集成方案

## 方案一：使用CloudBase云函数作为API代理（推荐）

### 优势
- ✅ 解决CORS跨域问题
- ✅ API Key存储在云端，用户无需配置
- ✅ 可以免费使用腾讯混元API
- ✅ 支持多AI服务统一管理
- ✅ 前端调用简单

### 实现步骤

#### 1. 创建CloudBase云函数

```javascript
// cloudfunctions/analyze-content/index.js
const cloud = require('wx-server-sdk');
cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

exports.main = async (event, context) => {
  const { content, aiProvider, model } = event;

  // 配置不同AI服务的API
  const configs = {
    openai: {
      url: 'https://api.openai.com/v1/chat/completions',
      apiKey: process.env.OPENAI_API_KEY,
      model: model || 'gpt-4o-mini'
    },
    claude: {
      url: 'https://api.anthropic.com/v1/messages',
      apiKey: process.env.ANTHROPIC_API_KEY,
      model: model || 'claude-3-5-sonnet-20241022'
    },
    deepseek: {
      url: 'https://api.deepseek.com/v1/chat/completions',
      apiKey: process.env.DEEPSEEK_API_KEY,
      model: model || 'deepseek-chat'
    },
    tencent: {
      url: 'https://hunyuan.tencentcloudapi.com/',
      apiKey: process.env.TENCENT_SECRET_ID,
      model: model || 'hunyuan-lite'
    }
  };

  const config = configs[aiProvider];
  if (!config) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: '不支持的AI服务' })
    };
  }

  try {
    const response = await callAI(config, content);
    return {
      statusCode: 200,
      body: response
    };
  } catch (error) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: error.message })
    };
  }
};

async function callAI(config, content) {
  // 根据不同AI服务的API规范调用
  // 这里省略具体实现...
}
```

#### 2. 部署云函数

```bash
# 1. 登录CloudBase
tcb login

# 2. 部署云函数
tcb functions:deploy analyze-content

# 3. 配置环境变量（API Keys）
tcb functions:config:set OPENAI_API_KEY=sk-xxx
tcb functions:config:set ANTHROPIC_API_KEY=sk-ant-xxx
tcb functions:config:set DEEPSEEK_API_KEY=sk-xxx
```

#### 3. 前端调用

```javascript
async function analyzeWithCloudBase(content, aiProvider) {
  const response = await tcb.callFunction({
    name: 'analyze-content',
    data: {
      content: content,
      aiProvider: aiProvider
    }
  });

  return JSON.parse(response.result);
}
```

---

## 方案二：使用CloudBase HTTP API + CORS代理

### 优势
- ✅ 更灵活的API配置
- ✅ 支持第三方API聚合服务
- ✅ 可实现缓存和限流

### 实现步骤

#### 1. 使用CloudBase CloudRun部署API服务

```javascript
// 使用Node.js + Express
const express = require('express');
const cors = require('cors');
const app = express();

app.use(cors());
app.use(express.json());

app.post('/api/analyze', async (req, res) => {
  const { content, aiProvider } = req.body;
  // 调用AI API并返回结果
});

app.listen(3000);
```

#### 2. 部署到CloudRun

```bash
# 使用CloudBase CLI部署
tcb run deploy
```

---

## 方案三：使用CloudBase AI模型（最简单）

### 优势
- ✅ 无需配置第三方API Key
- ✅ 腾讯混元API免费额度充足
- ✅ 部署简单，开箱即用
- ✅ 与CloudBase深度集成

### 实现步骤

#### 1. 在CloudBase控制台启用AI服务

访问：https://tcb.cloud.tencent.com/ai

#### 2. 前端直接调用CloudBase AI

```javascript
async function analyzeWithCloudBaseAI(content) {
  const ai = await tcb.cloud.extend.AI();

  // 生成文本
  const result = await ai.generateText({
    model: 'hunyuan-2.0-instruct-20251111',
    prompt: buildAnalysisPrompt(content, true)
  });

  return parseAIResponse(result);
}
```

#### 3. 成本

- 混元 Pro: ¥0.008/千tokens
- 混元 Lite: ¥0.004/千tokens
- 免费额度：每月100万tokens

---

## 推荐方案对比

| 方案 | 优势 | 劣势 | 推荐度 |
|------|------|------|--------|
| 方案一：云函数代理 | 统一管理、支持多云 | 需要维护云函数 | ⭐⭐⭐⭐⭐ |
| 方案二：CloudRun API | 灵活、可扩展 | 需要维护服务 | ⭐⭐⭐⭐ |
| 方案三：CloudBase AI | 简单、免费额度 | 仅支持混元 | ⭐⭐⭐⭐⭐⭐ |

---

## 快速开始（推荐使用方案三）

1. **开通CloudBase AI服务**
   ```
   访问：https://tcb.cloud.tencent.com/ai
   选择：模型服务 → 开通服务
   ```

2. **修改前端代码**
   ```javascript
   // 替换现有的AI调用逻辑
   async function analyzeContentWithAI(content) {
     const ai = await cloudbase.cloud.extend.AI();

     const result = await ai.generateText({
       model: 'hunyuan-2.0-instruct-20251111',
       prompt: buildAnalysisPrompt(content, true)
     });

     importData.extractedInfo = parseAIResponse(result);
     showImportPreview(importData.extractedInfo);
   }
   ```

3. **部署到CloudBase Pages**
   ```bash
   # 安装CloudBase CLI
   npm install -g @cloudbase/cli

   # 登录
   tcb login

   # 部署
   tcb hosting deploy
   ```

---

## 注意事项

1. **API Key安全**
   - 云函数环境变量加密存储
   - 前端不直接暴露API Key
   - 定期轮换密钥

2. **成本控制**
   - 实施请求限流
   - 添加缓存机制
   - 设置预算告警

3. **可用性**
   - 配置多个AI服务备选
   - 实现降级策略
   - 添加重试机制
