# 替换原生弹窗实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将项目中剩余的原生 `confirm()` 和 `alert()` 调用替换为自定义弹窗 `$confirm` 和 `$alert`

**Architecture:** 使用现有 `useDialog.js` 提供的 `$alert` 和 `$confirm` 方法，通过 `proxy` 对象调用。ReviewView.vue 已有 `proxy` 引用，只需修改调用方式；LogsView.vue 需要添加 `getCurrentInstance` 导入。

**Tech Stack:** Vue 3, JavaScript

---

## 文件结构

| 文件 | 操作 | 说明 |
|------|------|------|
| `src/views/teacher/ReviewView.vue` | 修改 | 替换 2 处 `confirm()` 为 `proxy.$confirm()` |
| `src/views/admin/LogsView.vue` | 修改 | 添加 `getCurrentInstance` 导入和 `proxy` 定义，替换 2 处 `alert()` |

---

## Task 1: 修改 ReviewView.vue 批量审核确认弹窗

**Files:**
- 修改: `src/views/teacher/ReviewView.vue:614-619`

**前置检查:**
- 文件第 325 行已有 `import { ..., getCurrentInstance } from 'vue'`
- 文件第 329 行已有 `const { proxy } = getCurrentInstance()`

- [ ] **Step 1: 修改批量通过确认弹窗**

将第 616 行:
```javascript
    if (!confirm(`确定要通过选中的 ${selectedIds.value.length} 条记录吗？\n\n（批量通过不会修改简历成绩，如需修改请单独操作）`)) return
```

修改为:
```javascript
    try {
      await proxy.$confirm(`确定要通过选中的 ${selectedIds.value.length} 条记录吗？\n\n（批量通过不会修改简历成绩，如需修改请单独操作）`)
    } catch {
      return
    }
```

- [ ] **Step 2: 修改批量拒绝确认弹窗**

将第 618 行:
```javascript
    if (!confirm(`确定要拒绝选中的 ${selectedIds.value.length} 条记录吗？`)) return
```

修改为:
```javascript
    try {
      await proxy.$confirm(`确定要拒绝选中的 ${selectedIds.value.length} 条记录吗？`)
    } catch {
      return
    }
```

- [ ] **Step 3: 验证修改**

检查修改后的代码块应如下:
```javascript
  // 批量通过暂时不支持修改成绩，使用确认框
  if (action === 'pass') {
    try {
      await proxy.$confirm(`确定要通过选中的 ${selectedIds.value.length} 条记录吗？\n\n（批量通过不会修改简历成绩，如需修改请单独操作）`)
    } catch {
      return
    }
  } else {
    try {
      await proxy.$confirm(`确定要拒绝选中的 ${selectedIds.value.length} 条记录吗？`)
    } catch {
      return
    }
  }
```

- [ ] **Step 4: Commit**

```bash
git add src/views/teacher/ReviewView.vue
git commit -m "refactor: 批量审核确认弹窗使用自定义弹窗替代原生 confirm"
```

---

## Task 2: 修改 LogsView.vue 添加 proxy 支持

**Files:**
- 修改: `src/views/admin/LogsView.vue:121` (import)
- 修改: 在 script setup 内添加 `const { proxy } = getCurrentInstance()`
- 修改: `src/views/admin/LogsView.vue:251` (alert)
- 修改: `src/views/admin/LogsView.vue:287` (alert)

**前置检查:**
- 第 121 行当前为: `import { ref, onMounted, computed, watch } from 'vue'`
- 没有 `getCurrentInstance` 导入
- 没有 `proxy` 定义

- [ ] **Step 1: 添加 getCurrentInstance 导入**

将第 121 行:
```javascript
import { ref, onMounted, computed, watch } from 'vue'
```

修改为:
```javascript
import { ref, onMounted, computed, watch, getCurrentInstance } from 'vue'
```

- [ ] **Step 2: 添加 proxy 定义**

在 script setup 开始处（建议第 122 行后，其他 ref 定义之前）添加:
```javascript
const { proxy } = getCurrentInstance()
```

- [ ] **Step 3: 修改未登录提示弹窗**

将第 251 行:
```javascript
      alert('请先登录')
```

修改为:
```javascript
      proxy.$alert('请先登录')
```

- [ ] **Step 4: 修改导出失败提示弹窗**

将第 287 行:
```javascript
    alert('导出失败: ' + error.message)
```

修改为:
```javascript
    await proxy.$alert('导出失败: ' + error.message)
```

- [ ] **Step 5: Commit**

```bash
git add src/views/admin/LogsView.vue
git commit -m "refactor: 日志页面使用自定义弹窗替代原生 alert"
```

---

## Task 3: 手动测试验证

**Files:** N/A (手动测试)

- [ ] **Step 1: 启动开发服务器**

```bash
npm run dev
```

- [ ] **Step 2: 测试 ReviewView.vue 批量审核**

1. 以教师身份登录
2. 进入审核页面
3. 选择多条记录
4. 点击"批量通过"或"批量拒绝"
5. 验证: 弹出自定义确认框（非浏览器原生）
6. 验证: 点击"取消"后不执行操作
7. 验证: 点击"确定"后执行操作

- [ ] **Step 3: 测试 LogsView.vue 导出失败提示**

1. 以管理员身份登录
2. 进入日志页面
3. 触发导出失败（如断网或修改接口返回错误）
4. 验证: 弹出自定义 alert 弹窗（非浏览器原生）

- [ ] **Step 4: 代码检查**

```bash
# 检查是否还有剩余的原生弹窗调用
grep -n "confirm(" src/views/teacher/ReviewView.vue
grep -n "alert(" src/views/admin/LogsView.vue

# 期望: 没有匹配结果（排除注释和字符串内的）
```

---

## Self-Review Checklist

**Spec 覆盖检查:**
- [x] ReviewView.vue confirm() 替换 - Task 1
- [x] LogsView.vue alert() 替换 - Task 2
- [x] LogsView.vue proxy 支持 - Task 2 Step 1-2

**Placeholder 检查:**
- [x] 无 "TBD"/"TODO"
- [x] 无 "implement later"
- [x] 每个步骤都有明确的代码示例
- [x] 文件路径准确

**类型一致性:**
- [x] `$confirm` 返回 Promise，使用 try/catch 处理取消
- [x] `$alert` 返回 Promise，支持 await
