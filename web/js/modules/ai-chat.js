// AI聊天模块 - DeepSeek集成
class AIChatModule {
    constructor(udtConsole) {
        this.udtConsole = udtConsole;
        this.apiKey = 'sk-742e9a23c24a491aaac222a1b9030e2e';
        this.apiUrl = 'https://api.deepseek.com/v1/chat/completions';
        this.conversationHistory = [];
        this.isProcessing = false;
        this.specialCommands = new Map();
        
        // 初始化特殊指令
        this.initSpecialCommands();
    }

    initSpecialCommands() {
        // 定义特殊指令映射
        this.specialCommands.set('连接', () => {
            this.udtConsole.navigateToPage('connection');
            return '已跳转到连接管理页面';
        });
        
        this.specialCommands.set('监控', () => {
            this.udtConsole.navigateToPage('monitor');
            return '已跳转到性能监控页面';
        });
        
        this.specialCommands.set('配置', () => {
            this.udtConsole.navigateToPage('config');
            return '已跳转到UDT配置页面';
        });
        
        this.specialCommands.set('传输', () => {
            this.udtConsole.navigateToPage('data');
            return '已跳转到数据传输页面';
        });
        
        this.specialCommands.set('日志', () => {
            this.udtConsole.navigateToPage('logs');
            return '已跳转到系统日志页面';
        });
        
        this.specialCommands.set('清空日志', () => {
            if (this.udtConsole.clearLog) {
                this.udtConsole.clearLog();
                return '已清空系统日志';
            }
            return '清空日志功能不可用';
        });
        
        this.specialCommands.set('导出数据', () => {
            if (this.udtConsole.exportAllData) {
                this.udtConsole.exportAllData();
                return '正在导出所有数据...';
            }
            return '导出数据功能不可用';
        });
        
        this.specialCommands.set('开始监控', () => {
            const btn = document.getElementById('startMonitorBtn');
            if (btn && !btn.disabled) {
                btn.click();
                return '已启动性能监控';
            }
            return '监控功能不可用或已在运行';
        });
        
        this.specialCommands.set('停止监控', () => {
            const btn = document.getElementById('stopMonitorBtn');
            if (btn && !btn.disabled) {
                btn.click();
                return '已停止性能监控';
            }
            return '监控功能不可用或未运行';
        });
        
        this.specialCommands.set('建立连接', () => {
            const btn = document.getElementById('connectBtn');
            if (btn && !btn.disabled) {
                btn.click();
                return '正在建立连接...';
            }
            return '连接功能不可用或已连接';
        });
        
        this.specialCommands.set('断开连接', () => {
            const btn = document.getElementById('disconnectBtn');
            if (btn && !btn.disabled) {
                btn.click();
                return '正在断开连接...';
            }
            return '断开连接功能不可用或未连接';
        });
    }

    // 检查并执行特殊指令
    checkSpecialCommand(message) {
        const trimmedMsg = message.trim();
        
        // 检查是否匹配特殊指令
        for (const [command, handler] of this.specialCommands.entries()) {
            if (trimmedMsg === command || trimmedMsg.startsWith(command + ' ') || trimmedMsg.endsWith(' ' + command)) {
                try {
                    const result = handler();
                    return { isCommand: true, result };
                } catch (error) {
                    return { isCommand: true, result: `执行指令时出错: ${error.message}` };
                }
            }
        }
        
        return { isCommand: false };
    }

    // 发送消息到DeepSeek API
    async sendMessage(message) {
        if (this.isProcessing) {
            return { error: '正在处理中，请稍候...' };
        }

        // 检查特殊指令
        const commandCheck = this.checkSpecialCommand(message);
        if (commandCheck.isCommand) {
            return { 
                message: commandCheck.result,
                isCommand: true,
                timestamp: new Date().toISOString()
            };
        }

        this.isProcessing = true;

        try {
            // 构建消息历史
            const messages = [
                {
                    role: 'system',
                    content: '你是一个专业的UDT网络传输控制台助手。你可以帮助用户管理网络连接、配置参数、监控性能、处理数据传输等任务。当用户提到特定功能时，你可以提供相关建议和帮助。'
                },
                ...this.conversationHistory.slice(-10), // 只保留最近10条消息
                {
                    role: 'user',
                    content: message
                }
            ];

            const response = await fetch(this.apiUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.apiKey}`
                },
                body: JSON.stringify({
                    model: 'deepseek-chat',
                    messages: messages,
                    temperature: 0.7,
                    max_tokens: 2000,
                    stream: false
                })
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.error?.message || `API错误: ${response.status}`);
            }

            const data = await response.json();
            const aiMessage = data.choices[0]?.message?.content || '抱歉，无法获取回复';

            // 更新对话历史
            this.conversationHistory.push(
                { role: 'user', content: message },
                { role: 'assistant', content: aiMessage }
            );

            // 限制历史记录长度
            if (this.conversationHistory.length > 20) {
                this.conversationHistory = this.conversationHistory.slice(-20);
            }

            return {
                message: aiMessage,
                isCommand: false,
                timestamp: new Date().toISOString()
            };

        } catch (error) {
            console.error('AI聊天错误:', error);
            return {
                error: error.message || '发送消息失败，请检查网络连接和API配置',
                timestamp: new Date().toISOString()
            };
        } finally {
            this.isProcessing = false;
        }
    }

    // 清空对话历史
    clearHistory() {
        this.conversationHistory = [];
    }

    // 获取系统状态信息（用于AI上下文）
    getSystemContext() {
        return {
            isConnected: this.udtConsole.isConnected,
            isServer: this.udtConsole.isServer,
            stats: this.udtConsole.stats || {},
            currentPage: this.udtConsole.currentPage || 'dashboard'
        };
    }
}

// 导出模块
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AIChatModule;
}

