# UDT (UDP-based Data Transfer) High-Speed Reliable Network Data Transfer System

[![License](https://img.shields.io/badge/license-BSD-blue.svg)](LICENSE.txt)
[![Version](https://img.shields.io/badge/version-4.11-green.svg)](RELEASE_NOTES.txt)

UDT is a high-performance data transfer protocol library based on UDP, designed for reliable data transmission in high-speed network environments. This project includes the UDT core library, example programs, and a feature-rich Web console interface.

## 📋 Table of Contents

- [Project Overview](#project-overview)
- [Key Features](#key-features)
- [Project Structure](#project-structure)
- [Quick Start](#quick-start)
- [Build Instructions](#build-instructions)
- [Usage Examples](#usage-examples)
- [Web Console](#web-console)
- [Documentation](#documentation)
- [License](#license)
- [Contributing](#contributing)

## Project Overview

UDT (UDP-based Data Transfer) is a high-performance data transfer protocol library developed by the University of Illinois, with version 4 maintained by Google. It provides reliable data transmission services over UDP, particularly suitable for:

- Data transmission in high-speed network environments
- Large file transfers
- High Bandwidth-Delay Product (BDP) networks
- Scenarios requiring reliable transmission without TCP congestion control

This project extends UDT 4.11 with a modern Web console interface, providing visual connection management, performance monitoring, data transmission, and AI assistant features.

## Key Features

### Core Features

- ✅ **Reliable Data Transfer**: Reliable transmission protocol based on UDP
- ✅ **High Performance**: Optimized congestion control and flow control algorithms
- ✅ **Cross-Platform Support**: Supports Linux, Windows, macOS, BSD, and other operating systems
- ✅ **Large File Transfer**: Efficient file transfer capabilities
- ✅ **Flexible Configuration**: Rich socket options and parameter configuration
- ✅ **Event-Driven**: Supports epoll and select event models

### Web Console Features

- 🔌 **Connection Management**: Client/server mode switching, real-time connection status display
- ⚙️ **UDT Configuration**: Visual configuration of MSS, buffer, bandwidth, and other parameters
- 📡 **Data Transmission**: Text data and file transfer functionality
- 📊 **Performance Monitoring**: Real-time display of send/receive rates, RTT, congestion window, and other statistics
- 📝 **System Logging**: Real-time log recording and export functionality
- 🔧 **UDF User-Defined Functions**: Support for creating, editing, and testing custom data processing functions
- 🔄 **Data Transformation Pipeline**: Flexible data processing pipeline configuration
- 🤖 **AI Assistant**: DeepSeek API integration for intelligent conversation and quick operations

## Project Structure

```
Wbb-UDT4/
├── src/                    # UDT core source code
│   ├── api.cpp/h          # UDT API implementation
│   ├── core.cpp/h         # Core transmission logic
│   ├── channel.cpp/h      # Channel management
│   ├── ccc.cpp/h          # Congestion control
│   ├── epoll.cpp/h        # epoll event handling
│   └── ...
├── app/                    # Example programs
│   ├── appclient.cpp      # Client example
│   ├── appserver.cpp      # Server example
│   ├── sendfile.cpp       # File sending example
│   ├── recvfile.cpp       # File receiving example
│   └── test.cpp           # Test program
├── web/                    # Web console
│   ├── index.html         # Main page
│   ├── app.js             # Application logic
│   ├── js/                # JavaScript modules
│   │   ├── core/          # Core modules
│   │   └── modules/        # Feature modules
│   ├── css/               # Stylesheets
│   └── ...
├── doc/                    # Documentation (HTML format)
├── win/                    # Windows Visual C++ project files
├── Makefile               # Build configuration
├── LICENSE.txt            # License
└── README_EN.md           # This file
```

## Quick Start

### System Requirements

- **Operating System**: Linux, Windows, macOS, or BSD
- **Compiler**: GCC 4.0+, Visual C++, or Clang
- **Build Tool**: GNU Make (BSD users need GNU Make)
- **Browser**: Chrome, Firefox, or Edge (for Web console)

### Building UDT Library

#### Linux/macOS/BSD

```bash
# Basic build (32-bit Linux)
make

# Specify OS and architecture
make -e os=OSX arch=POWERPC      # macOS PowerPC
make -e os=BSD arch=IA32         # BSD 32-bit
make -e os=LINUX arch=AMD64      # Linux 64-bit
```

**Supported Operating Systems**:
- `LINUX` (default)
- `BSD`
- `OSX`

**Supported Architectures**:
- `IA32` (default, 32-bit)
- `POWERPC`
- `IA64`
- `AMD64`

#### Windows

Open the `win/udt.sln` solution file in Visual Studio to build.

### Building Example Programs

```bash
cd app
make
```

After compilation, executables will be generated in the `app/` directory.

## Usage Examples

### Basic Client-Server Communication

**Server** (`appserver`):
```bash
./appserver [port]
# Default port: 9000
```

**Client** (`appclient`):
```bash
./appclient server_ip server_port
# Example: ./appclient 127.0.0.1 9000
```

### File Transfer

**Send File** (`sendfile`):
```bash
./sendfile [server_port]
```

**Receive File** (`recvfile`):
```bash
./recvfile server_ip server_port remote_filename local_filename
```

### C++ Code Example

```cpp
#include <udt.h>
#include <iostream>

using namespace std;

int main() {
    // Initialize UDT library
    UDT::startup();
    
    // Create UDT socket
    UDTSOCKET serv = UDT::socket(AF_INET, SOCK_STREAM, 0);
    
    // Bind address
    sockaddr_in my_addr;
    my_addr.sin_family = AF_INET;
    my_addr.sin_port = htons(9000);
    my_addr.sin_addr.s_addr = INADDR_ANY;
    UDT::bind(serv, (sockaddr*)&my_addr, sizeof(my_addr));
    
    // Listen for connections
    UDT::listen(serv, 10);
    
    // Accept connection
    sockaddr_in their_addr;
    int addr_len = sizeof(their_addr);
    UDTSOCKET recver = UDT::accept(serv, (sockaddr*)&their_addr, &addr_len);
    
    // Receive data
    char data[1024];
    int recv_size = UDT::recv(recver, data, sizeof(data), 0);
    
    // Cleanup
    UDT::close(recver);
    UDT::close(serv);
    UDT::cleanup();
    
    return 0;
}
```

## Web Console

### Starting the Web Console

#### Method 1: Using Startup Scripts (Recommended)

**Windows**:
```bash
cd web
start.bat
```

**Linux/macOS**:
```bash
cd web
chmod +x start.sh
./start.sh
```

#### Method 2: Using Python HTTP Server

```bash
cd web
python -m http.server 8000
```

Then access in browser: `http://localhost:8000`

### Web Console Features

1. **Connection Management**
   - Switch between client/server modes
   - Configure server address and port
   - Establish and disconnect connections

2. **UDT Configuration**
   - MSS (Maximum Segment Size)
   - Send/receive buffer sizes
   - UDP buffer configuration
   - Maximum bandwidth limit

3. **Data Transmission**
   - Text data sending and receiving
   - File transfer (demo mode)

4. **Performance Monitoring**
   - Real-time send/receive rates (Mbps)
   - RTT (Round-Trip Time)
   - Congestion window size
   - Packet statistics (sent, received, lost, retransmitted)

5. **UDF User-Defined Functions**
   - Create, edit, delete custom functions
   - Function types: transform, filter, aggregate, validate
   - Function template library
   - Function testing

6. **Data Transformation Pipeline**
   - Pre-send/post-receive data processing
   - Function chain configuration
   - Pipeline testing

7. **AI Assistant**
   - DeepSeek API integration
   - Intelligent conversation
   - Quick command execution

For detailed usage instructions, please refer to [web/README.md](web/README.md) and [web/启动说明.md](web/启动说明.md).

## Documentation

- **API Documentation**: See `doc/index.htm` (requires JavaScript-enabled browser)
- **Web Console Documentation**: [web/README.md](web/README.md)
- **Module Structure**: [web/MODULE_STRUCTURE.md](web/MODULE_STRUCTURE.md)
- **Release Notes**: [RELEASE_NOTES.txt](RELEASE_NOTES.txt)

## License

This project is licensed under the BSD License. See [LICENSE.txt](LICENSE.txt) for details.

**Copyright**:
- Copyright (c) 2001 - 2011, The Board of Trustees of the University of Illinois
- Copyright (c) 2011 - 2012, Google, Inc.

## Contributing

Issues and Pull Requests are welcome!

### Reporting Issues

If you find any issues, please report them via:
- [UDT Project Forum](https://sourceforge.net/projects/udt/forums)
- GitHub Issues (if the project is hosted on GitHub)

### Development Guide

1. Fork the project
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## Related Links

- [UDT Official Website](http://udt.sf.net)
- [UDT Project Page](https://sourceforge.net/projects/udt/)
- [UDT Documentation](http://udt.sf.net/doc.html)

## Authors

- **Yunhong Gu** - Original UDT author - [yunhong.gu@gmail.com](mailto:yunhong.gu@gmail.com)
- **Google, Inc.** - UDT 4.x maintainer

## Acknowledgments

Thanks to all developers and users who have contributed to the UDT project.

---

**Note**: The Web console is currently a demo version. Actual data transmission requires backend UDT service support. Future plans include integrating a WebAssembly version of the UDT library for true browser-side data transmission.

