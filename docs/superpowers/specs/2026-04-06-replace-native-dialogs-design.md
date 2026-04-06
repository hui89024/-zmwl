# 使用自定义弹窗替代浏览器原生 confirm 和 alert

## 设计日期
2026-04-06

## 背景
项目已有一套自定义弹窗系统（Modal.vue + useDialog.js），支持 alert、confirm、prompt 三种类型。但仍有少数地方使用原生弹窗，需要统一替换为自定义弹窗。

## 目标
- 统一项目中所有弹窗交互，使用自定义弹窗替代原生弹窗
- 保持与现有代码风格一致
- 最小化改动范围

## 现状分析

### 当前自定义弹窗系统
- `Modal.vue` - 弹窗组件，支持 alert/confirm/prompt 三种类型
- `useDialog.js` - 提供 `$alert`, `$confirm`, `$prompt` 方法
- 大部分视图已通过 `proxy.$alert/$confirm` 使用自定义弹窗

### 待替换的原生弹窗

#### 1. ReviewView.vue (src/views/teacher/ReviewView.vue)
- 位置：第 616 行、第 618 行
- 类型：`confirm()`
- 场景：批量审核时确认通过/拒绝操作

#### 2. LogsView.vue (src/views/admin/LogsView.vue)
- 位置：第 251 行、第 287 行
- 类型：`alert()`
- 场景：未登录提示、导出失败提示

## 设计方案

### 方案选择：最小改动方案

保持与项目现有模式一致，通过 `proxy.$alert/$confirm` 调用自定义弹窗。

### 具体改动

#### ReviewView.vue

**第 614-619 行修改为：**

```javascript
// 批量通过
if (action === 'pass') {
  try {
    await proxy.$confirm(`确定要通过选中的 ${selectedIds.value.length} 条记录吗？\n\n（批量通过不会修改简历成绩，如需修改请单独操作）`)
  } catch {
    return
  }
} else {
  // 批量拒绝
  try {
    await proxy.$confirm(`确定要拒绝选中的 ${selectedIds.value.length} 条记录吗？`)
  } catch {
    return
  }
}
```

#### LogsView.vue

**添加导入：**
```javascript
import { getCurrentInstance } from 'vue'

const { proxy } = getCurrentInstance()
```

**第 251 行修改为：**
```javascript
proxy.$alert('请先登录')
```

**第 287 行修改为：**
```javascript
await proxy.$alert('导出失败: ' + error.message)
```

## 技术细节

### 错误处理
- `$confirm` 使用 try/catch 模式处理用户取消操作
- `$alert` 返回 Promise，支持 await 等待用户确认

### 现有导入检查
ReviewView.vue 已有 `getCurrentInstance` 导入，无需修改。

## 验证标准

- [ ] ReviewView.vue 中的批量通过/拒绝使用自定义弹窗
- [ ] LogsView.vue 中的未登录提示使用自定义弹窗
- [ ] LogsView.vue 中的导出失败提示使用自定义弹窗
- [ ] 所有弹窗样式与项目其他弹窗一致
- [ ] 用户取消操作时功能正常（不执行后续操作）
