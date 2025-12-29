// 性能监控模块
class MonitorModule {
    constructor(udtConsole) {
        this.udtConsole = udtConsole;
        this.monitorInterval = null;
        this.isMonitoring = false;
    }

    init() {
        this.setupEventListeners();
        this.initChart();
    }

    setupEventListeners() {
        // 开始监控按钮
        const startBtn = document.getElementById('startMonitorBtn');
        if (startBtn) {
            startBtn.addEventListener('click', () => this.startMonitor());
        }

        // 停止监控按钮
        const stopBtn = document.getElementById('stopMonitorBtn');
        if (stopBtn) {
            stopBtn.addEventListener('click', () => this.stopMonitor());
        }

        // 重置统计按钮
        const resetBtn = document.getElementById('resetStatsBtn');
        if (resetBtn) {
            resetBtn.addEventListener('click', () => this.resetStats());
        }

        // 图表切换
        document.querySelectorAll('.chart-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                const chartType = e.target.getAttribute('data-chart');
                if (chartType) {
                    this.switchChart(chartType);
                }
            });
        });
    }

    startMonitor() {
        if (this.isMonitoring) return;

        this.isMonitoring = true;
        const refreshRate = this.udtConsole?.settings?.monitorRefreshRate || 1000;

        this.monitorInterval = setInterval(() => {
            this.updateStats();
        }, refreshRate);

        // 更新按钮状态
        const startBtn = document.getElementById('startMonitorBtn');
        const stopBtn = document.getElementById('stopMonitorBtn');
        if (startBtn) startBtn.disabled = true;
        if (stopBtn) stopBtn.disabled = false;

        this.udtConsole?.log('性能监控已启动', 'success');
    }

    stopMonitor() {
        if (!this.isMonitoring) return;

        this.isMonitoring = false;
        if (this.monitorInterval) {
            clearInterval(this.monitorInterval);
            this.monitorInterval = null;
        }

        // 更新按钮状态
        const startBtn = document.getElementById('startMonitorBtn');
        const stopBtn = document.getElementById('stopMonitorBtn');
        if (startBtn) startBtn.disabled = false;
        if (stopBtn) stopBtn.disabled = true;

        this.udtConsole?.log('性能监控已停止', 'info');
    }

    updateStats() {
        if (!this.udtConsole) return;

        const stats = this.udtConsole.stats || {};
        
        // 更新显示
        this.updateStatDisplay('sendRate', stats.sendRate || 0);
        this.updateStatDisplay('recvRate', stats.recvRate || 0);
        this.updateStatDisplay('rtt', stats.rtt || 0);
        this.updateStatDisplay('cwnd', stats.cwnd || 0);
        this.updateStatDisplay('pktSent', stats.pktSent || 0);
        this.updateStatDisplay('pktRecv', stats.pktRecv || 0);
        this.updateStatDisplay('pktLoss', stats.pktLoss || 0);
        this.updateStatDisplay('pktRetrans', stats.pktRetrans || 0);

        // 更新图表数据
        if (this.udtConsole.renderChart) {
            this.addChartData(stats);
        }
    }

    updateStatDisplay(id, value) {
        const element = document.getElementById(id);
        if (element) {
            if (id === 'sendRate' || id === 'recvRate') {
                element.textContent = value.toFixed(2);
            } else {
                element.textContent = Math.floor(value);
            }
        }
    }

    addChartData(stats) {
        if (!this.udtConsole.seriesData) return;

        const now = Date.now();
        const maxPoints = this.udtConsole.maxDataPoints || 40;

        // 添加新数据点
        this.udtConsole.seriesData.timestamps.push(now);
        this.udtConsole.seriesData.sendRate.push(stats.sendRate || 0);
        this.udtConsole.seriesData.recvRate.push(stats.recvRate || 0);
        this.udtConsole.seriesData.rtt.push(stats.rtt || 0);

        // 限制数据点数量
        if (this.udtConsole.seriesData.timestamps.length > maxPoints) {
            this.udtConsole.seriesData.timestamps.shift();
            this.udtConsole.seriesData.sendRate.shift();
            this.udtConsole.seriesData.recvRate.shift();
            this.udtConsole.seriesData.rtt.shift();
        }

        // 重新渲染图表
        if (this.udtConsole.renderChart) {
            this.udtConsole.renderChart();
        }
    }

    switchChart(type) {
        if (!this.udtConsole) return;

        this.udtConsole.currentChartType = type;

        // 更新标签状态
        document.querySelectorAll('.chart-tab').forEach(tab => {
            tab.classList.toggle('active', tab.getAttribute('data-chart') === type);
        });

        // 重新渲染图表
        if (this.udtConsole.renderChart) {
            this.udtConsole.renderChart();
        }
    }

    resetStats() {
        if (!this.udtConsole) return;

        // 重置统计数据
        this.udtConsole.stats = {
            sendRate: 0,
            recvRate: 0,
            rtt: 0,
            cwnd: 0,
            pktSent: 0,
            pktRecv: 0,
            pktLoss: 0,
            pktRetrans: 0
        };

        // 清空图表数据
        if (this.udtConsole.seriesData) {
            this.udtConsole.seriesData = {
                timestamps: [],
                sendRate: [],
                recvRate: [],
                rtt: [],
                pktSent: [],
                pktRecv: []
            };
        }

        this.updateStats();
        this.udtConsole?.log('统计数据已重置', 'info');
    }

    initChart() {
        // 图表初始化由主应用处理
        // 这里只提供接口
    }
}

// 导出模块
if (typeof window !== 'undefined') {
    window.MonitorModule = MonitorModule;
}
if (typeof module !== 'undefined' && module.exports) {
    module.exports = MonitorModule;
}

