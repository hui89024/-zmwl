# 需求文档：AI提示词可配置

## 引言

本需求旨在将系统中硬编码的AI提示词（Prompt）提取出来，支持管理员在后台动态配置，以便灵活调整AI评分、评语生成等功能的输出质量和风格，无需修改代码即可适应不同场景需求。

当前系统中，所有AI提示词硬编码在 `server/src/utils/ai.js` 文件中，包括简历评分、二次评分、岗位匹配、面试参考、面试评语、综合评价等8个场景的提示词。

## 产品愿景对齐

本项目是一个求职面试辅助系统，AI功能是其核心能力。将提示词配置化可以提升系统的灵活性和可维护性，使管理员能够根据不同院校、不同专业的特点，调整AI评分标准，更好地服务学生求职准备。

## 需求

### 需求1：提示词管理列表

**用户故事：** 作为管理员，我想要查看所有AI提示词的列表，以便了解当前配置了哪些场景的提示词。

#### 验收标准

1. WHEN 管理员访问AI配置页面 THEN 系统 SHALL 显示"提示词配置"选项卡/区域
2. WHEN 页面加载 THEN 系统 SHALL 显示以下提示词场景列表：
   - 简历初次评分（evaluateResume）
   - 简历二次评分（reEvaluateResume）
   - 岗位匹配评估（evaluateJobMatch）
   - 面试参考生成（generateInterviewReference）
   - 面试评语生成（generateInterviewComment）
   - 综合评价生成（generateFinalFeedback）
   - 简历修改建议（generateResumeModification）
   - 简历简单评语（generateSimpleComment）
3. IF 提示词已配置 THEN 系统 SHALL 显示"已配置"状态标签
4. IF 提示词未配置 THEN 系统 SHALL 显示"使用默认"状态标签

### 需求2：编辑提示词

**用户故事：** 作为管理员，我想要编辑特定场景的AI提示词，以便调整AI的输出风格或评分标准。

#### 验收标准

1. WHEN 管理员点击"编辑"按钮 THEN 系统 SHALL 打开提示词编辑弹窗/页面
2. WHEN 编辑页面加载 THEN 系统 SHALL 显示：
   - 场景名称和描述
   - 提示词内容输入框（支持多行文本）
   - 可用变量占位符说明（如 `{resumeText}`, `{job}` 等）
   - 当前使用的提示词内容（如果是系统默认则显示默认值，如果是已保存则显示已保存值）
3. WHEN 管理员修改提示词并保存 THEN 系统 SHALL 将新提示词保存到数据库
4. WHEN 保存成功 THEN 系统 SHALL 立即生效，后续AI调用使用新提示词
5. IF 管理员将提示词清空并保存 THEN 系统 SHALL 恢复使用系统默认提示词

### 需求3：提示词变量支持

**用户故事：** 作为管理员，我想要在提示词中使用变量占位符，以便AI能够接收动态数据（如简历内容、岗位信息等）。

#### 验收标准

1. WHEN 编辑提示词时 THEN 系统 SHALL 显示该场景支持的变量列表
2. WHEN AI处理请求时 THEN 系统 SHALL 将提示词中的变量占位符替换为实际值
3. IF 变量在提示词中不存在但代码传入 THEN 系统 SHALL 正常处理，不做替换
4. IF 变量在提示词中存在但代码未传入 THEN 系统 SHALL 保留占位符文本

支持的变量映射关系：

| 场景 | 变量名 | 说明 |
|------|--------|------|
| evaluateResume | {resumeText} | 简历文本内容 |
| reEvaluateResume | {resumeText}, {previousScore}, {previousReason}, {previousDimensions} | 简历文本、上次评分、上次理由、上次维度 |
| evaluateJobMatch | {resumeText}, {jobTitle}, {jobCompany}, {jobRequirements}, {jobDescription} | 简历文本、岗位名称、公司、要求、描述 |
| generateInterviewReference | {resumeText}, {jobTitle}, {jobRequirements} | 简历文本、岗位名称、岗位要求 |
| generateInterviewComment | {expressionScore}, {knowledgeScore}, {adaptabilityScore}, {professionalismScore}, {totalScore}, {interviewScore} | 各维度得分 |
| generateFinalFeedback | {resumeScore}, {interviewExpression}, {interviewKnowledge}, {interviewAdaptability}, {interviewProfessionalism}, {jobTitles} | 简历分数、面试各维度、岗位列表 |
| generateResumeModification | {resumeText}, {score} | 简历文本、当前分数 |
| generateSimpleComment | {resumeText}, {score} | 简历文本、当前分数 |

### 需求4：恢复默认提示词

**用户故事：** 作为管理员，我想要一键恢复某个场景的默认提示词，以便在自定义提示词效果不佳时快速恢复。

#### 验收标准

1. WHEN 管理员点击"恢复默认"按钮 THEN 系统 SHALL 弹出确认对话框
2. IF 管理员确认恢复 THEN 系统 SHALL 删除数据库中该场景的自定义提示词
3. WHEN 恢复成功后 THEN 系统 SHALL 该场景立即使用系统默认提示词

### 需求5：提示词预览/测试

**用户故事：** 作为管理员，我想要测试修改后的提示词效果，以便在正式使用前验证提示词质量。

#### 验收标准

1. WHEN 编辑提示词时 THEN 系统 SHALL 显示"测试"按钮
2. WHEN 点击"测试"按钮 THEN 系统 SHALL 弹出测试弹窗
3. WHEN 测试弹窗打开 THEN 系统 SHALL 要求输入测试数据（如简历文本）
4. WHEN 提交测试 THEN 系统 SHALL 使用当前编辑的提示词调用AI
5. WHEN 返回结果 THEN 系统 SHALL 显示AI的输出结果
6. IF 测试失败 THEN 系统 SHALL 显示错误信息

## 非功能性需求

### 代码架构与模块化

- **单一职责原则**：提示词配置逻辑应与AI调用逻辑分离
- **模块化设计**：提示词服务应独立于具体的AI模型实现
- **向后兼容**：系统默认提示词应保留在代码中作为fallback

### 性能

- WHEN 读取提示词时 THEN 系统 SHALL 优先从缓存读取，减少数据库查询
- WHEN 提示词更新时 THEN 系统 SHALL 立即刷新缓存
- IF 提示词缓存未命中 THEN 系统 SHALL 从数据库读取并写入缓存

### 安全性

- IF 非管理员用户 THEN 系统 SHALL 拒绝访问提示词配置接口
- WHEN 保存提示词时 THEN 系统 SHALL 验证输入长度（不超过10000字符）
- WHEN 渲染提示词时 THEN 系统 SHALL 进行XSS过滤

### 可靠性

- IF 数据库中提示词为空或损坏 THEN 系统 SHALL 自动使用默认提示词
- WHEN 使用自定义提示词导致AI调用失败时 THEN 系统 SHALL 自动回退到默认提示词并重试一次
- IF 提示词中包含未知变量 THEN 系统 SHALL 保留原样不做替换（不抛错）

### 可用性

- WHEN 编辑提示词时 THEN 系统 SHALL 提供语法高亮显示变量占位符
- WHEN 提示词较长时 THEN 系统 SHALL 提供文本框自动扩展功能
- WHEN 保存失败时 THEN 系统 SHALL 保留用户输入，不丢失编辑内容
