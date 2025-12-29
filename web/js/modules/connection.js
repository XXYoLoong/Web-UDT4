// 连接管理模块
class ConnectionModule {
    constructor(udtConsole) {
        this.udtConsole = udtConsole;
        this.isConnected = false;
        this.isServer = false;
    }

    init() {
        this.setupEventListeners();
        this.updateUI();
    }

    setupEventListeners() {
        // 连接按钮
        const connectBtn = document.getElementById('connectBtn');
        if (connectBtn) {
            connectBtn.addEventListener('click', () => this.connect());
        }

        // 断开按钮
        const disconnectBtn = document.getElementById('disconnectBtn');
        if (disconnectBtn) {
            disconnectBtn.addEventListener('click', () => this.disconnect());
        }

        // 启动服务器按钮
        const startServerBtn = document.getElementById('startServerBtn');
        if (startServerBtn) {
            startServerBtn.addEventListener('click', () => this.startServer());
        }

        // 停止服务器按钮
        const stopServerBtn = document.getElementById('stopServerBtn');
        if (stopServerBtn) {
            stopServerBtn.addEventListener('click', () => this.stopServer());
        }

        // 模式选择
        const modeSelect = document.getElementById('modeSelect');
        if (modeSelect) {
            modeSelect.addEventListener('change', () => this.updateUI());
        }
    }

    connect() {
        const serverAddr = document.getElementById('serverAddr')?.value || '127.0.0.1';
        const serverPort = parseInt(document.getElementById('serverPort')?.value || '9000');

        if (!serverAddr || !serverPort) {
            this.udtConsole?.log('请输入服务器地址和端口', 'error');
            return;
        }

        this.isConnected = true;
        this.isServer = false;
        this.udtConsole.isConnected = true;
        this.udtConsole.isServer = false;

        this.updateConnectionStatus('connected', `已连接到 ${serverAddr}:${serverPort}`);
        this.updateUI();
        this.udtConsole?.log(`已连接到服务器 ${serverAddr}:${serverPort}`, 'success');
        this.udtConsole?.recordAudit?.('connection', `连接到 ${serverAddr}:${serverPort}`, true);
    }

    disconnect() {
        this.isConnected = false;
        this.udtConsole.isConnected = false;

        this.updateConnectionStatus('disconnected', '未连接');
        this.updateUI();
        this.udtConsole?.log('已断开连接', 'info');
        this.udtConsole?.recordAudit?.('connection', '断开连接', true);
    }

    startServer() {
        const serverPort = parseInt(document.getElementById('serverPort')?.value || '9000');

        if (!serverPort) {
            this.udtConsole?.log('请输入服务器端口', 'error');
            return;
        }

        this.isServer = true;
        this.isConnected = true;
        this.udtConsole.isServer = true;
        this.udtConsole.isConnected = true;

        this.updateConnectionStatus('connected', `服务器运行在端口 ${serverPort}`);
        this.updateUI();
        this.udtConsole?.log(`服务器已启动，监听端口 ${serverPort}`, 'success');
        this.udtConsole?.recordAudit?.('connection', `启动服务器端口 ${serverPort}`, true);
    }

    stopServer() {
        this.isServer = false;
        this.isConnected = false;
        this.udtConsole.isServer = false;
        this.udtConsole.isConnected = false;

        this.updateConnectionStatus('disconnected', '未连接');
        this.updateUI();
        this.udtConsole?.log('服务器已停止', 'info');
        this.udtConsole?.recordAudit?.('connection', '停止服务器', true);
    }

    updateConnectionStatus(status, text) {
        const statusIndicator = document.getElementById('connectionStatus');
        if (!statusIndicator) return;

        const dot = statusIndicator.querySelector('.status-dot');
        if (dot) {
            dot.className = 'status-dot';
            dot.classList.add(status === 'connected' ? 'connected' : 'disconnected');
        }

        const textSpan = statusIndicator.querySelector('span:last-child');
        if (textSpan && textSpan !== dot) {
            textSpan.textContent = text;
        }
    }

    updateUI() {
        const modeSelect = document.getElementById('modeSelect');
        const isClient = !modeSelect || modeSelect.value === 'client';

        const connectBtn = document.getElementById('connectBtn');
        const disconnectBtn = document.getElementById('disconnectBtn');
        const startServerBtn = document.getElementById('startServerBtn');
        const stopServerBtn = document.getElementById('stopServerBtn');

        if (connectBtn) {
            connectBtn.disabled = !isClient || this.isConnected;
        }
        if (disconnectBtn) {
            disconnectBtn.disabled = !this.isConnected;
        }
        if (startServerBtn) {
            startServerBtn.disabled = isClient || this.isServer;
        }
        if (stopServerBtn) {
            stopServerBtn.disabled = !this.isServer;
        }

        // 更新仪表板状态
        const dashboardStatus = document.getElementById('dashboardConnectionStatus');
        if (dashboardStatus) {
            dashboardStatus.textContent = this.isConnected ? '已连接' : '未连接';
        }
    }
}

// 导出模块
if (typeof window !== 'undefined') {
    window.ConnectionModule = ConnectionModule;
}
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ConnectionModule;
}

