# AI模型配置API设计方案

> 设计日期：2026-04-04  
> 方案版本：v1.0

---

## 1. 项目背景

就业模拟系统（职面未来）已集成AI功能用于简历评分、岗位匹配、面试辅助等。目前AI配置（API密钥、模型等）硬编码在环境变量中，不便于管理员动态调整。

本设计实现一套完整的AI配置管理API，支持管理员通过Web界面配置、测试、切换AI模型。

---

## 2. 技术架构

### 2.1 整体架构

- **前端**：Vue 3 + 已存在的 `AIConfigView.vue` 配置页面
- **后端**：Express + better-sqlite3
- **AI SDK**：支持 OpenAI 兼容接口 和 Anthropic 原生接口
- **配置存储**：SQLite 数据库表 `ai_configs`

### 2.2 依赖项

后端需新增 `openai` npm包支持OpenAI兼容接口：

```bash
npm install openai
```

---

## 3. 数据库设计

### 3.1 ai_configs 表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER PK | 配置ID |
| base_url | TEXT | API基础URL |
| api_key | TEXT | API密钥 |
| model | TEXT | 模型名称 |
| provider | TEXT | 提供商：'openai' / 'anthropic' |
| temperature | REAL | 温度参数 0-2 |
| max_tokens | INTEGER | 最大token数 |
| is_active | INTEGER | 是否激活（1=是） |
| updated_at | DATETIME | 更新时间 |

---

## 4. API接口设计

### 4.1 GET /api/admin/ai-config

获取当前激活的AI配置。

**权限**: admin

**响应**:
```json
{
  "id": 1,
  "baseURL": "https://aiproxy.bja.sealos.run",
  "apiKey": "sk-1sl...I4RiQ",
  "model": "MiniMax-M2.7-highspeed",
  "provider": "openai",
  "temperature": 0.7,
  "maxTokens": 2000
}
```

**注意**: `apiKey` 返回脱敏格式（前6位+省略号+后6位）。

### 4.2 POST /api/admin/ai-config

保存AI配置。自动将其他配置设为 inactive，新配置设为 active。

**权限**: admin

**请求体**:
```json
{
  "baseURL": "https://aiproxy.bja.sealos.run",
  "apiKey": "sk-1slayCDo7sQoFiEV0MCRmSWvnEZy3e1QHiyueRBQnUZI4RiQ",
  "model": "MiniMax-M2.7-highspeed",
  "provider": "openai",
  "temperature": 0.7,
  "maxTokens": 2000
}
```

**响应**: 201 Created

### 4.3 POST /api/admin/ai-config/test

测试AI连接，不保存配置。

**权限**: admin

**请求体**: 同上（完整配置参数）

**响应成功**:
```json
{
  "success": true,
  "model": "MiniMax-M2.7-highspeed",
  "message": "连接成功"
}
```

**响应失败**:
```json
{
  "success": false,
  "message": "连接失败: Invalid API key"
}
```

---

## 5. 后端模块设计

### 5.1 路由文件 server/src/routes/ai-config.js

- 导出 Express Router
- 使用 authenticate + requireRole('admin') 中间件
- 实现上述3个API端点

### 5.2 AI工具改造 server/src/utils/ai.js

**新增函数**:
- `getActiveConfig()` - 从数据库获取当前激活配置
- `createAIClient(config)` - 根据provider创建对应客户端
- `maskApiKey(key)` - 密钥脱敏处理

**改造现有函数**:
- `evaluateResume()`, `evaluateJobMatch()` 等改为动态读取配置
- 优先使用数据库配置，fallback到环境变量

### 5.3 测试连接实现

测试端点发送简单请求（如"你好"）验证：
- 网络连通性
- API密钥有效性
- 模型可用性

---

## 6. 错误处理

| 场景 | 状态码 | 错误信息 |
|------|--------|----------|
| 未授权 | 401 | Unauthorized |
| 无权限 | 403 | Forbidden |
| 配置不存在 | 404 | AI config not found |
| 测试连接失败 | 200 | success: false, 附带错误详情 |
| 服务器错误 | 500 | Internal server error |

---

## 7. 安全考虑

1. **密钥存储**: 数据库中明文存储，生产环境建议使用加密字段
2. **密钥传输**: HTTPS-only，前端显示脱敏版本
3. **权限控制**: 仅管理员可操作
4. **测试端点**: 不保存测试参数，避免误操作

---

## 8. 迁移步骤

1. 安装依赖: `npm install openai`
2. 运行数据库迁移（程序启动自动执行）
3. 部署后端代码
4. 管理员首次访问AI配置页面，填入配置

---

## 9. 与现有系统集成

改造后的 `utils/ai.js` 保持原有函数签名，所有调用方（简历评分、岗位匹配、面试辅助等）无需修改代码，自动使用新配置系统。
