# 项目模块化结构说明

## 目录结构

```
web/
├── index.html              # 主页面
├── app.js                  # 主应用文件（保留兼容性）
├── styles.css              # 主样式文件（保留兼容性）
│
├── js/                     # JavaScript模块目录
│   ├── core/               # 核心模块
│   │   └── main.js         # 主入口和模块加载器
│   │
│   └── modules/            # 功能模块
│       ├── ai-chat.js      # AI聊天核心模块
│       ├── ai-chat-ui.js   # AI聊天UI模块
│       ├── connection.js   # 连接管理模块（待实现）
│       ├── monitor.js      # 性能监控模块（待实现）
│       ├── udf.js          # UDF函数管理模块（待实现）
│       ├── settings.js     # 系统设置模块（待实现）
│       └── ...
│
└── css/                    # CSS模块目录
    └── modules/            # 样式模块
        ├── variables.css   # 全局变量和基础样式 ✅
        ├── ai-chat.css     # AI聊天样式 ✅
        ├── connection.css  # 连接管理样式 ✅
        ├── monitor.css     # 性能监控样式 ✅
        └── ...
```

## 已实现的模块

### 1. AI聊天模块 ✅
- **文件**: `js/modules/ai-chat.js`, `js/modules/ai-chat-ui.js`
- **样式**: `css/modules/ai-chat.css`
- **功能**:
  - DeepSeek API集成
  - 对话聊天功能
  - 特殊指令执行
  - 快捷指令面板

### 2. 连接管理模块 ✅
- **文件**: `js/modules/connection.js`
- **样式**: `css/modules/connection.css`
- **功能**:
  - 客户端/服务器模式切换
  - 连接建立和断开
  - 连接状态管理
  - UI状态更新

### 3. 性能监控模块 ✅
- **文件**: `js/modules/monitor.js`
- **样式**: `css/modules/monitor.css`
- **功能**:
  - 实时数据采集
  - 统计数据更新
  - 图表数据管理
  - 监控启动/停止

### 特殊指令列表

| 指令 | 功能 |
|------|------|
| 连接 | 跳转到连接管理页面 |
| 监控 | 跳转到性能监控页面 |
| 配置 | 跳转到UDT配置页面 |
| 传输 | 跳转到数据传输页面 |
| 日志 | 跳转到系统日志页面 |
| 清空日志 | 清空系统日志 |
| 导出数据 | 导出所有数据 |
| 开始监控 | 启动性能监控 |
| 停止监控 | 停止性能监控 |
| 建立连接 | 建立UDT连接 |
| 断开连接 | 断开UDT连接 |

## 待重构的模块

以下模块目前仍在 `app.js` 中，建议逐步拆分：

1. **连接管理模块** (`connection.js`) ✅ 已完成
2. **性能监控模块** (`monitor.js`) ✅ 已完成

3. **UDF函数模块** (`udf.js`)
   - 函数创建、编辑、删除
   - 函数测试
   - 函数导入/导出

4. **数据管道模块** (`pipeline.js`)
   - 管道配置
   - 数据处理链
   - 管道测试

5. **系统设置模块** (`settings.js`)
   - 设置管理
   - 配置保存/加载
   - 主题切换

6. **日志模块** (`logs.js`)
   - 日志记录
   - 日志显示
   - 日志导出

## 使用方式

### 当前方式（兼容模式）
```html
<script src="app.js"></script>
```

### 模块化方式（推荐）
```html
<!-- 核心模块 -->
<script src="js/core/main.js"></script>

<!-- 功能模块 -->
<script src="js/modules/ai-chat.js"></script>
<script src="js/modules/ai-chat-ui.js"></script>
<!-- ... 其他模块 ... -->

<!-- 主应用 -->
<script src="app.js"></script>
```

## 模块开发规范

### 1. 模块结构
```javascript
class ModuleName {
    constructor(udtConsole) {
        this.udtConsole = udtConsole;
        // 初始化
    }

    init() {
        // 模块初始化
    }

    // 其他方法...
}
```

### 2. 导出方式
```javascript
// 浏览器环境
if (typeof window !== 'undefined') {
    window.ModuleName = ModuleName;
}

// Node.js环境（可选）
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ModuleName;
}
```

### 3. 样式文件
- 每个模块对应一个CSS文件
- 使用CSS变量保持主题一致性
- 遵循BEM命名规范

## 重构计划

### 阶段1: 基础模块化 ✅
- [x] 创建模块目录结构
- [x] 实现AI聊天模块
- [x] 创建模块加载器

### 阶段2: 核心功能模块化 ✅
- [x] 拆分连接管理模块
- [x] 拆分性能监控模块
- [x] 开始拆分样式文件
- [ ] 拆分UDF函数模块

### 阶段3: 完整模块化
- [ ] 拆分所有功能模块
- [ ] 实现动态模块加载
- [ ] 优化代码结构

## 注意事项

1. **向后兼容**: 保持 `app.js` 的完整功能，确保现有代码正常工作
2. **渐进式重构**: 逐步拆分模块，不要一次性重构所有代码
3. **测试验证**: 每个模块拆分后都要进行功能测试
4. **文档更新**: 及时更新相关文档

