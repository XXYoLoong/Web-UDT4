# UDT (UDP-based Data Transfer) 高速可靠网络数据传输系统

[![License](https://img.shields.io/badge/license-BSD-blue.svg)](LICENSE.txt)
[![Version](https://img.shields.io/badge/version-4.11-green.svg)](RELEASE_NOTES.txt)

UDT 是一个基于 UDP 的高性能数据传输协议库，专为高速网络环境下的可靠数据传输而设计。本项目包含 UDT 核心库、示例程序以及功能丰富的 Web 控制台界面。

## 📋 目录

- [项目简介](#项目简介)
- [主要特性](#主要特性)
- [项目结构](#项目结构)
- [快速开始](#快速开始)
- [编译说明](#编译说明)
- [使用示例](#使用示例)
- [Web 控制台](#web-控制台)
- [文档](#文档)
- [许可证](#许可证)
- [贡献](#贡献)

## 项目简介

UDT (UDP-based Data Transfer) 是由伊利诺伊大学开发的高性能数据传输协议库，版本 4 由 Google 继续维护。它通过 UDP 协议提供可靠的数据传输服务，特别适用于：

- 高速网络环境下的数据传输
- 大文件传输
- 高带宽延迟积（BDP）网络
- 需要可靠传输但不需要 TCP 拥塞控制的场景

本项目在 UDT 4.11 的基础上，增加了现代化的 Web 控制台界面，提供可视化的连接管理、性能监控、数据传输和 AI 智能助手等功能。

## 主要特性

### 核心功能

- ✅ **可靠数据传输**：基于 UDP 的可靠传输协议
- ✅ **高性能**：优化的拥塞控制和流量控制算法
- ✅ **跨平台支持**：支持 Linux、Windows、macOS、BSD 等操作系统
- ✅ **大文件传输**：支持高效的文件传输功能
- ✅ **灵活配置**：丰富的套接字选项和参数配置
- ✅ **事件驱动**：支持 epoll 和 select 事件模型

### Web 控制台功能

- 🔌 **连接管理**：客户端/服务器模式切换，实时连接状态显示
- ⚙️ **UDT 配置**：MSS、缓冲区、带宽等参数可视化配置
- 📡 **数据传输**：文本数据和文件传输功能
- 📊 **性能监控**：实时显示发送/接收速率、RTT、拥塞窗口等统计信息
- 📝 **系统日志**：实时日志记录和导出功能
- 🔧 **UDF 用户自定义函数**：支持创建、编辑、测试自定义数据处理函数
- 🔄 **数据转换管道**：灵活的数据处理管道配置
- 🤖 **AI 智能助手**：集成 DeepSeek API，提供智能对话和快捷操作

## 项目结构

```
Wbb-UDT4/
├── src/                    # UDT 核心源代码
│   ├── api.cpp/h          # UDT API 实现
│   ├── core.cpp/h         # 核心传输逻辑
│   ├── channel.cpp/h      # 通道管理
│   ├── ccc.cpp/h          # 拥塞控制
│   ├── epoll.cpp/h        # epoll 事件处理
│   └── ...
├── app/                    # 示例程序
│   ├── appclient.cpp      # 客户端示例
│   ├── appserver.cpp      # 服务器示例
│   ├── sendfile.cpp       # 文件发送示例
│   ├── recvfile.cpp       # 文件接收示例
│   └── test.cpp           # 测试程序
├── web/                    # Web 控制台
│   ├── index.html         # 主页面
│   ├── app.js             # 应用逻辑
│   ├── js/                # JavaScript 模块
│   │   ├── core/          # 核心模块
│   │   └── modules/       # 功能模块
│   ├── css/               # 样式文件
│   └── ...
├── doc/                    # 文档（HTML 格式）
├── win/                    # Windows Visual C++ 项目文件
├── Makefile               # 编译配置
├── LICENSE.txt            # 许可证
└── README.md              # 本文件
```

## 快速开始

### 系统要求

- **操作系统**：Linux、Windows、macOS 或 BSD
- **编译器**：GCC 4.0+、Visual C++ 或 Clang
- **构建工具**：GNU Make（BSD 用户需要使用 GNU Make）
- **浏览器**：Chrome、Firefox 或 Edge（用于 Web 控制台）

### 编译 UDT 库

#### Linux/macOS/BSD

```bash
# 基本编译（32位 Linux）
make

# 指定操作系统和架构
make -e os=OSX arch=POWERPC      # macOS PowerPC
make -e os=BSD arch=IA32         # BSD 32位
make -e os=LINUX arch=AMD64      # Linux 64位
```

**支持的操作系统**：
- `LINUX`（默认）
- `BSD`
- `OSX`

**支持的架构**：
- `IA32`（默认，32位）
- `POWERPC`
- `IA64`
- `AMD64`

#### Windows

使用 Visual Studio 打开 `win/udt.sln` 解决方案文件进行编译。

### 编译示例程序

```bash
cd app
make
```

编译完成后，可执行文件将生成在 `app/` 目录下。

## 使用示例

### 基本客户端-服务器通信

**服务器端**（`appserver`）：
```bash
./appserver [端口号]
# 默认端口：9000
```

**客户端**（`appclient`）：
```bash
./appclient 服务器IP 服务器端口
# 例如：./appclient 127.0.0.1 9000
```

### 文件传输

**发送文件**（`sendfile`）：
```bash
./sendfile [服务器端口]
```

**接收文件**（`recvfile`）：
```bash
./recvfile 服务器IP 服务器端口 远程文件名 本地文件名
```

### C++ 代码示例

```cpp
#include <udt.h>
#include <iostream>

using namespace std;

int main() {
    // 初始化 UDT 库
    UDT::startup();
    
    // 创建 UDT 套接字
    UDTSOCKET serv = UDT::socket(AF_INET, SOCK_STREAM, 0);
    
    // 绑定地址
    sockaddr_in my_addr;
    my_addr.sin_family = AF_INET;
    my_addr.sin_port = htons(9000);
    my_addr.sin_addr.s_addr = INADDR_ANY;
    UDT::bind(serv, (sockaddr*)&my_addr, sizeof(my_addr));
    
    // 监听连接
    UDT::listen(serv, 10);
    
    // 接受连接
    sockaddr_in their_addr;
    int addr_len = sizeof(their_addr);
    UDTSOCKET recver = UDT::accept(serv, (sockaddr*)&their_addr, &addr_len);
    
    // 接收数据
    char data[1024];
    int recv_size = UDT::recv(recver, data, sizeof(data), 0);
    
    // 清理
    UDT::close(recver);
    UDT::close(serv);
    UDT::cleanup();
    
    return 0;
}
```

## Web 控制台

### 启动 Web 控制台

#### 方法一：使用启动脚本（推荐）

**Windows**：
```bash
cd web
start.bat
```

**Linux/macOS**：
```bash
cd web
chmod +x start.sh
./start.sh
```

#### 方法二：使用 Python HTTP 服务器

```bash
cd web
python -m http.server 8000
```

然后在浏览器中访问：`http://localhost:8000`

### Web 控制台功能

1. **连接管理**
   - 切换客户端/服务器模式
   - 配置服务器地址和端口
   - 建立和断开连接

2. **UDT 配置**
   - MSS（最大段大小）
   - 发送/接收缓冲区大小
   - UDP 缓冲区配置
   - 最大带宽限制

3. **数据传输**
   - 文本数据发送和接收
   - 文件传输（演示模式）

4. **性能监控**
   - 实时发送/接收速率（Mbps）
   - RTT（往返时延）
   - 拥塞窗口大小
   - 数据包统计（发送、接收、丢失、重传）

5. **UDF 用户自定义函数**
   - 创建、编辑、删除自定义函数
   - 函数类型：转换、过滤、聚合、验证
   - 函数模板库
   - 函数测试功能

6. **数据转换管道**
   - 发送前/接收后数据处理
   - 函数链配置
   - 管道测试

7. **AI 智能助手**
   - DeepSeek API 集成
   - 智能对话
   - 快捷指令执行

详细使用说明请参考 [web/README.md](web/README.md) 和 [web/启动说明.md](web/启动说明.md)。

## 文档

- **API 文档**：查看 `doc/index.htm`（需要浏览器支持 JavaScript）
- **Web 控制台文档**：[web/README.md](web/README.md)
- **模块结构说明**：[web/MODULE_STRUCTURE.md](web/MODULE_STRUCTURE.md)
- **发布说明**：[RELEASE_NOTES.txt](RELEASE_NOTES.txt)

## 许可证

本项目采用 BSD 许可证。详情请参阅 [LICENSE.txt](LICENSE.txt)。

**版权信息**：
- Copyright (c) 2001 - 2011, The Board of Trustees of the University of Illinois
- Copyright (c) 2011 - 2012, Google, Inc.

## 贡献

欢迎提交 Issue 和 Pull Request！

### 报告问题

如发现问题，请通过以下方式报告：
- [UDT 项目论坛](https://sourceforge.net/projects/udt/forums)
- GitHub Issues（如果项目托管在 GitHub）

### 开发指南

1. Fork 本项目
2. 创建特性分支（`git checkout -b feature/AmazingFeature`）
3. 提交更改（`git commit -m 'Add some AmazingFeature'`）
4. 推送到分支（`git push origin feature/AmazingFeature`）
5. 开启 Pull Request

## 相关链接

- [UDT 官方网站](http://udt.sf.net)
- [UDT 项目页面](https://sourceforge.net/projects/udt/)
- [UDT 文档](http://udt.sf.net/doc.html)

## 作者

- **Yunhong Gu** - UDT 原始作者 - [yunhong.gu@gmail.com](mailto:yunhong.gu@gmail.com)
- **Google, Inc.** - UDT 4.x 维护者

## 致谢

感谢所有为 UDT 项目做出贡献的开发者和用户。

---

**注意**：Web 控制台当前为演示版本，实际数据传输需要后端 UDT 服务支持。未来计划集成 WebAssembly 版本的 UDT 库以实现真正的浏览器端数据传输。

