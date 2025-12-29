// AI聊天UI模块
class AIChatUI {
    constructor(aiChatModule) {
        this.aiChatModule = aiChatModule;
        this.isOpen = false;
        this.init();
    }

    init() {
        this.createChatUI();
        this.setupEventListeners();
        // 显示开场白
        this.showWelcomeMessage();
    }

    showWelcomeMessage() {
        // 延迟显示，确保UI已完全加载
        setTimeout(() => {
            const welcomeMessage = '你好！我是UDT网络传输控制台助手，可以帮你管理网络连接、配置参数、监控性能或处理数据传输任务。请告诉我你需要什么帮助？';
            this.addMessage('assistant', welcomeMessage);
        }, 300);
    }

    createChatUI() {
        // 创建AI聊天按钮（添加到导航栏）
        const navbarMenu = document.getElementById('navbarMenu');
        if (navbarMenu) {
            const aiChatLink = document.createElement('a');
            aiChatLink.href = '#ai-chat';
            aiChatLink.className = 'nav-link';
            aiChatLink.setAttribute('data-section', 'ai-chat');
            aiChatLink.innerHTML = `
                <span class="nav-link-icon">🤖</span>
                <span class="nav-link-text">AI助手</span>
            `;
            
            // 插入到日志链接之前
            const logsLink = navbarMenu.querySelector('[data-section="logs"]');
            if (logsLink) {
                navbarMenu.insertBefore(aiChatLink, logsLink);
            } else {
                navbarMenu.appendChild(aiChatLink);
            }
            
            // 确保导航事件绑定
            aiChatLink.addEventListener('click', (e) => {
                e.preventDefault();
                const udtConsole = this.aiChatModule?.udtConsole || window.udtConsole;
                if (udtConsole && udtConsole.navigateToPage) {
                    udtConsole.navigateToPage('ai-chat');
                } else {
                    // 备用方案：直接修改URL
                    window.location.hash = '#ai-chat';
                }
            });
        }

        // 创建AI聊天页面
        const pageContainer = document.getElementById('pageContainer');
        if (pageContainer) {
            const aiChatPage = document.createElement('div');
            aiChatPage.id = 'page-ai-chat';
            aiChatPage.className = 'page-content';
            aiChatPage.innerHTML = `
                <div class="page-header">
                    <div class="page-header-content">
                        <div class="page-header-icon">🤖</div>
                        <div class="page-header-text">
                            <h1>AI助手</h1>
                            <p>DeepSeek智能助手，帮助您管理UDT网络传输控制台</p>
                        </div>
                    </div>
                </div>
                <div class="main-content">
                    <section class="panel ai-chat-panel">
                        <div class="panel-header">
                            <div class="panel-icon minimal-icon"></div>
                            <h2>AI对话</h2>
                            <div class="panel-header-actions">
                                <button id="clearChatBtn" class="btn btn-secondary btn-small">清空对话</button>
                                <button id="showCommandsBtn" class="btn btn-info btn-small">查看指令</button>
                            </div>
                        </div>
                        <div class="ai-chat-container">
                            <div id="aiChatMessages" class="ai-chat-messages"></div>
                            <div class="ai-chat-input-container">
                                <div class="ai-chat-input-wrapper">
                                    <textarea 
                                        id="aiChatInput" 
                                        class="ai-chat-input" 
                                        placeholder="输入消息... (支持特殊指令，输入 /help 查看帮助)"
                                        rows="2"
                                    ></textarea>
                                    <button id="aiChatSendBtn" class="ai-chat-send-btn">
                                        <span class="send-icon">📤</span>
                                    </button>
                                </div>
                                <div class="ai-chat-hints">
                                    <span class="hint-text">💡 提示：输入"连接"、"监控"、"配置"等关键词可快速执行操作</span>
                                </div>
                            </div>
                        </div>
                    </section>
                    
                    <section class="panel ai-commands-panel">
                        <div class="panel-header">
                            <div class="panel-icon minimal-icon"></div>
                            <h2>快捷指令</h2>
                        </div>
                        <div id="aiCommandsList" class="ai-commands-grid"></div>
                    </section>
                </div>
            `;
            pageContainer.appendChild(aiChatPage);
        }

        // 创建指令帮助模态框
        this.createCommandsModal();
    }

    createCommandsModal() {
        const modal = document.createElement('div');
        modal.id = 'aiCommandsModal';
        modal.className = 'modal-overlay';
        modal.style.display = 'none';
        modal.innerHTML = `
            <div class="modal-content ai-commands-modal">
                <div class="modal-header">
                    <h2>可用指令列表</h2>
                    <button class="modal-close" id="closeCommandsModal">✕</button>
                </div>
                <div class="modal-body">
                    <div class="commands-list">
                        <div class="command-item-help">
                            <div class="command-name-help">连接</div>
                            <div class="command-desc-help">跳转到连接管理页面</div>
                        </div>
                        <div class="command-item-help">
                            <div class="command-name-help">监控</div>
                            <div class="command-desc-help">跳转到性能监控页面</div>
                        </div>
                        <div class="command-item-help">
                            <div class="command-name-help">配置</div>
                            <div class="command-desc-help">跳转到UDT配置页面</div>
                        </div>
                        <div class="command-item-help">
                            <div class="command-name-help">传输</div>
                            <div class="command-desc-help">跳转到数据传输页面</div>
                        </div>
                        <div class="command-item-help">
                            <div class="command-name-help">日志</div>
                            <div class="command-desc-help">跳转到系统日志页面</div>
                        </div>
                        <div class="command-item-help">
                            <div class="command-name-help">清空日志</div>
                            <div class="command-desc-help">清空系统日志</div>
                        </div>
                        <div class="command-item-help">
                            <div class="command-name-help">导出数据</div>
                            <div class="command-desc-help">导出所有数据</div>
                        </div>
                        <div class="command-item-help">
                            <div class="command-name-help">开始监控</div>
                            <div class="command-desc-help">启动性能监控</div>
                        </div>
                        <div class="command-item-help">
                            <div class="command-name-help">停止监控</div>
                            <div class="command-desc-help">停止性能监控</div>
                        </div>
                        <div class="command-item-help">
                            <div class="command-name-help">建立连接</div>
                            <div class="command-desc-help">建立UDT连接</div>
                        </div>
                        <div class="command-item-help">
                            <div class="command-name-help">断开连接</div>
                            <div class="command-desc-help">断开UDT连接</div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    }

    setupEventListeners() {
        // 发送按钮
        const sendBtn = document.getElementById('aiChatSendBtn');
        const chatInput = document.getElementById('aiChatInput');
        
        if (sendBtn && chatInput) {
            sendBtn.addEventListener('click', () => this.handleSendMessage());
            
            chatInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    this.handleSendMessage();
                }
            });
        }

        // 清空对话
        const clearBtn = document.getElementById('clearChatBtn');
        if (clearBtn) {
            clearBtn.addEventListener('click', () => this.clearChat());
        }

        // 显示指令
        const showCommandsBtn = document.getElementById('showCommandsBtn');
        const commandsModal = document.getElementById('aiCommandsModal');
        const closeCommandsModal = document.getElementById('closeCommandsModal');
        
        if (showCommandsBtn && commandsModal) {
            showCommandsBtn.addEventListener('click', () => {
                commandsModal.style.display = 'flex';
            });
        }
        
        if (closeCommandsModal && commandsModal) {
            closeCommandsModal.addEventListener('click', () => {
                commandsModal.style.display = 'none';
            });
            
            commandsModal.addEventListener('click', (e) => {
                if (e.target === commandsModal) {
                    commandsModal.style.display = 'none';
                }
            });
        }

        // 快捷指令按钮
        this.renderCommands();
    }

    renderCommands() {
        const commandsList = document.getElementById('aiCommandsList');
        if (!commandsList) return;

        const commands = [
            { name: '连接', desc: '跳转到连接管理', icon: '🔌' },
            { name: '监控', desc: '跳转到性能监控', icon: '📊' },
            { name: '配置', desc: '跳转到UDT配置', icon: '⚙️' },
            { name: '传输', desc: '跳转到数据传输', icon: '📡' },
            { name: '日志', desc: '跳转到系统日志', icon: '📝' },
            { name: '清空日志', desc: '清空系统日志', icon: '🗑️' },
            { name: '导出数据', desc: '导出所有数据', icon: '📤' },
            { name: '开始监控', desc: '启动性能监控', icon: '▶️' },
            { name: '停止监控', desc: '停止性能监控', icon: '⏹️' },
            { name: '建立连接', desc: '建立UDT连接', icon: '🔗' },
            { name: '断开连接', desc: '断开UDT连接', icon: '🔌' }
        ];

        commandsList.innerHTML = commands.map(cmd => `
            <button class="ai-command-btn" data-command="${cmd.name}">
                <span class="command-icon">${cmd.icon}</span>
                <div class="command-info">
                    <div class="command-name">${cmd.name}</div>
                    <div class="command-desc">${cmd.desc}</div>
                </div>
            </button>
        `).join('');

        // 绑定点击事件
        commandsList.querySelectorAll('.ai-command-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const command = btn.getAttribute('data-command');
                this.sendCommand(command);
            });
        });
    }

    async handleSendMessage() {
        const input = document.getElementById('aiChatInput');
        if (!input) return;

        const message = input.value.trim();
        if (!message) return;

        // 处理帮助命令
        if (message === '/help' || message === '帮助') {
            const modal = document.getElementById('aiCommandsModal');
            if (modal) {
                modal.style.display = 'flex';
            }
            input.value = '';
            return;
        }

        // 显示用户消息
        this.addMessage('user', message);
        input.value = '';
        input.disabled = true;

        // 显示加载状态
        const loadingId = this.addMessage('assistant', '正在思考...', true);

        try {
            // 发送到AI
            const response = await this.aiChatModule.sendMessage(message);

            // 移除加载消息
            this.removeMessage(loadingId);

            if (response.error) {
                this.addMessage('assistant', `❌ 错误: ${response.error}`);
            } else {
                this.addMessage('assistant', response.message, false, response.isCommand);
            }
        } catch (error) {
            this.removeMessage(loadingId);
            this.addMessage('assistant', `❌ 发生错误: ${error.message}`);
        } finally {
            input.disabled = false;
            input.focus();
        }
    }

    async sendCommand(command) {
        const input = document.getElementById('aiChatInput');
        if (input) {
            input.value = command;
            await this.handleSendMessage();
        }
    }

    addMessage(role, content, isLoading = false, isCommand = false) {
        const messagesContainer = document.getElementById('aiChatMessages');
        if (!messagesContainer) return null;

        const messageId = `msg-${Date.now()}-${Math.random()}`;
        const messageDiv = document.createElement('div');
        messageDiv.id = messageId;
        messageDiv.className = `ai-chat-message ai-chat-message-${role}`;
        
        if (isCommand) {
            messageDiv.classList.add('ai-chat-message-command');
        }

        const timestamp = new Date().toLocaleTimeString('zh-CN', { 
            hour: '2-digit', 
            minute: '2-digit' 
        });

        messageDiv.innerHTML = `
            <div class="ai-chat-message-avatar">
                ${role === 'user' ? '👤' : '🤖'}
            </div>
            <div class="ai-chat-message-content">
                <div class="ai-chat-message-text">${this.formatMessage(content)}</div>
                <div class="ai-chat-message-time">${timestamp}</div>
            </div>
        `;

        messagesContainer.appendChild(messageDiv);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;

        return messageId;
    }

    removeMessage(messageId) {
        const message = document.getElementById(messageId);
        if (message) {
            message.remove();
        }
    }

    formatMessage(content) {
        // 简单的Markdown格式化
        return content
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.*?)\*/g, '<em>$1</em>')
            .replace(/`(.*?)`/g, '<code>$1</code>')
            .replace(/\n/g, '<br>');
    }

    clearChat() {
        const messagesContainer = document.getElementById('aiChatMessages');
        if (messagesContainer) {
            messagesContainer.innerHTML = '';
        }
        this.aiChatModule.clearHistory();
        // 清空后重新显示开场白
        this.showWelcomeMessage();
    }
}

// 导出模块
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AIChatUI;
}

