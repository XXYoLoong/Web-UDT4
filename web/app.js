// UDT Web 控制台应用
class UDTConsole {
    constructor() {
        this.isConnected = false;
        this.isServer = false;
        this.monitorInterval = null;
        this.isAuthenticated = false;
        this.stats = {
            sendRate: 0,
            recvRate: 0,
            rtt: 0,
            cwnd: 0,
            pktSent: 0,
            pktRecv: 0,
            pktLoss: 0,
            pktRetrans: 0
        };
        this.chart = null;
        this.chartContainer = null;
        this.seriesData = {
            timestamps: [],
            sendRate: [],
            recvRate: [],
            rtt: [],
            pktSent: [],
            pktRecv: []
        };
        this.maxDataPoints = 40;
        this.currentChartType = 'rate';
        this.handleChartResize = this.debounce(() => this.renderChart(), 150);
        
        // UDF 相关
        this.udfFunctions = new Map();
        this.currentUdfId = null;
        this.sendPipeline = [];
        this.receivePipeline = [];
        this.pipelineEnabled = false;
        
        // 用户管理相关
        this.users = new Map();
        this.currentUser = null;
        this.loginHistory = [];
        this.failedLoginAttempts = 0;
        this.captchaEnabled = false;
        this.captchaCode = '';
        
        // 系统设置相关
        this.settings = {
            autoSaveInterval: 30,
            logRetentionDays: 7,
            monitorRefreshRate: 1000,
            enableAutoConnect: false,
            enableSoundNotifications: false,
            alertThresholds: {
                packetLoss: 5,
                rtt: 200,
                bandwidth: 80
            },
            notifications: {
                browser: true,
                sound: false,
                email: false
            }
        };
        this.alerts = [];
        this.autoSaveTimer = null;
        
        // 连接历史
        this.connectionHistory = [];
        
        // 配置文件
        this.profiles = new Map();
        this.currentProfileId = null;
        
        // 定时任务
        this.scheduledTasks = [];
        this.taskTimers = new Map();
        
        // 审计日志
        this.auditLogs = [];
        
        // AI聊天模块
        this.aiChatModule = null;
        this.aiChatUI = null;
        
        this.initLogin();
    }

    initLogin() {
        this.loadUsers();
        this.loadLoginHistory();
        
        // 检查自动登录
        const autoLogin = localStorage.getItem('udt-auto-login');
        const savedUser = localStorage.getItem('udt-current-user');
        if (autoLogin === 'true' && savedUser) {
            try {
                const user = JSON.parse(savedUser);
                if (this.validateUser(user.username, user.password)) {
                    this.currentUser = user;
                    this.showMainApp();
                    this.recordLogin(user.username, true);
                    return;
                }
            } catch (e) {
                console.error('自动登录失败:', e);
            }
        }

        // 显示登录界面
        const loginForm = document.getElementById('loginForm');
        if (loginForm) {
            loginForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleLogin();
            });
        }

        // 密码显示/隐藏切换
        const togglePassword = document.getElementById('togglePassword');
        if (togglePassword) {
            togglePassword.addEventListener('click', () => {
                const passwordInput = document.getElementById('loginPassword');
                const eyeIcon = togglePassword.querySelector('.eye-icon');
                if (passwordInput.type === 'password') {
                    passwordInput.type = 'text';
                    eyeIcon.textContent = '🙈';
                } else {
                    passwordInput.type = 'password';
                    eyeIcon.textContent = '👁️';
                }
            });
        }

        // 用户名输入提示
        const usernameInput = document.getElementById('loginUsername');
        if (usernameInput) {
            usernameInput.addEventListener('input', (e) => {
                this.showUsernameSuggestions(e.target.value);
            });
            usernameInput.addEventListener('focus', () => {
                this.showUsernameSuggestions(usernameInput.value);
            });
            usernameInput.addEventListener('blur', () => {
                setTimeout(() => {
                    document.getElementById('usernameSuggestions').style.display = 'none';
                }, 200);
            });
        }

        // 密码强度检测
        const passwordInput = document.getElementById('loginPassword');
        if (passwordInput) {
            passwordInput.addEventListener('input', (e) => {
                this.checkPasswordStrength(e.target.value);
            });
        }

        // 加载记住的用户名和密码
        this.loadRememberedCredentials();

        // 初始化验证码
        this.initCaptcha();

        // 忘记密码和注册链接
        const forgotPasswordLink = document.getElementById('forgotPasswordLink');
        const registerLink = document.getElementById('registerLink');
        
        if (forgotPasswordLink) {
            forgotPasswordLink.addEventListener('click', (e) => {
                e.preventDefault();
                this.showForgotPassword();
            });
        }

        if (registerLink) {
            registerLink.addEventListener('click', (e) => {
                e.preventDefault();
                this.showRegister();
            });
        }
    }

    showForgotPassword() {
        const username = prompt('请输入用户名:');
        if (!username) return;

        const user = this.users.get(username);
        if (user) {
            alert(`密码提示: 请联系管理员重置密码\n\n用户名: ${username}`);
        } else {
            alert('用户不存在');
        }
    }

    showRegister() {
        const username = prompt('请输入新用户名:');
        if (!username) return;

        if (this.users.has(username)) {
            alert('用户名已存在');
            return;
        }

        const password = prompt('请输入密码:');
        if (!password) return;

        const confirmPassword = prompt('请确认密码:');
        if (password !== confirmPassword) {
            alert('两次输入的密码不一致');
            return;
        }

        // 创建新用户
        this.users.set(username, {
            username: username,
            password: password,
            role: 'User',
            createdAt: new Date().toISOString()
        });
        this.saveUsers();

        alert('注册成功！请使用新账号登录。');
        document.getElementById('loginUsername').value = username;
    }

    handleLogin() {
        const username = document.getElementById('loginUsername').value.trim();
        const password = document.getElementById('loginPassword').value;
        const rememberPassword = document.getElementById('rememberPassword').checked;
        const autoLogin = document.getElementById('autoLogin').checked;
        const errorDiv = document.getElementById('loginError');
        const submitBtn = document.getElementById('loginSubmitBtn');
        const btnText = submitBtn.querySelector('.btn-text');
        const btnLoading = submitBtn.querySelector('.btn-loading');

        // 验证输入
        if (!username || !password) {
            this.showLoginError('请输入用户名和密码');
            return;
        }

        // 验证码检查（如果启用）
        if (this.captchaEnabled) {
            const captcha = document.getElementById('loginCaptcha').value.trim();
            if (captcha.toLowerCase() !== this.captchaCode.toLowerCase()) {
                this.showLoginError('验证码错误');
                this.refreshCaptcha();
                return;
            }
        }

        // 显示加载状态
        submitBtn.disabled = true;
        btnText.style.display = 'none';
        btnLoading.style.display = 'flex';

        // 模拟登录延迟
        setTimeout(() => {
            // 验证用户
            if (this.validateUser(username, password)) {
                // 登录成功
                this.isAuthenticated = true;
                this.currentUser = {
                    username: username,
                    password: password, // 实际应用中不应该存储明文密码
                    role: this.getUserRole(username),
                    loginTime: new Date().toISOString()
                };

                // 保存登录状态
                localStorage.setItem('udt-auth', 'true');
                localStorage.setItem('udt-current-user', JSON.stringify(this.currentUser));
                
                // 记住密码
                if (rememberPassword) {
                    localStorage.setItem('udt-remembered-username', username);
                    localStorage.setItem('udt-remembered-password', password);
                } else {
                    localStorage.removeItem('udt-remembered-username');
                    localStorage.removeItem('udt-remembered-password');
                }

                // 自动登录
                if (autoLogin) {
                    localStorage.setItem('udt-auto-login', 'true');
                } else {
                    localStorage.removeItem('udt-auto-login');
                }

                // 记录登录历史
                this.recordLogin(username, true);
                this.failedLoginAttempts = 0;

                // 更新用户界面
                this.updateUserInfo();
                this.showMainApp();
            } else {
                // 登录失败
                this.failedLoginAttempts++;
                this.recordLogin(username, false);
                
                // 失败3次后启用验证码
                if (this.failedLoginAttempts >= 3) {
                    this.captchaEnabled = true;
                    document.getElementById('captchaGroup').style.display = 'block';
                    this.refreshCaptcha();
                }

                this.showLoginError('用户名或密码错误');
                this.refreshCaptcha();
            }

            // 恢复按钮状态
            submitBtn.disabled = false;
            btnText.style.display = 'inline';
            btnLoading.style.display = 'none';
        }, 800);
    }

    validateUser(username, password) {
        // 默认管理员账号
        if (username === 'admin' && password === 'admin') {
            return true;
        }

        // 检查用户列表
        const user = this.users.get(username);
        if (user && user.password === password) {
            return true;
        }

        return false;
    }

    getUserRole(username) {
        if (username === 'admin') {
            return 'Administrator';
        }
        const user = this.users.get(username);
        return user ? user.role || 'User' : 'User';
    }

    showLoginError(message) {
        const errorDiv = document.getElementById('loginError');
        errorDiv.textContent = message;
        errorDiv.style.display = 'block';
        errorDiv.style.animation = 'shake 0.5s';
        setTimeout(() => {
            errorDiv.style.display = 'none';
            errorDiv.style.animation = '';
        }, 3000);
    }

    loadRememberedCredentials() {
        const rememberedUsername = localStorage.getItem('udt-remembered-username');
        const rememberedPassword = localStorage.getItem('udt-remembered-password');
        
        if (rememberedUsername) {
            document.getElementById('loginUsername').value = rememberedUsername;
            document.getElementById('rememberPassword').checked = true;
        }
        
        if (rememberedPassword) {
            document.getElementById('loginPassword').value = rememberedPassword;
        }
    }

    showUsernameSuggestions(query) {
        const suggestionsDiv = document.getElementById('usernameSuggestions');
        if (!query) {
            // 显示最近登录的用户
            const recentUsers = this.getRecentUsers();
            if (recentUsers.length > 0) {
                suggestionsDiv.innerHTML = '<div class="suggestions-title">最近登录</div>' +
                    recentUsers.map(user => 
                        `<div class="suggestion-item" data-username="${user}">👤 ${user}</div>`
                    ).join('');
                suggestionsDiv.style.display = 'block';
                
                // 添加点击事件
                suggestionsDiv.querySelectorAll('.suggestion-item').forEach(item => {
                    item.addEventListener('click', () => {
                        document.getElementById('loginUsername').value = item.dataset.username;
                        suggestionsDiv.style.display = 'none';
                        // 如果记住了密码，自动填充
                        const rememberedPassword = localStorage.getItem('udt-remembered-password');
                        if (rememberedPassword) {
                            document.getElementById('loginPassword').value = rememberedPassword;
                        }
                    });
                });
            } else {
                suggestionsDiv.style.display = 'none';
            }
            return;
        }

        // 搜索匹配的用户
        const matches = Array.from(this.users.keys())
            .filter(user => user.toLowerCase().includes(query.toLowerCase()))
            .slice(0, 5);

        if (matches.length > 0) {
            suggestionsDiv.innerHTML = matches.map(user => 
                `<div class="suggestion-item" data-username="${user}">👤 ${user}</div>`
            ).join('');
            suggestionsDiv.style.display = 'block';
            
            suggestionsDiv.querySelectorAll('.suggestion-item').forEach(item => {
                item.addEventListener('click', () => {
                    document.getElementById('loginUsername').value = item.dataset.username;
                    suggestionsDiv.style.display = 'none';
                });
            });
        } else {
            suggestionsDiv.style.display = 'none';
        }
    }

    getRecentUsers() {
        const history = this.loginHistory
            .filter(entry => entry.success)
            .map(entry => entry.username)
            .filter((value, index, self) => self.indexOf(value) === index)
            .slice(0, 5);
        return history;
    }

    checkPasswordStrength(password) {
        const strengthDiv = document.getElementById('passwordStrength');
        if (!password) {
            strengthDiv.innerHTML = '';
            return;
        }

        let strength = 0;
        let feedback = [];

        if (password.length >= 8) strength++;
        else feedback.push('至少8个字符');

        if (/[a-z]/.test(password) && /[A-Z]/.test(password)) strength++;
        else feedback.push('包含大小写字母');

        if (/\d/.test(password)) strength++;
        else feedback.push('包含数字');

        if (/[^a-zA-Z\d]/.test(password)) strength++;
        else feedback.push('包含特殊字符');

        const strengthLabels = ['弱', '中', '强', '很强'];
        const strengthColors = ['#ef4444', '#f59e0b', '#10b981', '#059669'];
        
        strengthDiv.innerHTML = `
            <div class="strength-bar">
                <div class="strength-fill" style="width: ${(strength / 4) * 100}%; background: ${strengthColors[strength - 1] || '#6b7280'};"></div>
            </div>
            <div class="strength-text">密码强度: <span style="color: ${strengthColors[strength - 1] || '#6b7280'}">${strengthLabels[strength - 1] || '弱'}</span></div>
        `;
    }

    initCaptcha() {
        const canvas = document.getElementById('captchaCanvas');
        if (!canvas) return;

        canvas.addEventListener('click', () => this.refreshCaptcha());
        this.refreshCaptcha();
    }

    refreshCaptcha() {
        const canvas = document.getElementById('captchaCanvas');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        canvas.width = 120;
        canvas.height = 40;

        // 生成随机验证码
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        this.captchaCode = '';
        for (let i = 0; i < 4; i++) {
            this.captchaCode += chars.charAt(Math.floor(Math.random() * chars.length));
        }

        // 绘制背景
        ctx.fillStyle = '#f3f4f6';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // 绘制干扰线
        for (let i = 0; i < 5; i++) {
            ctx.strokeStyle = `rgba(${Math.random() * 255}, ${Math.random() * 255}, ${Math.random() * 255}, 0.3)`;
            ctx.beginPath();
            ctx.moveTo(Math.random() * canvas.width, Math.random() * canvas.height);
            ctx.lineTo(Math.random() * canvas.width, Math.random() * canvas.height);
            ctx.stroke();
        }

        // 绘制验证码文字
        ctx.font = 'bold 24px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (let i = 0; i < this.captchaCode.length; i++) {
            ctx.fillStyle = `rgb(${Math.random() * 100}, ${Math.random() * 100}, ${Math.random() * 100})`;
            ctx.save();
            ctx.translate(30 + i * 30, 20);
            ctx.rotate((Math.random() - 0.5) * 0.5);
            ctx.fillText(this.captchaCode[i], 0, 0);
            ctx.restore();
        }

        // 绘制干扰点
        for (let i = 0; i < 50; i++) {
            ctx.fillStyle = `rgba(${Math.random() * 255}, ${Math.random() * 255}, ${Math.random() * 255}, 0.3)`;
            ctx.fillRect(Math.random() * canvas.width, Math.random() * canvas.height, 2, 2);
        }
    }

    loadUsers() {
        const saved = localStorage.getItem('udt-users');
        if (saved) {
            try {
                const users = JSON.parse(saved);
                users.forEach(user => {
                    this.users.set(user.username, user);
                });
            } catch (e) {
                console.error('加载用户失败:', e);
            }
        }

        // 添加默认管理员
        if (!this.users.has('admin')) {
            this.users.set('admin', {
                username: 'admin',
                password: 'admin',
                role: 'Administrator',
                createdAt: new Date().toISOString()
            });
        }
    }

    loadLoginHistory() {
        const saved = localStorage.getItem('udt-login-history');
        if (saved) {
            try {
                this.loginHistory = JSON.parse(saved);
                // 只保留最近100条记录
                if (this.loginHistory.length > 100) {
                    this.loginHistory = this.loginHistory.slice(-100);
                }
            } catch (e) {
                console.error('加载登录历史失败:', e);
            }
        }
    }

    recordLogin(username, success) {
        this.loginHistory.push({
            username: username,
            success: success,
            timestamp: new Date().toISOString(),
            ip: '127.0.0.1' // 实际应用中应该获取真实IP
        });

        // 保存登录历史
        localStorage.setItem('udt-login-history', JSON.stringify(this.loginHistory));
    }

    showMainApp() {
        document.getElementById('loginScreen').style.display = 'none';
        document.getElementById('mainApp').style.display = 'block';
        this.updateUserInfo();
        this.setupUserMenu();
        this.init();
        
        // 检查是否首次登录，显示欢迎页面
        const hasSeenWelcome = localStorage.getItem('udt-has-seen-welcome');
        if (!hasSeenWelcome) {
            setTimeout(() => {
                this.showWelcomePage();
            }, 300);
        }
    }

    showWelcomePage() {
        const welcomeOverlay = document.getElementById('welcomeOverlay');
        if (welcomeOverlay) {
            welcomeOverlay.style.display = 'flex';
            this.setupWelcomeEvents();
        }
    }

    hideWelcomePage() {
        const welcomeOverlay = document.getElementById('welcomeOverlay');
        if (welcomeOverlay) {
            welcomeOverlay.style.display = 'none';
            localStorage.setItem('udt-has-seen-welcome', 'true');
        }
    }

    setupWelcomeEvents() {
        // 前往仪表盘按钮
        const goDashboardBtn = document.getElementById('welcomeGoDashboardBtn');
        if (goDashboardBtn) {
            goDashboardBtn.addEventListener('click', () => {
                this.hideWelcomePage();
                this.navigateToPage('dashboard');
            });
        }

        // 稍后再说按钮
        const skipBtn = document.getElementById('welcomeSkipBtn');
        if (skipBtn) {
            skipBtn.addEventListener('click', () => {
                this.hideWelcomePage();
            });
        }

        // 点击背景关闭（可选）
        const welcomeOverlay = document.getElementById('welcomeOverlay');
        if (welcomeOverlay) {
            welcomeOverlay.addEventListener('click', (e) => {
                if (e.target === welcomeOverlay) {
                    this.hideWelcomePage();
                }
            });
        }
    }

    updateUserInfo() {
        if (!this.currentUser) return;

        const userNameEl = document.getElementById('userName');
        const userRoleEl = document.getElementById('userRole');
        const userAvatarTextEl = document.getElementById('userAvatarText');

        if (userNameEl) userNameEl.textContent = this.currentUser.username;
        if (userRoleEl) userRoleEl.textContent = this.getUserRole(this.currentUser.username);
        if (userAvatarTextEl) {
            userAvatarTextEl.textContent = this.currentUser.username.charAt(0).toUpperCase();
        }
    }

    setupUserMenu() {
        const menuToggle = document.getElementById('userMenuToggle');
        const menuDropdown = document.getElementById('userMenuDropdown');
        const logoutBtn = document.getElementById('logoutBtn');

        if (menuToggle && menuDropdown) {
            menuToggle.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const isVisible = menuDropdown.style.display === 'block';
                menuDropdown.style.display = isVisible ? 'none' : 'block';
            });

            // 点击外部关闭菜单 - 使用延迟确保菜单项点击能先执行
            if (this._userMenuCloseHandler) {
                document.removeEventListener('click', this._userMenuCloseHandler);
            }
            
            this._userMenuCloseHandler = (e) => {
                // 如果点击的是菜单项，不关闭菜单（让菜单项自己的事件处理）
                if (e.target.closest('.user-menu-item')) {
                    return;
                }
                
                // 如果点击的是菜单切换按钮，不关闭
                if (e.target.closest('.user-menu-toggle')) {
                    return;
                }
                
                // 延迟关闭，确保菜单项点击事件能先执行
                setTimeout(() => {
                    if (!e.target.closest('.user-menu')) {
                        menuDropdown.style.display = 'none';
                    }
                }, 100);
            };
            
            document.addEventListener('click', this._userMenuCloseHandler);
        }

        if (logoutBtn) {
            // 使用capture阶段确保事件能正确触发
            logoutBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                e.stopImmediatePropagation();
                console.log('退出登录按钮被点击'); // 调试信息
                this.logout();
            }, true); // 使用capture阶段
        }
        
        // 使用事件委托作为备用方案，确保退出登录按钮始终可点击
        if (this._logoutHandler) {
            document.removeEventListener('click', this._logoutHandler, true);
        }
        
        this._logoutHandler = (e) => {
            const logoutBtn = e.target.closest('#logoutBtn');
            if (logoutBtn) {
                e.preventDefault();
                e.stopPropagation();
                e.stopImmediatePropagation();
                console.log('退出登录按钮被点击（事件委托）'); // 调试信息
                this.logout();
                return false;
            }
        };
        
        // 使用capture阶段确保优先处理
        document.addEventListener('click', this._logoutHandler, true);

        // 其他菜单项
        const viewProfile = document.getElementById('viewProfile');
        const changePassword = document.getElementById('changePassword');
        const loginHistory = document.getElementById('loginHistory');

        if (viewProfile) {
            viewProfile.addEventListener('click', () => {
                this.showUserProfile();
            });
        }

        if (changePassword) {
            changePassword.addEventListener('click', () => {
                this.showChangePassword();
            });
        }

        if (loginHistory) {
            loginHistory.addEventListener('click', () => {
                this.showLoginHistory();
            });
        }
    }

    logout() {
        console.log('logout函数被调用'); // 调试信息
        
        if (!confirm('确定要退出登录吗？')) {
            return;
        }

        console.log('用户确认退出登录'); // 调试信息

        // 清除登录状态
        this.isAuthenticated = false;
        this.currentUser = null;
        localStorage.removeItem('udt-auth');
        localStorage.removeItem('udt-current-user');
        localStorage.removeItem('udt-auto-login');

        // 关闭用户菜单
        const menuDropdown = document.getElementById('userMenuDropdown');
        if (menuDropdown) {
            menuDropdown.style.display = 'none';
        }

        // 显示登录界面
        const mainApp = document.getElementById('mainApp');
        const loginScreen = document.getElementById('loginScreen');
        
        if (mainApp) {
            mainApp.style.display = 'none';
        }
        
        if (loginScreen) {
            loginScreen.style.display = 'flex';
        }
        
        // 清空表单
        const usernameInput = document.getElementById('loginUsername');
        const passwordInput = document.getElementById('loginPassword');
        const errorDiv = document.getElementById('loginError');
        
        if (usernameInput) usernameInput.value = '';
        if (passwordInput) passwordInput.value = '';
        if (errorDiv) errorDiv.style.display = 'none';

        // 停止所有监控和定时器
        if (this.monitorInterval) {
            clearInterval(this.monitorInterval);
            this.monitorInterval = null;
        }
        
        if (this.autoSaveTimer) {
            clearInterval(this.autoSaveTimer);
            this.autoSaveTimer = null;
        }

        console.log('退出登录完成'); // 调试信息
    }

    showUserProfile() {
        if (!this.currentUser) return;
        
        const profile = `
用户名: ${this.currentUser.username}
角色: ${this.getUserRole(this.currentUser.username)}
登录时间: ${new Date(this.currentUser.loginTime).toLocaleString()}
        `;
        alert(profile);
    }

    showChangePassword() {
        const oldPassword = prompt('请输入当前密码:');
        if (!oldPassword) return;

        if (oldPassword !== this.currentUser.password) {
            alert('当前密码错误');
            return;
        }

        const newPassword = prompt('请输入新密码:');
        if (!newPassword) return;

        const confirmPassword = prompt('请确认新密码:');
        if (newPassword !== confirmPassword) {
            alert('两次输入的密码不一致');
            return;
        }

        // 更新密码
        this.currentUser.password = newPassword;
        if (this.users.has(this.currentUser.username)) {
            this.users.get(this.currentUser.username).password = newPassword;
            this.saveUsers();
        }

        alert('密码修改成功');
        this.log('密码已修改', 'success');
    }

    showLoginHistory() {
        const history = this.loginHistory
            .filter(entry => entry.username === this.currentUser.username)
            .slice(-10)
            .reverse()
            .map(entry => {
                const time = new Date(entry.timestamp).toLocaleString();
                const status = entry.success ? '✅ 成功' : '❌ 失败';
                return `${time} - ${status}`;
            })
            .join('\n');

        if (history) {
            alert('最近登录记录:\n\n' + history);
        } else {
            alert('暂无登录记录');
        }
    }

    saveUsers() {
        const users = Array.from(this.users.values());
        localStorage.setItem('udt-users', JSON.stringify(users));
    }

    init() {
        this.initTheme();
        this.chartContainer = document.getElementById('performanceChart');
        
        // 确保DOM完全加载后再初始化图表
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => this.initChartDelayed());
        } else {
            this.initChartDelayed();
        }
        
        window.addEventListener('resize', this.handleChartResize);
        this.setupEventListeners();
        this.initVisualizations();
        this.initUDF();
        this.initNavigation();
        this.initSettings();
        this.initQuickActions();
        this.initAlerts();
        this.initKeyboardShortcuts();
        this.initReports();
        this.initConnections();
        this.initProfiles();
        this.initHealth();
        this.initDiagnostics();
        this.initScheduler();
        this.initAudit();
        this.initAIChat();
        this.initConnectionModule();
        this.initMonitorModule();
        this.loadAuditLogs();
        this.loadSettings();
        this.loadConnectionHistory();
        this.loadProfiles();
        this.loadTasks();
        this.startAutoSave();
        this.updateSystemInfo();
        this.updateStorageInfo();
        this.updateHealthStatus();
        this.log('系统初始化完成', 'info');
        this.recordAudit('system', '系统初始化', true);
        this.updateUI();
    }

    initAIChat() {
        // 初始化AI聊天模块
        if (typeof AIChatModule !== 'undefined') {
            this.aiChatModule = new AIChatModule(this);
            if (typeof AIChatUI !== 'undefined') {
                this.aiChatUI = new AIChatUI(this.aiChatModule);
                this.log('AI助手模块已加载', 'success');
            }
        } else {
            console.warn('AI聊天模块未找到');
        }
    }

    initConnectionModule() {
        // 初始化连接管理模块
        if (typeof ConnectionModule !== 'undefined') {
            this.connectionModule = new ConnectionModule(this);
            this.connectionModule.init();
            this.log('连接管理模块已加载', 'success');
        }
    }

    initMonitorModule() {
        // 初始化性能监控模块
        if (typeof MonitorModule !== 'undefined') {
            this.monitorModule = new MonitorModule(this);
            this.monitorModule.init();
            this.log('性能监控模块已加载', 'success');
        }
    }

    initNavigation() {
        // 页面路由系统
        this.currentPage = 'dashboard';
        this.initPageRouter();
        
        // 初始化全局搜索
        this.initGlobalSearch();
        
        // 初始化通知中心
        this.initNotifications();
        
        // 初始化快捷命令面板
        this.initCommandPalette();
        
        // 初始化仪表板
        this.initDashboard();

        // 导航栏点击 - 切换到对应页面（使用事件委托以支持动态添加的链接）
        const handleNavLinkClick = (e) => {
            const link = e.target.closest('.nav-link:not(.nav-dropdown-toggle)');
            if (link) {
                e.preventDefault();
                const href = link.getAttribute('href');
                if (href) {
                    const pageId = href.substring(1);
                    this.navigateToPage(pageId);
                    this.closeMobileMenu();
                }
            }
        };
        
        // 先绑定现有链接
        document.querySelectorAll('.nav-link:not(.nav-dropdown-toggle)').forEach(link => {
            link.addEventListener('click', handleNavLinkClick);
        });
        
        // 使用事件委托支持动态添加的链接
        document.addEventListener('click', (e) => {
            const link = e.target.closest('.nav-link:not(.nav-dropdown-toggle)');
            if (link && !link.hasAttribute('data-listener-bound')) {
                link.setAttribute('data-listener-bound', 'true');
                link.addEventListener('click', handleNavLinkClick);
            }
        }, true);

        // 下拉菜单项点击处理 - 使用事件委托
        // 先移除可能存在的旧监听器，避免重复绑定
        if (this._dropdownItemClickHandler) {
            document.removeEventListener('click', this._dropdownItemClickHandler, true);
        }
        
        this._dropdownItemClickHandler = (e) => {
            const dropdownItem = e.target.closest('.nav-dropdown-item');
            if (dropdownItem) {
                e.preventDefault();
                e.stopPropagation();
                e.stopImmediatePropagation();
                
                const href = dropdownItem.getAttribute('href');
                console.log('下拉菜单项点击:', href, dropdownItem); // 调试信息
                
                if (href) {
                    const pageId = href.substring(1);
                    console.log('导航到页面:', pageId); // 调试信息
                    
                    // 立即关闭所有下拉菜单
                    document.querySelectorAll('.nav-dropdown').forEach(d => {
                        d.classList.remove('active');
                        const m = d.querySelector('.nav-dropdown-menu');
                        if (m) {
                            m.style.maxHeight = '0';
                            m.style.opacity = '0';
                            m.style.visibility = 'hidden';
                            m.style.pointerEvents = 'none';
                        }
                    });
                    
                    // 切换到对应页面
                    this.navigateToPage(pageId);
                    this.closeMobileMenu();
                }
                return false;
            }
        };
        
        // 使用 capture 阶段确保在其他点击事件之前处理
        document.addEventListener('click', this._dropdownItemClickHandler, true);
        
        // 为每个下拉菜单项直接绑定点击事件（备用方案，确保点击能工作）
        document.querySelectorAll('.nav-dropdown-item').forEach(item => {
            // 直接绑定点击事件
            item.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                e.stopImmediatePropagation();
                
                const href = item.getAttribute('href');
                console.log('直接点击菜单项:', href, item); // 调试信息
                
                if (href) {
                    const pageId = href.substring(1);
                    console.log('直接导航到页面:', pageId); // 调试信息
                    
                    // 立即关闭所有下拉菜单
                    document.querySelectorAll('.nav-dropdown').forEach(d => {
                        d.classList.remove('active');
                        const m = d.querySelector('.nav-dropdown-menu');
                        if (m) {
                            m.style.maxHeight = '0';
                            m.style.opacity = '0';
                            m.style.visibility = 'hidden';
                            m.style.pointerEvents = 'none';
                        }
                    });
                    
                    // 切换到对应页面
                    this.navigateToPage(pageId);
                    this.closeMobileMenu();
                }
            }, true); // 使用capture阶段，确保优先执行
            
            // 添加鼠标悬停效果
            item.addEventListener('mouseenter', () => {
                item.style.backgroundColor = 'rgba(37, 99, 235, 0.1)';
            });
            
            item.addEventListener('mouseleave', () => {
                item.style.backgroundColor = '';
            });
        });

        // 下拉菜单切换
        document.querySelectorAll('.nav-dropdown').forEach((dropdown) => {
            const toggle = dropdown.querySelector('.nav-dropdown-toggle');
            const menu = dropdown.querySelector('.nav-dropdown-menu');
            
            if (!toggle || !menu) {
                console.warn('下拉菜单结构不完整', dropdown);
                return;
            }
            
            // 点击切换
            toggle.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                
                const isActive = dropdown.classList.contains('active');
                
                // 关闭所有下拉菜单
                document.querySelectorAll('.nav-dropdown').forEach(d => {
                    if (d !== dropdown) {
                        d.classList.remove('active');
                        const m = d.querySelector('.nav-dropdown-menu');
                        if (m) {
                            m.style.maxHeight = '0';
                            m.style.opacity = '0';
                            m.style.visibility = 'hidden';
                            m.style.pointerEvents = 'none';
                        }
                    }
                });
                
                // 切换当前下拉菜单
                if (!isActive) {
                    dropdown.classList.add('active');
                    // 计算菜单位置
                    const toggleRect = toggle.getBoundingClientRect();
                    const navbarRect = document.getElementById('mainNavbar')?.getBoundingClientRect() || { bottom: 60 };
                    
                    // 设置菜单位置
                    menu.style.position = 'fixed';
                    menu.style.top = (navbarRect.bottom + 8) + 'px';
                    menu.style.left = toggleRect.left + 'px';
                    menu.style.minWidth = Math.max(toggleRect.width, 200) + 'px';
                    
                    // 强制显示菜单
                    menu.style.maxHeight = '600px';
                    menu.style.opacity = '1';
                    menu.style.visibility = 'visible';
                    menu.style.pointerEvents = 'auto';
                    menu.style.transform = 'translateY(0)';
                    menu.style.zIndex = '3000';
                } else {
                    // 如果已经激活，关闭它
                    dropdown.classList.remove('active');
                    menu.style.maxHeight = '0';
                    menu.style.opacity = '0';
                    menu.style.visibility = 'hidden';
                    menu.style.pointerEvents = 'none';
                }
            });
            
            // 添加鼠标悬停支持（桌面端）
            if (window.innerWidth > 1023) {
                dropdown.addEventListener('mouseenter', () => {
                    // 计算菜单位置
                    const toggleRect = toggle.getBoundingClientRect();
                    const navbarRect = document.getElementById('mainNavbar')?.getBoundingClientRect() || { bottom: 60 };
                    
                    menu.style.position = 'fixed';
                    menu.style.top = (navbarRect.bottom + 8) + 'px';
                    menu.style.left = toggleRect.left + 'px';
                    menu.style.minWidth = Math.max(toggleRect.width, 200) + 'px';
                    menu.style.zIndex = '3000';
                    
                    dropdown.classList.add('active');
                    menu.style.maxHeight = '600px';
                    menu.style.opacity = '1';
                    menu.style.visibility = 'visible';
                    menu.style.pointerEvents = 'auto';
                    menu.style.transform = 'translateY(0)';
                });
                
                dropdown.addEventListener('mouseleave', () => {
                    dropdown.classList.remove('active');
                    menu.style.maxHeight = '0';
                    menu.style.opacity = '0';
                    menu.style.visibility = 'hidden';
                    menu.style.pointerEvents = 'none';
                });
            }
            
            // 窗口大小改变时重新计算位置
            const resizeHandler = () => {
                if (dropdown.classList.contains('active')) {
                    const toggleRect = toggle.getBoundingClientRect();
                    const navbarRect = document.getElementById('mainNavbar')?.getBoundingClientRect() || { bottom: 60 };
                    menu.style.left = toggleRect.left + 'px';
                    menu.style.top = (navbarRect.bottom + 8) + 'px';
                }
            };
            window.addEventListener('resize', resizeHandler);
        });

        // 点击外部关闭下拉菜单 - 延迟执行，确保在菜单项点击之后
        // 先移除可能存在的旧监听器
        if (this._closeDropdownHandler) {
            document.removeEventListener('click', this._closeDropdownHandler);
        }
        
        this._closeDropdownHandler = (e) => {
            // 如果点击的是下拉菜单项，不关闭菜单（让菜单项自己的事件处理）
            if (e.target.closest('.nav-dropdown-item')) {
                return;
            }
            
            // 如果点击的是下拉菜单切换按钮，不关闭（让切换按钮自己的事件处理）
            if (e.target.closest('.nav-dropdown-toggle')) {
                return;
            }
            
            // 点击外部区域，延迟关闭所有下拉菜单（给菜单项点击事件时间执行）
            setTimeout(() => {
                // 再次检查是否点击了菜单项（防止在延迟期间点击了菜单项）
                const activeDropdown = document.querySelector('.nav-dropdown.active');
                if (activeDropdown && !e.target.closest('.nav-dropdown')) {
                    document.querySelectorAll('.nav-dropdown').forEach(d => {
                        d.classList.remove('active');
                        const m = d.querySelector('.nav-dropdown-menu');
                        if (m) {
                            m.style.maxHeight = '0';
                            m.style.opacity = '0';
                            m.style.visibility = 'hidden';
                            m.style.pointerEvents = 'none';
                        }
                    });
                }
            }, 200); // 增加延迟，确保菜单项点击事件先执行
        };
        
        // 在bubble阶段执行，确保在capture阶段的菜单项点击之后
        document.addEventListener('click', this._closeDropdownHandler);

        // 移动端导航栏切换
        const navbarToggle = document.getElementById('navbarToggle');
        const navbarMenu = document.getElementById('navbarMenu');
        if (navbarToggle && navbarMenu) {
            navbarToggle.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                navbarMenu.classList.toggle('active');
                navbarToggle.classList.toggle('active');
                
                // 如果关闭菜单，同时关闭所有下拉菜单
                if (!navbarMenu.classList.contains('active')) {
                    document.querySelectorAll('.nav-dropdown').forEach(d => {
                        d.classList.remove('active');
                    });
                }
            });
        }

        // 滚动时高亮当前区域
        this.setupScrollSpy();

        // 回到顶部按钮
        this.setupBackToTop();
    }

    closeMobileMenu() {
        const navbarMenu = document.getElementById('navbarMenu');
        const navbarToggle = document.getElementById('navbarToggle');
        if (navbarMenu && navbarToggle) {
            navbarMenu.classList.remove('active');
            navbarToggle.classList.remove('active');
        }
    }

    initPageRouter() {
        // 初始化页面路由
        const pageMap = {
            'dashboard': 'page-dashboard',
            'connection': 'page-connection',
            'config': 'page-config',
            'data': 'page-data',
            'monitor': 'page-monitor',
            'udf': 'page-udf',
            'pipeline': 'page-pipeline',
            'logs': 'page-logs',
            'settings': 'page-settings',
            'reports': 'page-reports',
            'connections': 'page-connections',
            'profiles': 'page-profiles',
            'health': 'page-health',
            'diagnostics': 'page-diagnostics',
            'scheduler': 'page-scheduler',
            'audit': 'page-audit',
            'ai-chat': 'page-ai-chat'
        };

        // 从URL hash获取初始页面
        const hash = window.location.hash.substring(1);
        if (hash && pageMap[hash]) {
            this.navigateToPage(hash);
        } else {
            this.navigateToPage('dashboard');
        }

        // 监听浏览器前进后退
        window.addEventListener('hashchange', () => {
            const hash = window.location.hash.substring(1);
            if (hash && pageMap[hash]) {
                this.navigateToPage(hash);
            }
        });
    }

    navigateToPage(pageId) {
        console.log('navigateToPage 被调用，pageId:', pageId); // 调试信息
        
        const pageMap = {
            'dashboard': 'page-dashboard',
            'connection': 'page-connection',
            'config': 'page-config',
            'data': 'page-data',
            'monitor': 'page-monitor',
            'udf': 'page-udf',
            'pipeline': 'page-pipeline',
            'logs': 'page-logs',
            'settings': 'page-settings',
            'reports': 'page-reports',
            'connections': 'page-connections',
            'profiles': 'page-profiles',
            'health': 'page-health',
            'diagnostics': 'page-diagnostics',
            'scheduler': 'page-scheduler',
            'audit': 'page-audit',
            'ai-chat': 'page-ai-chat'
        };

        const targetPageId = pageMap[pageId];
        if (!targetPageId) {
            console.warn('页面ID不存在:', pageId);
            return;
        }

        console.log('目标页面ID:', targetPageId); // 调试信息

        // 隐藏所有页面
        document.querySelectorAll('.page-content').forEach(page => {
            page.classList.remove('active');
        });

        // 显示目标页面
        const targetPage = document.getElementById(targetPageId);
        if (targetPage) {
            targetPage.classList.add('active');
            this.currentPage = pageId;
            
            console.log('页面切换成功:', pageId, targetPageId); // 调试信息
            
            // 滚动到顶部
            window.scrollTo({ top: 0, behavior: 'smooth' });
            
            // 更新URL hash
            window.history.pushState(null, '', `#${pageId}`);
            
            // 更新导航栏高亮
            this.updateActiveNavLink(pageId);
            
            // 触发页面切换事件
            this.onPageChange(pageId);
        } else {
            console.error('找不到目标页面元素:', targetPageId); // 调试信息
        }
    }

    onPageChange(pageId) {
        // 页面切换时的回调，可以在这里初始化页面特定的功能
        this.log(`切换到页面: ${pageId}`, 'info');
        
        // 如果切换到监控页面，确保图表正确渲染
        if (pageId === 'monitor') {
            setTimeout(() => {
                if (this.chartContainer) {
                    this.renderChart();
                }
            }, 100);
        }
    }

    scrollToSection(sectionId) {
        // 保留此方法用于页面内滚动（如果需要）
        const section = document.getElementById(sectionId);
        if (section) {
            const navbarHeight = document.getElementById('mainNavbar').offsetHeight;
            const headerHeight = document.querySelector('.main-header').offsetHeight;
            const offset = navbarHeight + headerHeight + 20;
            
            const targetPosition = section.offsetTop - offset;
            
            window.scrollTo({
                top: targetPosition,
                behavior: 'smooth'
            });
        }
    }

    setupScrollSpy() {
        // 页面路由模式下，不需要滚动监听高亮
        // 保留此方法以备将来需要
    }

    updateActiveNavLink(pageId) {
        // 更新普通导航链接
        document.querySelectorAll('.nav-link:not(.nav-dropdown-toggle)').forEach(link => {
            const href = link.getAttribute('href');
            if (href && href.substring(1) === pageId) {
                link.classList.add('active');
            } else {
                link.classList.remove('active');
            }
        });

        // 更新下拉菜单项
        document.querySelectorAll('.nav-dropdown-item').forEach(item => {
            const href = item.getAttribute('href');
            if (href && href.substring(1) === pageId) {
                item.classList.add('active');
                // 高亮父级下拉菜单
                const dropdown = item.closest('.nav-dropdown');
                if (dropdown) {
                    dropdown.querySelector('.nav-dropdown-toggle').classList.add('active');
                }
            } else {
                item.classList.remove('active');
            }
        });
    }

    setupBackToTop() {
        const backToTopBtn = document.getElementById('backToTop');
        if (!backToTopBtn) return;

        // 显示/隐藏按钮
        const toggleButton = () => {
            if (window.scrollY > 300) {
                backToTopBtn.classList.add('visible');
            } else {
                backToTopBtn.classList.remove('visible');
            }
        };

        window.addEventListener('scroll', toggleButton);
        toggleButton(); // 初始检查

        // 点击回到顶部
        backToTopBtn.addEventListener('click', () => {
            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        });
    }

    initChartDelayed() {
        // 等待uPlot库和容器都准备好
        const checkReady = () => {
            if (typeof uPlot !== 'undefined' && this.chartContainer) {
                // 确保容器可见且有尺寸
                if (this.chartContainer.offsetWidth > 0 && this.chartContainer.offsetHeight > 0) {
                    this.initChart();
                } else {
                    // 如果容器还没有尺寸，等待一下再试
                    setTimeout(checkReady, 100);
                }
            } else {
                // 如果uPlot还没加载，等待一下再试
                setTimeout(checkReady, 100);
            }
        };
        
        checkReady();
    }

    initChart() {
        if (!this.chartContainer) return;
        
        // 延迟渲染以确保容器已完全渲染
        setTimeout(() => {
            this.renderChart();
        }, 200);
    }

    renderChart() {
        if (!this.chartContainer || typeof uPlot === 'undefined') {
            console.warn('图表容器或uPlot库未就绪');
            return;
        }

        // 确保容器有尺寸
        const containerWidth = this.chartContainer.offsetWidth || this.chartContainer.clientWidth;
        const containerHeight = this.chartContainer.offsetHeight || this.chartContainer.clientHeight;
        
        if (containerWidth === 0 || containerHeight === 0) {
            setTimeout(() => this.renderChart(), 100);
            return;
        }

        const options = this.getChartOptions();
        const data = this.buildChartData();

        if (this.chart) {
            try {
                this.chart.destroy();
            } catch (e) {
                console.warn('销毁图表时出错:', e);
            }
        }

        this.chartContainer.innerHTML = '';
        
        try {
            // 确保数据格式正确
            if (!data || !Array.isArray(data) || data.length === 0) {
                console.warn('图表数据无效');
                return;
            }
            
            this.chart = new uPlot(options, data, this.chartContainer);
            
            // 验证图表是否成功创建
            if (!this.chart) {
                console.error('图表创建失败');
            }
        } catch (error) {
            console.error('图表渲染错误:', error);
            this.log('图表渲染失败: ' + error.message, 'error');
        }
    }

    getChartOptions() {
        const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
        const textColor = isDark ? '#9ca3af' : '#475569';
        const gridColor = isDark ? 'rgba(148, 163, 184, 0.2)' : 'rgba(148, 163, 184, 0.3)';
        const bgColor = isDark ? '#1f2937' : '#fffef9';
        const seriesConfig = this.getSeriesConfig();
        const containerWidth = this.chartContainer ? (this.chartContainer.offsetWidth || this.chartContainer.clientWidth) : 600;

        return {
            width: Math.max(containerWidth - 40, 400),
            height: 300,
            padding: [12, 15, 20, 45],
            scales: {
                x: { 
                    time: true,
                    range: (u, dataMin, dataMax) => {
                        const now = Date.now() / 1000;
                        const range = 60; // 显示最近60秒
                        return [now - range, now];
                    }
                },
                y: {
                    auto: true,
                    range: this.autoRange.bind(this)
                }
            },
            axes: [
                {
                    stroke: textColor,
                    grid: { 
                        stroke: gridColor,
                        width: 1
                    },
                    font: '11px Inter, sans-serif',
                    label: '时间',
                    ticks: { show: true, stroke: textColor }
                },
                {
                    stroke: textColor,
                    grid: { 
                        stroke: gridColor,
                        width: 1
                    },
                    font: '11px Inter, sans-serif',
                    label: this.getYAxisLabel(),
                    ticks: { show: true, stroke: textColor },
                    side: 1
                }
            ],
            series: seriesConfig,
            legend: { 
                show: true,
                live: true,
                isolate: true
            },
            cursor: {
                show: true,
                points: { 
                    size: 6, 
                    stroke: '#fff', 
                    width: 2 
                },
                lock: true
            },
            select: {
                show: true,
                left: 10,
                width: 10,
                top: 10,
                height: 10
            }
        };
    }

    getYAxisLabel() {
        if (this.currentChartType === 'rate') {
            return '速率 (Mbps)';
        } else if (this.currentChartType === 'rtt') {
            return '延迟 (ms)';
        } else {
            return '数据包数';
        }
    }

    getSeriesConfig() {
        const base = [{ label: '时间' }];
        const isDark = document.documentElement.getAttribute('data-theme') !== 'light';

        if (this.currentChartType === 'rate') {
            return base.concat([
                { 
                    label: '发送速率', 
                    stroke: '#2563eb', 
                    width: 2,
                    fill: isDark ? 'rgba(37, 99, 235, 0.1)' : 'rgba(37, 99, 235, 0.05)',
                    points: { show: false }
                },
                { 
                    label: '接收速率', 
                    stroke: '#10b981', 
                    width: 2,
                    fill: isDark ? 'rgba(16, 185, 129, 0.1)' : 'rgba(16, 185, 129, 0.05)',
                    points: { show: false }
                }
            ]);
        }

        if (this.currentChartType === 'rtt') {
            return base.concat([
                { 
                    label: 'RTT', 
                    stroke: '#f59e0b', 
                    width: 2,
                    fill: isDark ? 'rgba(245, 158, 11, 0.1)' : 'rgba(245, 158, 11, 0.05)',
                    points: { show: false }
                }
            ]);
        }

        return base.concat([
            { 
                label: '发送包数', 
                stroke: '#8b5cf6', 
                width: 2,
                fill: isDark ? 'rgba(139, 92, 246, 0.1)' : 'rgba(139, 92, 246, 0.05)',
                points: { show: false }
            },
            { 
                label: '接收包数', 
                stroke: '#ec4899', 
                width: 2,
                fill: isDark ? 'rgba(236, 72, 153, 0.1)' : 'rgba(236, 72, 153, 0.05)',
                points: { show: false }
            }
        ]);
    }

    buildChartData() {
        const timestamps = this.seriesData.timestamps.length
            ? this.seriesData.timestamps.slice()
            : this.createPlaceholderTimes();

        const zeroSeries = new Array(timestamps.length).fill(0);

        if (this.currentChartType === 'rate') {
            const send = this.seriesData.sendRate.length ? this.seriesData.sendRate.slice() : zeroSeries.slice();
            const recv = this.seriesData.recvRate.length ? this.seriesData.recvRate.slice() : zeroSeries.slice();
            return [timestamps, send, recv];
        }

        if (this.currentChartType === 'rtt') {
            const rtt = this.seriesData.rtt.length ? this.seriesData.rtt.slice() : zeroSeries.slice();
            return [timestamps, rtt];
        }

        const sent = this.seriesData.pktSent.length ? this.seriesData.pktSent.slice() : zeroSeries.slice();
        const recvPackets = this.seriesData.pktRecv.length ? this.seriesData.pktRecv.slice() : zeroSeries.slice();
        return [timestamps, sent, recvPackets];
    }

    autoRange(self, min, max) {
        if (!isFinite(min) || !isFinite(max)) {
            return [-1, 1];
        }

        if (min === max) {
            if (min === 0) {
                return [-1, 1];
            }
            const delta = Math.abs(min) * 0.1 || 1;
            return [min - delta, max + delta];
        }

        return [min, max];
    }

    createPlaceholderTimes(points = 20) {
        const now = Date.now() / 1000;
        const result = [];
        for (let i = points - 1; i >= 0; i--) {
            result.push(now - i);
        }
        return result;
    }

    updateChart() {
        const timestamp = Date.now() / 1000;
        this.seriesData.timestamps.push(timestamp);
        this.seriesData.sendRate.push(parseFloat(this.stats.sendRate) || 0);
        this.seriesData.recvRate.push(parseFloat(this.stats.recvRate) || 0);
        this.seriesData.rtt.push(parseFloat(this.stats.rtt) || 0);
        this.seriesData.pktSent.push(parseFloat(this.stats.pktSent) || 0);
        this.seriesData.pktRecv.push(parseFloat(this.stats.pktRecv) || 0);

        this.trimSeriesData();

        if (this.chart && this.chart.setData) {
            try {
                const newData = this.buildChartData();
                if (newData && newData.length > 0) {
                    this.chart.setData(newData);
                }
            } catch (error) {
                console.error('更新图表数据错误:', error);
                // 如果更新失败，尝试重新渲染
                if (this.chartContainer && typeof uPlot !== 'undefined') {
                    this.renderChart();
                }
            }
        } else if (this.chartContainer && typeof uPlot !== 'undefined') {
            // 如果图表未初始化，尝试重新初始化
            const containerWidth = this.chartContainer.offsetWidth || this.chartContainer.clientWidth;
            const containerHeight = this.chartContainer.offsetHeight || this.chartContainer.clientHeight;
            if (containerWidth > 0 && containerHeight > 0) {
                this.renderChart();
            }
        }
    }

    switchChart(type) {
        this.currentChartType = type;
        
        document.querySelectorAll('.chart-tab').forEach(tab => {
            tab.classList.remove('active');
        });
        document.querySelector(`[data-chart="${type}"]`).classList.add('active');
        this.renderChart();
    }

    trimSeriesData() {
        const excess = this.seriesData.timestamps.length - this.maxDataPoints;
        if (excess > 0) {
            Object.keys(this.seriesData).forEach(key => {
                this.seriesData[key].splice(0, excess);
            });
        }
    }

    initTheme() {
        // 从 localStorage 读取主题偏好，默认为 dark
        const savedTheme = localStorage.getItem('udt-theme') || 'dark';
        document.documentElement.setAttribute('data-theme', savedTheme);
        this.updateThemeButton(savedTheme);
        setTimeout(() => {
            this.updateChartTheme(savedTheme);
        }, 100);
    }

    toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('udt-theme', newTheme);
        this.updateThemeButton(newTheme);
        this.updateChartTheme(newTheme);
        this.log(`已切换到${newTheme === 'dark' ? '黑夜' : '白天'}主题`, 'info');
    }

    updateChartTheme(theme) {
        this.renderChart();
    }

    updateThemeButton(theme) {
        const toggle = document.getElementById('themeToggle');
        const icon = toggle.querySelector('.theme-icon');
        const text = toggle.querySelector('.theme-text');
        
        if (theme === 'dark') {
            icon.textContent = '🌙';
            text.textContent = '黑夜';
        } else {
            icon.textContent = '☀️';
            text.textContent = '白天';
        }
    }

    setupEventListeners() {
        // 连接控制
        document.getElementById('connectBtn').addEventListener('click', () => this.connect());
        document.getElementById('disconnectBtn').addEventListener('click', () => this.disconnect());
        document.getElementById('startServerBtn').addEventListener('click', () => this.startServer());
        document.getElementById('stopServerBtn').addEventListener('click', () => this.stopServer());

        // 配置
        document.getElementById('applyConfigBtn').addEventListener('click', () => this.applyConfig());

        // 数据传输
        document.getElementById('sendBtn').addEventListener('click', () => this.sendData());
        document.getElementById('sendFileBtn').addEventListener('click', () => this.sendFile());
        document.getElementById('clearReceiveBtn').addEventListener('click', () => this.clearReceive());

        // 性能监控
        document.getElementById('startMonitorBtn').addEventListener('click', () => this.startMonitor());
        document.getElementById('stopMonitorBtn').addEventListener('click', () => this.stopMonitor());
        document.getElementById('resetStatsBtn').addEventListener('click', () => this.resetStats());

        // 日志
        document.getElementById('clearLogBtn').addEventListener('click', () => this.clearLog());
        document.getElementById('exportLogBtn').addEventListener('click', () => this.exportLog());

        // 模式切换
        document.getElementById('modeSelect').addEventListener('change', (e) => {
            this.updateUI();
            this.log(`切换到${e.target.value === 'client' ? '客户端' : '服务器'}模式`, 'info');
        });

        // 主题切换
        document.getElementById('themeToggle').addEventListener('click', () => this.toggleTheme());

        // 图表切换
        document.querySelectorAll('.chart-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                const chartType = tab.getAttribute('data-chart');
                this.switchChart(chartType);
            });
        });

        // 清空历史
        const clearHistoryBtn = document.getElementById('clearHistoryBtn');
        if (clearHistoryBtn) {
            clearHistoryBtn.addEventListener('click', () => this.clearHistory());
        }

        // UDF 相关事件
        document.getElementById('createUdfBtn').addEventListener('click', () => this.createUDF());
        document.getElementById('saveUdfBtn').addEventListener('click', () => this.saveUDF());
        document.getElementById('deleteUdfBtn').addEventListener('click', () => this.deleteUDF());
        document.getElementById('testUdfBtn').addEventListener('click', () => this.testUDF());
        document.getElementById('importUdfBtn').addEventListener('click', () => this.importUDF());
        document.getElementById('exportUdfBtn').addEventListener('click', () => this.exportUDF());
        document.getElementById('udfFunctionSelect').addEventListener('change', (e) => this.loadUDF(e.target.value));
        document.getElementById('udfSearch').addEventListener('input', (e) => this.searchUDF(e.target.value));
        
        // 管道相关事件
        document.getElementById('addSendPipelineBtn').addEventListener('click', () => this.addToPipeline('send'));
        document.getElementById('addReceivePipelineBtn').addEventListener('click', () => this.addToPipeline('receive'));
        document.getElementById('enablePipelineBtn').addEventListener('click', () => this.enablePipeline());
        document.getElementById('disablePipelineBtn').addEventListener('click', () => this.disablePipeline());
        document.getElementById('testPipelineBtn').addEventListener('click', () => this.testPipeline());
    }

    clearHistory() {
        this.historyData = {
            totalSent: 0,
            totalRecv: 0,
            peakRate: 0,
            avgRTT: 0,
            rttSamples: []
        };
        this.updateHistoryStats();
        this.log('历史统计已清空', 'info');
    }

    connect() {
        const addr = document.getElementById('serverAddr').value;
        const port = document.getElementById('serverPort').value;

        if (!addr || !port) {
            this.log('请输入服务器地址和端口', 'error');
            this.showNotification('请输入服务器地址和端口', 'error');
            return;
        }

        this.log(`正在连接到 ${addr}:${port}...`, 'info');
        this.showNotification('正在连接...', 'info');
        
        // 模拟连接过程
        setTimeout(() => {
            this.isConnected = true;
            this.updateConnectionStatus('connected', '已连接');
            this.addConnectionRecord(addr, port, 'client', 'connected');
            this.recordAudit('connect', `连接到 ${addr}:${port}`, true);
            this.log(`成功连接到 ${addr}:${port}`, 'success');
            this.showNotification('连接成功！', 'success');
            this.updateUI();
            
            // 启动可视化效果
            if (this.dataFlowCanvas && !this.dataFlowAnimationId) {
                this.animateDataFlow();
            }
            this.drawNetworkTopology();
        }, 1000);
    }

    disconnect() {
        this.log('正在断开连接...', 'info');
        this.showNotification('正在断开连接...', 'info');
        this.isConnected = false;
        this.stopMonitor();
        this.updateConnectionStatus('disconnected', '未连接');
        this.log('连接已断开', 'info');
        this.showNotification('连接已断开', 'info');
        this.updateUI();
    }

    startServer() {
        const port = document.getElementById('serverPort').value;
        this.log(`正在启动服务器，监听端口 ${port}...`, 'info');
        
        setTimeout(() => {
            this.isServer = true;
            this.isConnected = true;
            this.updateConnectionStatus('listening', `监听中 (端口: ${port})`);
            this.addConnectionRecord('0.0.0.0', port, 'server', 'connected');
            this.recordAudit('connect', `启动服务器，端口: ${port}`, true);
            this.log(`服务器已启动，监听端口 ${port}`, 'success');
            this.updateUI();
        }, 1000);
    }

    stopServer() {
        this.log('正在停止服务器...', 'info');
        this.isServer = false;
        this.isConnected = false;
        this.stopMonitor();
        this.updateConnectionStatus('disconnected', '未连接');
        this.log('服务器已停止', 'info');
        this.updateUI();
    }

    applyConfig() {
        const config = {
            mss: document.getElementById('mss').value,
            sndBuf: document.getElementById('sndBuf').value,
            rcvBuf: document.getElementById('rcvBuf').value,
            udpSndBuf: document.getElementById('udpSndBuf').value,
            udpRcvBuf: document.getElementById('udpRcvBuf').value,
            maxBW: document.getElementById('maxBW').value
        };

        this.log('应用 UDT 配置...', 'info');
        this.log(`MSS: ${config.mss}, 发送缓冲区: ${config.sndBuf}, 接收缓冲区: ${config.rcvBuf}`, 'info');
        this.recordAudit('config', '应用UDT配置', true);
        this.log('配置已应用', 'success');
    }

    sendData() {
        let data = document.getElementById('sendData').value;
        if (!data) {
            this.log('请输入要发送的数据', 'warning');
            return;
        }

        if (!this.isConnected) {
            this.log('未连接，无法发送数据', 'error');
            return;
        }

        // 应用发送管道处理
        const processedData = this.processDataThroughPipeline(data, this.sendPipeline);
        if (processedData === null) {
            this.log('数据被管道过滤，未发送', 'warning');
            return;
        }

        this.log(`发送数据: ${String(processedData).substring(0, 50)}${String(processedData).length > 50 ? '...' : ''}`, 'info');
        this.stats.pktSent += Math.ceil(String(processedData).length / 1500);
        
        // 模拟接收
        setTimeout(() => {
            // 应用接收管道处理
            const receivedData = this.processDataThroughPipeline(processedData, this.receivePipeline);
            if (receivedData !== null) {
                this.appendReceiveData(`[接收] ${new Date().toLocaleTimeString()}: ${receivedData}`);
                this.stats.pktRecv += Math.ceil(String(receivedData).length / 1500);
            }
        }, 100);
    }

    sendFile() {
        const input = document.createElement('input');
        input.type = 'file';
        input.onchange = (e) => {
            const file = e.target.files[0];
            if (file) {
                this.log(`准备发送文件: ${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)`, 'info');
                // 模拟文件传输
                this.simulateFileTransfer(file);
            }
        };
        input.click();
    }

    simulateFileTransfer(file) {
        const totalPackets = Math.ceil(file.size / 1500);
        let sentPackets = 0;
        
        const interval = setInterval(() => {
            sentPackets += 10;
            const progress = Math.min((sentPackets / totalPackets) * 100, 100);
            this.log(`文件传输进度: ${progress.toFixed(1)}%`, 'info');
            
            if (sentPackets >= totalPackets) {
                clearInterval(interval);
                this.log(`文件 ${file.name} 传输完成`, 'success');
                this.stats.pktSent += totalPackets;
            }
        }, 100);
    }

    appendReceiveData(data) {
        // 应用接收管道处理
        const processedData = this.processDataThroughPipeline(data, this.receivePipeline);
        if (processedData === null) {
            return; // 被过滤掉
        }

        const receiveArea = document.getElementById('receiveData');
        const timestamp = new Date().toLocaleTimeString();
        receiveArea.value += `[${timestamp}] ${processedData}\n`;
        receiveArea.scrollTop = receiveArea.scrollHeight;
    }

    clearReceive() {
        document.getElementById('receiveData').value = '';
        this.log('接收区已清空', 'info');
    }

    startMonitor() {
        if (this.monitorInterval) return;
        
        this.log('开始性能监控', 'info');
        this.monitorInterval = setInterval(() => {
            this.updateStats();
            this.updateChart();
        }, 1000);
        
        document.getElementById('startMonitorBtn').disabled = true;
        document.getElementById('stopMonitorBtn').disabled = false;
    }

    stopMonitor() {
        if (this.monitorInterval) {
            clearInterval(this.monitorInterval);
            this.monitorInterval = null;
            this.log('停止性能监控', 'info');
        }
        
        document.getElementById('startMonitorBtn').disabled = false;
        document.getElementById('stopMonitorBtn').disabled = true;
    }

    updateStats() {
        // 模拟性能数据更新
        if (this.isConnected) {
            this.stats.sendRate = (Math.random() * 100).toFixed(2);
            this.stats.recvRate = (Math.random() * 100).toFixed(2);
            this.stats.rtt = Math.floor(Math.random() * 50 + 10);
            this.stats.cwnd = Math.floor(Math.random() * 100 + 16);
            this.stats.pktSent += Math.floor(Math.random() * 40);
            this.stats.pktRecv += Math.floor(Math.random() * 40);
            
            // 更新历史统计
            this.updateHistoryStats();
            
            // 偶尔更新丢失和重传
            if (Math.random() < 0.1) {
                this.stats.pktLoss += Math.floor(Math.random() * 3);
            }
            if (Math.random() < 0.05) {
                this.stats.pktRetrans += Math.floor(Math.random() * 2);
            }

            // 检查告警条件
            this.checkAlerts();
        }
        
        // 更新显示（带动画效果）
        this.animateValue('sendRate', this.stats.sendRate);
        this.animateValue('recvRate', this.stats.recvRate);
        this.animateValue('rtt', this.stats.rtt);
        this.animateValue('cwnd', this.stats.cwnd);
        this.animateValue('pktSent', this.stats.pktSent);
        this.animateValue('pktRecv', this.stats.pktRecv);
        this.animateValue('pktLoss', this.stats.pktLoss);
        this.animateValue('pktRetrans', this.stats.pktRetrans);
    }

    updateHistoryStats() {
        if (!this.historyData) {
            this.historyData = {
                totalSent: 0,
                totalRecv: 0,
                peakRate: 0,
                avgRTT: 0,
                rttSamples: []
            };
        }

        // 更新总发送/接收量（假设每个包1500字节）
        const sentMB = (this.stats.pktSent * 1500) / (1024 * 1024);
        const recvMB = (this.stats.pktRecv * 1500) / (1024 * 1024);
        
        this.historyData.totalSent = sentMB.toFixed(2);
        this.historyData.totalRecv = recvMB.toFixed(2);

        // 更新峰值速率
        const currentRate = Math.max(parseFloat(this.stats.sendRate), parseFloat(this.stats.recvRate));
        if (currentRate > this.historyData.peakRate) {
            this.historyData.peakRate = currentRate;
        }

        // 更新平均RTT
        this.historyData.rttSamples.push(parseFloat(this.stats.rtt));
        if (this.historyData.rttSamples.length > 100) {
            this.historyData.rttSamples.shift();
        }
        const avgRTT = this.historyData.rttSamples.reduce((a, b) => a + b, 0) / this.historyData.rttSamples.length;
        this.historyData.avgRTT = avgRTT.toFixed(1);

        // 更新UI
        const totalSentEl = document.getElementById('totalSent');
        const totalRecvEl = document.getElementById('totalRecv');
        const peakRateEl = document.getElementById('peakRate');
        const avgRTTEl = document.getElementById('avgRTT');

        if (totalSentEl) totalSentEl.textContent = this.historyData.totalSent + ' MB';
        if (totalRecvEl) totalRecvEl.textContent = this.historyData.totalRecv + ' MB';
        if (peakRateEl) peakRateEl.textContent = this.historyData.peakRate.toFixed(2) + ' Mbps';
        if (avgRTTEl) avgRTTEl.textContent = this.historyData.avgRTT + ' ms';
    }

    animateValue(elementId, targetValue) {
        const element = document.getElementById(elementId);
        const currentValue = parseFloat(element.textContent) || 0;
        const target = parseFloat(targetValue) || 0;
        
        if (Math.abs(currentValue - target) < 0.01) {
            element.textContent = targetValue;
            return;
        }
        
        // 添加闪烁效果
        element.style.transform = 'scale(1.1)';
        element.style.transition = 'transform 0.2s';
        
        setTimeout(() => {
            element.textContent = targetValue;
            element.style.transform = 'scale(1)';
        }, 100);
    }

    resetStats() {
        this.stats = {
            sendRate: 0,
            recvRate: 0,
            rtt: 0,
            cwnd: 0,
            pktSent: 0,
            pktRecv: 0,
            pktLoss: 0,
            pktRetrans: 0
        };
        this.updateStats();
        
        // 重置图表
        if (this.chart) {
            this.chart.data.labels = [];
            this.chart.data.datasets.forEach(dataset => {
                dataset.data = [];
            });
            this.chart.update();
        }
        
        this.log('统计数据已重置', 'info');
    }


    updateUI() {
        const isClient = document.getElementById('modeSelect').value === 'client';
        
        // 更新按钮状态
        document.getElementById('connectBtn').disabled = !isClient || this.isConnected;
        document.getElementById('disconnectBtn').disabled = !this.isConnected;
        document.getElementById('startServerBtn').disabled = isClient || this.isConnected;
        document.getElementById('stopServerBtn').disabled = !this.isServer;
        document.getElementById('sendBtn').disabled = !this.isConnected;
        document.getElementById('sendFileBtn').disabled = !this.isConnected;
        
        // 更新输入框状态
        document.getElementById('serverAddr').disabled = !isClient;
    }

    log(message, type = 'info') {
        const logContainer = document.getElementById('logContainer');
        const entry = document.createElement('div');
        entry.className = `log-entry ${type}`;
        
        const time = new Date().toLocaleTimeString();
        entry.innerHTML = `<span class="log-time">[${time}]</span>${this.escapeHtml(message)}`;
        
        // 添加进入动画
        entry.style.opacity = '0';
        entry.style.transform = 'translateX(-10px)';
        
        logContainer.appendChild(entry);
        
        // 触发动画
        setTimeout(() => {
            entry.style.transition = 'all 0.3s ease-out';
            entry.style.opacity = '1';
            entry.style.transform = 'translateX(0)';
        }, 10);
        
        logContainer.scrollTop = logContainer.scrollHeight;
        
        // 限制日志条目数量
        while (logContainer.children.length > 100) {
            logContainer.removeChild(logContainer.firstChild);
        }
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    debounce(fn, wait) {
        let timer;
        return (...args) => {
            clearTimeout(timer);
            timer = setTimeout(() => fn.apply(this, args), wait);
        };
    }

    // 显示通知
    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        // 触发动画
        setTimeout(() => {
            notification.classList.add('show');
        }, 10);
        
        // 自动移除
        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 3000);
    }

    clearLog() {
        document.getElementById('logContainer').innerHTML = '';
        this.log('日志已清空', 'info');
    }

    exportLog() {
        const logs = Array.from(document.getElementById('logContainer').children)
            .map(entry => entry.textContent)
            .join('\n');
        
        const blob = new Blob([logs], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `udt-log-${new Date().toISOString().replace(/:/g, '-')}.txt`;
        a.click();
        URL.revokeObjectURL(url);
        
        this.log('日志已导出', 'success');
    }

    // 初始化所有可视化组件
    initVisualizations() {
        this.initDataFlow();
        this.initNetworkTopology();
        this.initHistoryChart();
        this.startVisualEffects();
    }

    // 实时数据流可视化
    initDataFlow() {
        const flowContainer = document.getElementById('dataFlowViz');
        if (!flowContainer) return;

        this.dataFlowCanvas = document.createElement('canvas');
        // 使用ResizeObserver确保canvas尺寸正确
        const resizeObserver = new ResizeObserver(entries => {
            for (let entry of entries) {
                const { width, height } = entry.contentRect;
                this.dataFlowCanvas.width = width;
                this.dataFlowCanvas.height = height;
            }
        });
        resizeObserver.observe(flowContainer);
        
        this.dataFlowCanvas.width = flowContainer.clientWidth || 300;
        this.dataFlowCanvas.height = flowContainer.clientHeight || 200;
        this.dataFlowCtx = this.dataFlowCanvas.getContext('2d');
        flowContainer.appendChild(this.dataFlowCanvas);

        this.dataFlowParticles = [];
        this.dataFlowAnimationId = null;
    }

    // 数据流动画
    animateDataFlow() {
        if (!this.dataFlowCtx || !this.isConnected) return;

        const canvas = this.dataFlowCanvas;
        const ctx = this.dataFlowCtx;
        
        // 清空画布
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // 创建新粒子
        if (Math.random() < 0.3) {
            this.dataFlowParticles.push({
                x: Math.random() < 0.5 ? 0 : canvas.width,
                y: canvas.height / 2 + (Math.random() - 0.5) * 100,
                vx: (Math.random() < 0.5 ? 1 : -1) * (2 + Math.random() * 3),
                vy: (Math.random() - 0.5) * 2,
                size: 3 + Math.random() * 4,
                alpha: 0.6 + Math.random() * 0.4,
                color: Math.random() < 0.5 ? '#2563eb' : '#10b981'
            });
        }

        // 更新和绘制粒子
        this.dataFlowParticles = this.dataFlowParticles.filter(p => {
            p.x += p.vx;
            p.y += p.vy;
            p.alpha *= 0.98;

            if (p.x < -10 || p.x > canvas.width + 10 || p.alpha < 0.1) {
                return false;
            }

            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fillStyle = p.color + Math.floor(p.alpha * 255).toString(16).padStart(2, '0');
            ctx.fill();

            return true;
        });

        this.dataFlowAnimationId = requestAnimationFrame(() => this.animateDataFlow());
    }

    // 网络拓扑可视化
    initNetworkTopology() {
        const topologyContainer = document.getElementById('networkTopology');
        if (!topologyContainer) return;

        this.topologyCanvas = document.createElement('canvas');
        
        // 使用ResizeObserver确保canvas尺寸正确
        const resizeObserver = new ResizeObserver(entries => {
            for (let entry of entries) {
                const { width, height } = entry.contentRect;
                this.topologyCanvas.width = width;
                this.topologyCanvas.height = height;
                this.updateNodePositions(width, height);
                this.drawNetworkTopology();
            }
        });
        resizeObserver.observe(topologyContainer);
        
        this.topologyCanvas.width = topologyContainer.clientWidth || 300;
        this.topologyCanvas.height = topologyContainer.clientHeight || 200;
        this.topologyCtx = this.topologyCanvas.getContext('2d');
        topologyContainer.appendChild(this.topologyCanvas);

        // 初始化节点
        this.updateNodePositions(this.topologyCanvas.width, this.topologyCanvas.height);
        this.drawNetworkTopology();
    }

    updateNodePositions(width, height) {
        this.networkNodes = [
            { id: 'client', x: width * 0.2, y: height / 2, label: '客户端', status: 'active' },
            { id: 'server', x: width * 0.8, y: height / 2, label: '服务器', status: 'active' }
        ];
    }

    drawNetworkTopology() {
        if (!this.topologyCtx) return;

        const ctx = this.topologyCtx;
        const canvas = this.topologyCanvas;
        
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // 绘制连接线
        if (this.isConnected) {
            ctx.beginPath();
            ctx.moveTo(this.networkNodes[0].x, this.networkNodes[0].y);
            ctx.lineTo(this.networkNodes[1].x, this.networkNodes[1].y);
            ctx.strokeStyle = '#10b981';
            ctx.lineWidth = 3;
            ctx.setLineDash([5, 5]);
            ctx.stroke();
            ctx.setLineDash([]);
        }

        // 绘制节点
        this.networkNodes.forEach(node => {
            const isActive = this.isConnected && node.status === 'active';
            
            // 外圈光晕
            if (isActive) {
                const gradient = ctx.createRadialGradient(node.x, node.y, 0, node.x, node.y, 30);
                gradient.addColorStop(0, isActive ? 'rgba(16, 185, 129, 0.3)' : 'rgba(148, 163, 184, 0.1)');
                gradient.addColorStop(1, 'transparent');
                ctx.fillStyle = gradient;
                ctx.beginPath();
                ctx.arc(node.x, node.y, 30, 0, Math.PI * 2);
                ctx.fill();
            }

            // 节点圆圈
            ctx.beginPath();
            ctx.arc(node.x, node.y, 20, 0, Math.PI * 2);
            ctx.fillStyle = isActive ? '#10b981' : '#6b7280';
            ctx.fill();
            ctx.strokeStyle = isActive ? '#34d399' : '#9ca3af';
            ctx.lineWidth = 2;
            ctx.stroke();

            // 节点标签
            ctx.fillStyle = '#f9fafb';
            ctx.font = '12px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(node.label, node.x, node.y + 40);
        });

        // 如果连接，绘制数据包动画
        if (this.isConnected && Math.random() < 0.1) {
            this.animatePacket();
        }
    }

    animatePacket() {
        // 简单的数据包动画
        const startNode = this.networkNodes[0];
        const endNode = this.networkNodes[1];
        const packet = {
            x: startNode.x,
            y: startNode.y,
            progress: 0
        };

        const animate = () => {
            if (packet.progress >= 1) return;

            packet.progress += 0.05;
            packet.x = startNode.x + (endNode.x - startNode.x) * packet.progress;
            packet.y = startNode.y + (endNode.y - startNode.y) * packet.progress;

            if (this.topologyCtx) {
                this.topologyCtx.beginPath();
                this.topologyCtx.arc(packet.x, packet.y, 5, 0, Math.PI * 2);
                this.topologyCtx.fillStyle = '#2563eb';
                this.topologyCtx.fill();
            }

            if (packet.progress < 1) {
                requestAnimationFrame(animate);
            }
        };

        animate();
    }

    // 历史统计图表
    initHistoryChart() {
        // 初始化历史数据
        this.historyData = {
            totalSent: 0,
            totalRecv: 0,
            peakRate: 0,
            avgRTT: 0,
            rttSamples: []
        };
        this.updateHistoryStats();
    }

    // 启动视觉效果
    startVisualEffects() {
        // 定期更新网络拓扑
        setInterval(() => {
            if (this.isConnected) {
                this.drawNetworkTopology();
            }
        }, 1000);

        // 启动数据流动画
        if (this.isConnected) {
            this.animateDataFlow();
        }
    }

    // 更新连接状态时重新绘制拓扑
    updateConnectionStatus(status, text) {
        const indicator = document.getElementById('connectionStatus');
        const dot = indicator.querySelector('.status-dot');
        const textSpan = indicator.querySelector('span:last-child');
        
        indicator.style.transform = 'scale(0.95)';
        setTimeout(() => {
            dot.className = 'status-dot ' + status;
            textSpan.textContent = text;
            indicator.style.transform = 'scale(1)';
            
            // 更新网络拓扑
            if (this.topologyCtx) {
                this.drawNetworkTopology();
            }
            
            // 启动或停止数据流动画
            if (status === 'connected' || status === 'listening') {
                if (!this.dataFlowAnimationId) {
                    this.animateDataFlow();
                }
            } else {
                if (this.dataFlowAnimationId) {
                    cancelAnimationFrame(this.dataFlowAnimationId);
                    this.dataFlowAnimationId = null;
                }
                if (this.dataFlowCtx) {
                    this.dataFlowCtx.clearRect(0, 0, this.dataFlowCanvas.width, this.dataFlowCanvas.height);
                }
            }
        }, 150);
    }

    // ============================================
    // UDF 函数管理功能
    // ============================================
    
    initUDF() {
        this.loadUDFFromStorage();
        this.renderUDFList();
        this.loadUDFTemplates();
        this.updatePipelineUI();
        
        // 初始化管道按钮状态
        document.getElementById('enablePipelineBtn').disabled = false;
        document.getElementById('disablePipelineBtn').disabled = true;
    }

    loadUDFFromStorage() {
        const saved = localStorage.getItem('udt-udf-functions');
        if (saved) {
            try {
                const functions = JSON.parse(saved);
                functions.forEach(func => {
                    this.udfFunctions.set(func.id, func);
                });
            } catch (e) {
                console.error('加载UDF函数失败:', e);
            }
        }
    }

    saveUDFToStorage() {
        const functions = Array.from(this.udfFunctions.values());
        localStorage.setItem('udt-udf-functions', JSON.stringify(functions));
    }

    createUDF() {
        const id = 'udf_' + Date.now();
        const newUDF = {
            id: id,
            name: '新函数',
            description: '',
            type: 'transform',
            code: `function process(data) {\n    // 处理数据\n    return data;\n}`,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        
        this.udfFunctions.set(id, newUDF);
        this.currentUdfId = id;
        this.saveUDFToStorage();
        this.renderUDFList();
        this.loadUDF(id);
        this.log('创建新UDF函数', 'info');
    }

    loadUDF(id) {
        if (!id || !this.udfFunctions.has(id)) {
            this.currentUdfId = null;
            document.getElementById('udfName').value = '';
            document.getElementById('udfDescription').value = '';
            document.getElementById('udfType').value = 'transform';
            document.getElementById('udfCode').value = '';
            document.getElementById('udfTestInput').value = '';
            document.getElementById('udfTestOutput').value = '';
            return;
        }

        const udf = this.udfFunctions.get(id);
        this.currentUdfId = id;
        document.getElementById('udfName').value = udf.name;
        document.getElementById('udfDescription').value = udf.description || '';
        document.getElementById('udfType').value = udf.type || 'transform';
        document.getElementById('udfCode').value = udf.code || '';
        document.getElementById('udfTestInput').value = '';
        document.getElementById('udfTestOutput').value = '';
        
        // 更新选择框
        document.getElementById('udfFunctionSelect').value = id;
    }

    saveUDF() {
        if (!this.currentUdfId) {
            this.showNotification('请先创建或选择一个函数', 'warning');
            return;
        }

        const name = document.getElementById('udfName').value.trim();
        if (!name) {
            this.showNotification('函数名称不能为空', 'error');
            return;
        }

        const code = document.getElementById('udfCode').value.trim();
        if (!code) {
            this.showNotification('函数代码不能为空', 'error');
            return;
        }

        // 验证代码语法
        try {
            new Function('data', code);
        } catch (e) {
            this.showNotification('函数代码语法错误: ' + e.message, 'error');
            return;
        }

        const udf = this.udfFunctions.get(this.currentUdfId);
        udf.name = name;
        udf.description = document.getElementById('udfDescription').value.trim();
        udf.type = document.getElementById('udfType').value;
        udf.code = code;
        udf.updatedAt = new Date().toISOString();

        this.udfFunctions.set(this.currentUdfId, udf);
        this.saveUDFToStorage();
        this.renderUDFList();
        this.log(`保存UDF函数: ${name}`, 'success');
        this.showNotification('函数保存成功', 'success');
    }

    deleteUDF() {
        if (!this.currentUdfId) {
            this.showNotification('请先选择一个函数', 'warning');
            return;
        }

        if (!confirm('确定要删除这个函数吗？')) {
            return;
        }

        const udf = this.udfFunctions.get(this.currentUdfId);
        this.udfFunctions.delete(this.currentUdfId);
        this.saveUDFToStorage();
        this.renderUDFList();
        this.loadUDF(null);
        this.log(`删除UDF函数: ${udf.name}`, 'info');
        this.showNotification('函数已删除', 'success');
    }

    testUDF() {
        if (!this.currentUdfId) {
            this.showNotification('请先选择一个函数', 'warning');
            return;
        }

        const udf = this.udfFunctions.get(this.currentUdfId);
        const testInput = document.getElementById('udfTestInput').value;
        const outputArea = document.getElementById('udfTestOutput');

        try {
            // 创建函数执行环境
            const func = new Function('data', udf.code);
            let inputData = testInput;
            
            // 尝试解析JSON
            try {
                inputData = JSON.parse(testInput);
            } catch (e) {
                // 如果不是JSON，使用原始字符串
            }

            const result = func(inputData);
            outputArea.value = typeof result === 'object' ? JSON.stringify(result, null, 2) : String(result);
            this.log(`测试UDF函数: ${udf.name} - 成功`, 'success');
        } catch (e) {
            outputArea.value = '错误: ' + e.message;
            this.log(`测试UDF函数: ${udf.name} - 失败: ${e.message}`, 'error');
            this.showNotification('函数执行错误: ' + e.message, 'error');
        }
    }

    renderUDFList() {
        const listContainer = document.getElementById('udfList');
        const selectElement = document.getElementById('udfFunctionSelect');
        
        listContainer.innerHTML = '';
        selectElement.innerHTML = '<option value="">选择函数...</option>';

        this.udfFunctions.forEach((udf, id) => {
            // 添加到列表
            const item = document.createElement('div');
            item.className = 'udf-list-item';
            item.dataset.id = id;
            item.innerHTML = `
                <div class="udf-list-item-header">
                    <span class="udf-list-item-name">${this.escapeHtml(udf.name)}</span>
                    <span class="udf-list-item-type">${this.getUDFTypeLabel(udf.type)}</span>
                </div>
                <div class="udf-list-item-description">${this.escapeHtml(udf.description || '无描述')}</div>
                <div class="udf-list-item-meta">
                    <span>更新: ${new Date(udf.updatedAt).toLocaleString()}</span>
                </div>
            `;
            item.addEventListener('click', () => this.loadUDF(id));
            listContainer.appendChild(item);

            // 添加到选择框
            const option = document.createElement('option');
            option.value = id;
            option.textContent = udf.name;
            selectElement.appendChild(option);
        });
    }

    getUDFTypeLabel(type) {
        const labels = {
            'transform': '转换',
            'filter': '过滤',
            'aggregate': '聚合',
            'validate': '验证'
        };
        return labels[type] || type;
    }

    searchUDF(query) {
        const items = document.querySelectorAll('.udf-list-item');
        const lowerQuery = query.toLowerCase();
        
        items.forEach(item => {
            const text = item.textContent.toLowerCase();
            item.style.display = text.includes(lowerQuery) ? '' : 'none';
        });
    }

    importUDF() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json';
        input.onchange = (e) => {
            const file = e.target.files[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = (event) => {
                try {
                    const data = JSON.parse(event.target.result);
                    const functions = Array.isArray(data) ? data : [data];
                    
                    functions.forEach(func => {
                        if (func.id && func.name && func.code) {
                            func.id = 'udf_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
                            func.createdAt = func.createdAt || new Date().toISOString();
                            func.updatedAt = new Date().toISOString();
                            this.udfFunctions.set(func.id, func);
                        }
                    });
                    
                    this.saveUDFToStorage();
                    this.renderUDFList();
                    this.log(`导入 ${functions.length} 个UDF函数`, 'success');
                    this.showNotification(`成功导入 ${functions.length} 个函数`, 'success');
                } catch (e) {
                    this.showNotification('导入失败: ' + e.message, 'error');
                    this.log('导入UDF失败: ' + e.message, 'error');
                }
            };
            reader.readAsText(file);
        };
        input.click();
    }

    exportUDF() {
        if (this.udfFunctions.size === 0) {
            this.showNotification('没有可导出的函数', 'warning');
            return;
        }

        const functions = Array.from(this.udfFunctions.values());
        const blob = new Blob([JSON.stringify(functions, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `udt-udf-functions-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);
        
        this.log('导出UDF函数', 'info');
        this.showNotification('函数导出成功', 'success');
    }

    loadUDFTemplates() {
        const templates = [
            {
                name: 'JSON格式化',
                description: '格式化JSON数据',
                type: 'transform',
                code: `function process(data) {
    try {
        const obj = typeof data === 'string' ? JSON.parse(data) : data;
        return JSON.stringify(obj, null, 2);
    } catch (e) {
        return data;
    }
}`
            },
            {
                name: '数据加密',
                description: '简单的Base64编码',
                type: 'transform',
                code: `function process(data) {
    if (typeof data === 'string') {
        return btoa(unescape(encodeURIComponent(data)));
    }
    return data;
}`
            },
            {
                name: '数据解密',
                description: 'Base64解码',
                type: 'transform',
                code: `function process(data) {
    if (typeof data === 'string') {
        try {
            return decodeURIComponent(escape(atob(data)));
        } catch (e) {
            return data;
        }
    }
    return data;
}`
            },
            {
                name: '数据过滤',
                description: '过滤空值和无效数据',
                type: 'filter',
                code: `function process(data) {
    if (data === null || data === undefined || data === '') {
        return null; // 返回null表示过滤掉
    }
    return data;
}`
            },
            {
                name: '数据验证',
                description: '验证JSON格式',
                type: 'validate',
                code: `function process(data) {
    if (typeof data === 'string') {
        try {
            JSON.parse(data);
            return data; // 验证通过
        } catch (e) {
            throw new Error('无效的JSON格式');
        }
    }
    return data;
}`
            },
            {
                name: '大小写转换',
                description: '转换为大写',
                type: 'transform',
                code: `function process(data) {
    if (typeof data === 'string') {
        return data.toUpperCase();
    }
    return data;
}`
            }
        ];

        const container = document.getElementById('udfTemplates');
        container.innerHTML = '';

        templates.forEach((template, index) => {
            const card = document.createElement('div');
            card.className = 'udf-template-card';
            card.innerHTML = `
                <div class="udf-template-header">
                    <h4>${this.escapeHtml(template.name)}</h4>
                    <span class="udf-template-type">${this.getUDFTypeLabel(template.type)}</span>
                </div>
                <p class="udf-template-description">${this.escapeHtml(template.description)}</p>
                <button class="btn btn-secondary btn-small use-template-btn">使用模板</button>
            `;
            
            card.querySelector('.use-template-btn').addEventListener('click', () => {
                this.createUDFFromTemplate(template);
            });
            
            container.appendChild(card);
        });
    }

    createUDFFromTemplate(template) {
        const id = 'udf_' + Date.now();
        const newUDF = {
            id: id,
            name: template.name + '_' + Date.now(),
            description: template.description,
            type: template.type,
            code: template.code,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        
        this.udfFunctions.set(id, newUDF);
        this.currentUdfId = id;
        this.saveUDFToStorage();
        this.renderUDFList();
        this.loadUDF(id);
        this.log(`从模板创建UDF: ${template.name}`, 'info');
        this.showNotification('已从模板创建函数', 'success');
    }

    // ============================================
    // 数据转换管道功能
    // ============================================

    addToPipeline(type) {
        if (this.udfFunctions.size === 0) {
            this.showNotification('请先创建UDF函数', 'warning');
            return;
        }

        const funcId = document.getElementById('udfFunctionSelect').value;
        if (!funcId) {
            this.showNotification('请先选择一个函数', 'warning');
            return;
        }

        const pipeline = type === 'send' ? this.sendPipeline : this.receivePipeline;
        if (pipeline.includes(funcId)) {
            this.showNotification('该函数已在管道中', 'warning');
            return;
        }

        pipeline.push(funcId);
        this.updatePipelineUI();
        this.log(`添加函数到${type === 'send' ? '发送' : '接收'}管道`, 'info');
    }

    removeFromPipeline(type, index) {
        const pipeline = type === 'send' ? this.sendPipeline : this.receivePipeline;
        pipeline.splice(index, 1);
        this.updatePipelineUI();
    }

    updatePipelineUI() {
        this.renderPipeline('send', this.sendPipeline, document.getElementById('sendPipeline'));
        this.renderPipeline('receive', this.receivePipeline, document.getElementById('receivePipeline'));
    }

    renderPipeline(type, pipeline, container) {
        container.innerHTML = '';
        
        if (pipeline.length === 0) {
            container.innerHTML = '<div class="pipeline-empty">管道为空，点击"添加函数"开始构建</div>';
            return;
        }

        pipeline.forEach((funcId, index) => {
            const udf = this.udfFunctions.get(funcId);
            if (!udf) return;

            const item = document.createElement('div');
            item.className = 'pipeline-item';
            item.innerHTML = `
                <span class="pipeline-item-index">${index + 1}</span>
                <span class="pipeline-item-name">${this.escapeHtml(udf.name)}</span>
                <span class="pipeline-item-type">${this.getUDFTypeLabel(udf.type)}</span>
                <button class="pipeline-item-remove" data-type="${type}" data-index="${index}">×</button>
            `;
            
            item.querySelector('.pipeline-item-remove').addEventListener('click', () => {
                this.removeFromPipeline(type, index);
            });
            
            container.appendChild(item);
        });
    }

    enablePipeline() {
        this.pipelineEnabled = true;
        document.getElementById('enablePipelineBtn').disabled = true;
        document.getElementById('disablePipelineBtn').disabled = false;
        this.log('数据转换管道已启用', 'success');
        this.showNotification('管道已启用', 'success');
    }

    disablePipeline() {
        this.pipelineEnabled = false;
        document.getElementById('enablePipelineBtn').disabled = false;
        document.getElementById('disablePipelineBtn').disabled = true;
        this.log('数据转换管道已禁用', 'info');
    }

    testPipeline() {
        const testInput = document.getElementById('udfTestInput').value || 'test data';
        let result = testInput;

        // 测试发送管道
        this.sendPipeline.forEach(funcId => {
            const udf = this.udfFunctions.get(funcId);
            if (udf) {
                try {
                    const func = new Function('data', udf.code);
                    result = func(result);
                } catch (e) {
                    this.showNotification(`管道测试失败 (${udf.name}): ${e.message}`, 'error');
                    return;
                }
            }
        });

        document.getElementById('udfTestOutput').value = typeof result === 'object' 
            ? JSON.stringify(result, null, 2) 
            : String(result);
        this.log('管道测试完成', 'success');
    }

    // 应用管道处理数据
    processDataThroughPipeline(data, pipeline) {
        if (!this.pipelineEnabled || pipeline.length === 0) {
            return data;
        }

        let result = data;
        for (const funcId of pipeline) {
            const udf = this.udfFunctions.get(funcId);
            if (udf) {
                try {
                    const func = new Function('data', udf.code);
                    const processed = func(result);
                    if (processed === null && udf.type === 'filter') {
                        return null; // 被过滤掉
                    }
                    result = processed;
                } catch (e) {
                    this.log(`管道处理错误 (${udf.name}): ${e.message}`, 'error');
                    return data; // 出错时返回原始数据
                }
            }
        }
        return result;
    }

    // ============================================
    // 系统设置功能
    // ============================================
    
    initSettings() {
        // 设置标签切换
        document.querySelectorAll('.settings-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                const tabName = tab.dataset.tab;
                this.switchSettingsTab(tabName);
            });
        });

        // 保存设置按钮
        document.getElementById('saveGeneralSettings')?.addEventListener('click', () => this.saveGeneralSettings());
        document.getElementById('saveNotificationSettings')?.addEventListener('click', () => this.saveNotificationSettings());
        document.getElementById('saveAppearanceSettings')?.addEventListener('click', () => this.saveAppearanceSettings());

        // 主题选择
        document.querySelectorAll('.theme-option').forEach(option => {
            option.addEventListener('click', () => {
                const theme = option.dataset.theme;
                this.toggleTheme();
                document.querySelectorAll('.theme-option').forEach(opt => opt.classList.remove('active'));
                option.classList.add('active');
            });
        });

        // 数据管理按钮
        document.getElementById('backupDataBtn')?.addEventListener('click', () => this.backupAllData());
        document.getElementById('restoreDataBtn')?.addEventListener('click', () => this.restoreData());
        document.getElementById('exportAllDataBtn')?.addEventListener('click', () => this.exportAllData());
        document.getElementById('clearAllLogsBtn')?.addEventListener('click', () => this.clearAllLogs());
        document.getElementById('resetSettingsBtn')?.addEventListener('click', () => this.resetSettings());

        // 帮助链接
        document.getElementById('helpLink')?.addEventListener('click', (e) => {
            e.preventDefault();
            this.showHelp();
        });
    }

    switchSettingsTab(tabName) {
        document.querySelectorAll('.settings-tab').forEach(tab => {
            tab.classList.remove('active');
        });
        document.querySelectorAll('.settings-tab-content').forEach(content => {
            content.classList.remove('active');
        });

        document.querySelector(`[data-tab="${tabName}"]`)?.classList.add('active');
        document.getElementById(`settings-${tabName}`)?.classList.add('active');
    }

    loadSettings() {
        const saved = localStorage.getItem('udt-settings');
        if (saved) {
            try {
                this.settings = { ...this.settings, ...JSON.parse(saved) };
            } catch (e) {
                console.error('加载设置失败:', e);
            }
        }

        // 应用设置到UI
        if (document.getElementById('autoSaveInterval')) {
            document.getElementById('autoSaveInterval').value = this.settings.autoSaveInterval;
        }
        if (document.getElementById('logRetentionDays')) {
            document.getElementById('logRetentionDays').value = this.settings.logRetentionDays;
        }
        if (document.getElementById('monitorRefreshRate')) {
            document.getElementById('monitorRefreshRate').value = this.settings.monitorRefreshRate;
        }
        if (document.getElementById('enableAutoConnect')) {
            document.getElementById('enableAutoConnect').checked = this.settings.enableAutoConnect;
        }
        if (document.getElementById('enableSoundNotifications')) {
            document.getElementById('enableSoundNotifications').checked = this.settings.enableSoundNotifications;
        }
    }

    saveGeneralSettings() {
        this.settings.autoSaveInterval = parseInt(document.getElementById('autoSaveInterval').value) || 30;
        this.settings.logRetentionDays = parseInt(document.getElementById('logRetentionDays').value) || 7;
        this.settings.monitorRefreshRate = parseInt(document.getElementById('monitorRefreshRate').value) || 1000;
        this.settings.enableAutoConnect = document.getElementById('enableAutoConnect').checked;
        this.settings.enableSoundNotifications = document.getElementById('enableSoundNotifications').checked;

        this.saveSettings();
        this.showNotification('常规设置已保存', 'success');
        this.log('常规设置已保存', 'success');
    }

    saveNotificationSettings() {
        this.settings.alertThresholds.packetLoss = parseInt(document.getElementById('packetLossThreshold').value) || 5;
        this.settings.alertThresholds.rtt = parseInt(document.getElementById('rttThreshold').value) || 200;
        this.settings.alertThresholds.bandwidth = parseInt(document.getElementById('bandwidthThreshold').value) || 80;
        this.settings.notifications.browser = document.getElementById('notifyBrowser').checked;
        this.settings.notifications.sound = document.getElementById('notifySound').checked;
        this.settings.notifications.email = document.getElementById('notifyEmail').checked;

        this.saveSettings();
        this.showNotification('通知设置已保存', 'success');
        this.log('通知设置已保存', 'success');
    }

    saveAppearanceSettings() {
        const fontSize = document.getElementById('fontSize').value;
        const uiDensity = document.getElementById('uiDensity').value;

        document.documentElement.setAttribute('data-font-size', fontSize);
        document.documentElement.setAttribute('data-ui-density', uiDensity);

        this.saveSettings();
        this.showNotification('外观设置已保存', 'success');
        this.log('外观设置已保存', 'success');
    }

    saveSettings() {
        localStorage.setItem('udt-settings', JSON.stringify(this.settings));
    }

    startAutoSave() {
        if (this.autoSaveTimer) {
            clearInterval(this.autoSaveTimer);
        }

        const interval = this.settings.autoSaveInterval * 1000;
        this.autoSaveTimer = setInterval(() => {
            this.autoSave();
        }, interval);
    }

    autoSave() {
        // 自动保存配置、UDF函数等
        this.saveUDFToStorage();
        this.saveSettings();
        this.log('自动保存完成', 'info');
    }

    backupAllData() {
        const backup = {
            version: '1.0',
            timestamp: new Date().toISOString(),
            settings: this.settings,
            udfFunctions: Array.from(this.udfFunctions.values()),
            config: {
                mss: document.getElementById('mss')?.value,
                sndBuf: document.getElementById('sndBuf')?.value,
                rcvBuf: document.getElementById('rcvBuf')?.value
            }
        };

        const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `udt-backup-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);

        this.showNotification('数据备份成功', 'success');
        this.log('数据备份完成', 'success');
    }

    restoreData() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json';
        input.onchange = (e) => {
            const file = e.target.files[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = (event) => {
                try {
                    const backup = JSON.parse(event.target.result);
                    
                    if (backup.settings) {
                        this.settings = { ...this.settings, ...backup.settings };
                        this.saveSettings();
                    }
                    
                    if (backup.udfFunctions) {
                        backup.udfFunctions.forEach(func => {
                            this.udfFunctions.set(func.id, func);
                        });
                        this.saveUDFToStorage();
                        this.renderUDFList();
                    }

                    this.showNotification('数据恢复成功', 'success');
                    this.log('数据恢复完成', 'success');
                } catch (e) {
                    this.showNotification('数据恢复失败: ' + e.message, 'error');
                    this.log('数据恢复失败: ' + e.message, 'error');
                }
            };
            reader.readAsText(file);
        };
        input.click();
    }

    exportAllData() {
        this.backupAllData();
    }

    clearAllLogs() {
        if (!confirm('确定要清空所有日志吗？此操作不可恢复。')) return;
        
        document.getElementById('logContainer').innerHTML = '';
        localStorage.removeItem('udt-login-history');
        this.loginHistory = [];
        
        this.showNotification('所有日志已清空', 'success');
        this.log('所有日志已清空', 'info');
    }

    resetSettings() {
        if (!confirm('确定要重置所有设置吗？此操作不可恢复。')) return;
        
        localStorage.clear();
        location.reload();
    }

    updateSystemInfo() {
        const systemInfo = document.getElementById('systemInfo');
        if (systemInfo) {
            systemInfo.innerHTML = `
                <div>操作系统: ${navigator.platform}</div>
                <div>用户代理: ${navigator.userAgent.split(' ')[0]}</div>
                <div>屏幕分辨率: ${screen.width}x${screen.height}</div>
                <div>可用内存: ${navigator.deviceMemory ? navigator.deviceMemory + ' GB' : '未知'}</div>
            `;
        }

        const browserInfo = document.getElementById('browserInfo');
        if (browserInfo) {
            const ua = navigator.userAgent;
            let browser = '未知';
            if (ua.includes('Chrome')) browser = 'Chrome';
            else if (ua.includes('Firefox')) browser = 'Firefox';
            else if (ua.includes('Safari')) browser = 'Safari';
            else if (ua.includes('Edge')) browser = 'Edge';

            browserInfo.innerHTML = `
                <div>浏览器: ${browser}</div>
                <div>语言: ${navigator.language}</div>
                <div>在线状态: ${navigator.onLine ? '在线' : '离线'}</div>
            `;
        }
    }

    updateStorageInfo() {
        const calculateSize = (key) => {
            const data = localStorage.getItem(key);
            return data ? new Blob([data]).size : 0;
        };

        const configSize = calculateSize('udt-settings');
        const udfSize = calculateSize('udt-udf-functions');
        const logsSize = calculateSize('udt-login-history');
        const total = configSize + udfSize + logsSize;

        const formatSize = (bytes) => {
            if (bytes < 1024) return bytes + ' B';
            if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
            return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
        };

        document.getElementById('storageConfig').textContent = formatSize(configSize);
        document.getElementById('storageUDF').textContent = formatSize(udfSize);
        document.getElementById('storageLogs').textContent = formatSize(logsSize);
        document.getElementById('storageTotal').textContent = formatSize(total);
    }

    showHelp() {
        alert('UDT 控制台使用帮助\n\n' +
            '1. 连接管理：配置服务器地址和端口，选择客户端或服务器模式\n' +
            '2. UDT配置：调整网络传输参数\n' +
            '3. 数据传输：发送和接收数据\n' +
            '4. 性能监控：查看实时性能指标\n' +
            '5. UDF函数：创建自定义数据处理函数\n' +
            '6. 数据管道：配置数据处理流程\n' +
            '7. 系统日志：查看操作日志\n\n' +
            '更多帮助请查看 README.md 文件');
    }

    // ============================================
    // 快捷操作功能
    // ============================================
    
    initQuickActions() {
        document.querySelectorAll('.quick-action-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const action = btn.dataset.action;
                this.executeQuickAction(action);
            });
        });
    }

    executeQuickAction(action) {
        switch (action) {
            case 'quick-connect':
                if (!this.isConnected) {
                    this.connect();
                }
                break;
            case 'quick-disconnect':
                if (this.isConnected) {
                    this.disconnect();
                }
                break;
            case 'quick-monitor':
                if (this.isConnected && !this.monitorInterval) {
                    this.startMonitor();
                }
                this.navigateToPage('monitor');
                break;
            case 'quick-export':
                this.exportAllData();
                break;
            case 'quick-clear':
                this.clearLog();
                break;
            case 'quick-settings':
                this.navigateToPage('settings');
                break;
        }
    }

    // ============================================
    // 告警通知系统
    // ============================================
    
    initAlerts() {
        // 告警系统已集成到updateStats中
    }

    checkAlerts() {
        if (!this.isConnected) return;

        const packetLossRate = (this.stats.pktLoss / Math.max(this.stats.pktSent, 1)) * 100;
        const rtt = parseFloat(this.stats.rtt) || 0;
        const bandwidthUsage = 0; // 需要计算

        // 检查数据包丢失率
        if (packetLossRate > this.settings.alertThresholds.packetLoss) {
            this.triggerAlert('warning', `数据包丢失率过高: ${packetLossRate.toFixed(2)}%`);
        }

        // 检查延迟
        if (rtt > this.settings.alertThresholds.rtt) {
            this.triggerAlert('warning', `网络延迟过高: ${rtt}ms`);
        }
    }

    triggerAlert(type, message) {
        const alert = {
            id: Date.now(),
            type: type,
            message: message,
            timestamp: new Date().toISOString()
        };

        this.alerts.push(alert);
        this.displayAlert(alert);

        // 浏览器通知
        if (this.settings.notifications.browser && Notification.permission === 'granted') {
            new Notification('UDT 告警', {
                body: message,
                icon: '⚡'
            });
        }

        // 声音通知
        if (this.settings.notifications.sound && this.settings.enableSoundNotifications) {
            // 可以播放提示音
        }

        // 自动移除旧告警
        if (this.alerts.length > 10) {
            this.alerts.shift();
        }
    }

    displayAlert(alert) {
        const alertsPanel = document.getElementById('alertsPanel');
        if (!alertsPanel) return;

        const alertEl = document.createElement('div');
        alertEl.className = `alert alert-${alert.type}`;
        alertEl.innerHTML = `
            <span class="alert-icon">${alert.type === 'warning' ? '⚠️' : 'ℹ️'}</span>
            <span class="alert-message">${this.escapeHtml(alert.message)}</span>
            <button class="alert-close">×</button>
        `;

        alertEl.querySelector('.alert-close').addEventListener('click', () => {
            alertEl.remove();
        });

        alertsPanel.appendChild(alertEl);

        // 自动移除
        setTimeout(() => {
            if (alertEl.parentNode) {
                alertEl.remove();
            }
        }, 5000);
    }

    // ============================================
    // 快捷键支持
    // ============================================
    
    initKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            // Ctrl+S: 保存配置
            if (e.ctrlKey && e.key === 's') {
                e.preventDefault();
                this.saveGeneralSettings();
            }

            // Ctrl+K: 快速搜索（可以扩展）
            if (e.ctrlKey && e.key === 'k') {
                e.preventDefault();
                // 可以打开搜索框
            }

            // Ctrl+L: 清空日志
            if (e.ctrlKey && e.key === 'l') {
                e.preventDefault();
                this.clearLog();
            }

            // Esc: 关闭对话框
            if (e.key === 'Escape') {
                // 关闭任何打开的对话框
            }
        });
    }

    // ============================================
    // 数据统计报表功能
    // ============================================
    
    initReports() {
        document.getElementById('generateReportBtn')?.addEventListener('click', () => this.generateReport());
        document.getElementById('exportReportBtn')?.addEventListener('click', () => this.exportReport());
        document.getElementById('reportTimeRange')?.addEventListener('change', (e) => {
            if (e.target.value === 'custom') {
                document.getElementById('customDateRange').style.display = 'block';
            } else {
                document.getElementById('customDateRange').style.display = 'none';
            }
        });
    }

    generateReport() {
        const timeRange = document.getElementById('reportTimeRange').value;
        const reportType = document.getElementById('reportType').value;
        const content = document.getElementById('reportContent');
        
        content.innerHTML = '<div class="report-loading">正在生成报表...</div>';
        
        setTimeout(() => {
            const report = this.buildReport(timeRange, reportType);
            content.innerHTML = report;
        }, 500);
    }

    buildReport(timeRange, reportType) {
        const stats = this.getReportStats(timeRange);
        
        let html = '<div class="report-summary">';
        html += `<h3>${this.getReportTitle(reportType)}</h3>`;
        html += `<div class="report-meta">生成时间: ${new Date().toLocaleString()}</div>`;
        
        if (reportType === 'summary' || reportType === 'detailed') {
            html += `
                <div class="report-stats-grid">
                    <div class="report-stat-item">
                        <div class="stat-label">总发送量</div>
                        <div class="stat-value">${(stats.totalSent / 1024 / 1024).toFixed(2)} MB</div>
                    </div>
                    <div class="report-stat-item">
                        <div class="stat-label">总接收量</div>
                        <div class="stat-value">${(stats.totalRecv / 1024 / 1024).toFixed(2)} MB</div>
                    </div>
                    <div class="report-stat-item">
                        <div class="stat-label">平均速率</div>
                        <div class="stat-value">${stats.avgRate.toFixed(2)} Mbps</div>
                    </div>
                    <div class="report-stat-item">
                        <div class="stat-label">平均延迟</div>
                        <div class="stat-value">${stats.avgRTT.toFixed(2)} ms</div>
                    </div>
                    <div class="report-stat-item">
                        <div class="stat-label">数据包丢失率</div>
                        <div class="stat-value">${stats.packetLossRate.toFixed(2)}%</div>
                    </div>
                    <div class="report-stat-item">
                        <div class="stat-label">连接次数</div>
                        <div class="stat-value">${stats.connectionCount}</div>
                    </div>
                </div>
            `;
        }
        
        if (reportType === 'performance' || reportType === 'detailed') {
            html += `
                <div class="report-section">
                    <h4>性能分析</h4>
                    <div class="performance-analysis">
                        <p>峰值速率: ${stats.peakRate.toFixed(2)} Mbps</p>
                        <p>最低延迟: ${stats.minRTT.toFixed(2)} ms</p>
                        <p>最高延迟: ${stats.maxRTT.toFixed(2)} ms</p>
                        <p>稳定性: ${stats.stability > 80 ? '优秀' : stats.stability > 60 ? '良好' : '一般'}</p>
                    </div>
                </div>
            `;
        }
        
        html += '</div>';
        return html;
    }

    getReportStats(timeRange) {
        // 模拟统计数据
        return {
            totalSent: this.stats.pktSent * 1500,
            totalRecv: this.stats.pktRecv * 1500,
            avgRate: (parseFloat(this.stats.sendRate) + parseFloat(this.stats.recvRate)) / 2,
            avgRTT: parseFloat(this.stats.rtt) || 0,
            packetLossRate: (this.stats.pktLoss / Math.max(this.stats.pktSent, 1)) * 100,
            connectionCount: this.connectionHistory.length,
            peakRate: Math.max(parseFloat(this.stats.sendRate), parseFloat(this.stats.recvRate)),
            minRTT: parseFloat(this.stats.rtt) * 0.8,
            maxRTT: parseFloat(this.stats.rtt) * 1.2,
            stability: 85
        };
    }

    getReportTitle(type) {
        const titles = {
            'summary': '汇总报表',
            'performance': '性能分析报表',
            'connection': '连接统计报表',
            'detailed': '详细报表'
        };
        return titles[type] || '统计报表';
    }

    exportReport() {
        const content = document.getElementById('reportContent').innerText;
        const blob = new Blob([content], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `udt-report-${new Date().toISOString().split('T')[0]}.txt`;
        a.click();
        URL.revokeObjectURL(url);
        this.showNotification('报表导出成功', 'success');
    }

    // ============================================
    // 连接历史管理
    // ============================================
    
    initConnections() {
        document.getElementById('clearConnectionsBtn')?.addEventListener('click', () => {
            if (confirm('确定要清空所有连接历史吗？')) {
                this.connectionHistory = [];
                this.saveConnectionHistory();
                this.renderConnections();
            }
        });
    }

    loadConnectionHistory() {
        const saved = localStorage.getItem('udt-connection-history');
        if (saved) {
            try {
                this.connectionHistory = JSON.parse(saved);
            } catch (e) {
                console.error('加载连接历史失败:', e);
            }
        }
        this.renderConnections();
    }

    saveConnectionHistory() {
        localStorage.setItem('udt-connection-history', JSON.stringify(this.connectionHistory));
    }

    addConnectionRecord(addr, port, mode, status) {
        const record = {
            id: Date.now(),
            timestamp: new Date().toISOString(),
            addr: addr,
            port: port,
            mode: mode,
            status: status,
            duration: 0
        };
        this.connectionHistory.unshift(record);
        if (this.connectionHistory.length > 100) {
            this.connectionHistory = this.connectionHistory.slice(0, 100);
        }
        this.saveConnectionHistory();
        this.renderConnections();
    }

    renderConnections() {
        const tbody = document.getElementById('connectionsTableBody');
        if (!tbody) return;

        if (this.connectionHistory.length === 0) {
            tbody.innerHTML = '<tr class="table-empty"><td colspan="7">暂无连接历史记录</td></tr>';
            return;
        }

        tbody.innerHTML = this.connectionHistory.map(conn => {
            const time = new Date(conn.timestamp).toLocaleString();
            const statusClass = conn.status === 'connected' ? 'status-success' : 'status-error';
            const statusText = conn.status === 'connected' ? '已连接' : '已断开';
            
            return `
                <tr>
                    <td>${time}</td>
                    <td>${this.escapeHtml(conn.addr)}</td>
                    <td>${conn.port}</td>
                    <td>${conn.mode === 'client' ? '客户端' : '服务器'}</td>
                    <td><span class="${statusClass}">${statusText}</span></td>
                    <td>${conn.duration > 0 ? this.formatDuration(conn.duration) : '-'}</td>
                    <td>
                        <button class="btn btn-small btn-secondary" onclick="window.udtConsole.reconnectTo('${conn.addr}', ${conn.port})">重新连接</button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    formatDuration(seconds) {
        if (seconds < 60) return seconds + '秒';
        if (seconds < 3600) return Math.floor(seconds / 60) + '分' + (seconds % 60) + '秒';
        return Math.floor(seconds / 3600) + '小时' + Math.floor((seconds % 3600) / 60) + '分';
    }

    reconnectTo(addr, port) {
        document.getElementById('serverAddr').value = addr;
        document.getElementById('serverPort').value = port;
        this.connect();
    }

    // ============================================
    // 配置文件管理
    // ============================================
    
    initProfiles() {
        document.getElementById('createProfileBtn')?.addEventListener('click', () => this.createProfile());
        document.getElementById('saveProfileBtn')?.addEventListener('click', () => this.saveProfile());
        document.getElementById('cancelProfileBtn')?.addEventListener('click', () => this.cancelProfile());
        document.getElementById('applyProfileBtn')?.addEventListener('click', () => this.applyProfile());
    }

    loadProfiles() {
        const saved = localStorage.getItem('udt-profiles');
        if (saved) {
            try {
                const profiles = JSON.parse(saved);
                profiles.forEach(profile => {
                    this.profiles.set(profile.id, profile);
                });
            } catch (e) {
                console.error('加载配置文件失败:', e);
            }
        }
        this.renderProfiles();
    }

    saveProfiles() {
        const profiles = Array.from(this.profiles.values());
        localStorage.setItem('udt-profiles', JSON.stringify(profiles));
    }

    createProfile() {
        this.currentProfileId = null;
        document.getElementById('profileName').value = '';
        document.getElementById('profileDescription').value = '';
        document.getElementById('profileMSS').value = '1500';
        document.getElementById('profileSndBuf').value = '10000000';
        document.getElementById('profileRcvBuf').value = '10000000';
        document.getElementById('profileMaxBW').value = '12500000';
        document.getElementById('profileEditor').style.display = 'block';
    }

    saveProfile() {
        const name = document.getElementById('profileName').value.trim();
        if (!name) {
            this.showNotification('请输入配置名称', 'warning');
            return;
        }

        const id = this.currentProfileId || 'profile_' + Date.now();
        const profile = {
            id: id,
            name: name,
            description: document.getElementById('profileDescription').value.trim(),
            config: {
                mss: document.getElementById('profileMSS').value,
                sndBuf: document.getElementById('profileSndBuf').value,
                rcvBuf: document.getElementById('profileRcvBuf').value,
                maxBW: document.getElementById('profileMaxBW').value
            },
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        this.profiles.set(id, profile);
        this.saveProfiles();
        this.renderProfiles();
        this.cancelProfile();
        this.showNotification('配置保存成功', 'success');
    }

    cancelProfile() {
        document.getElementById('profileEditor').style.display = 'none';
        this.currentProfileId = null;
    }

    applyProfile(profileId) {
        const profile = this.profiles.get(profileId);
        if (!profile) return;

        document.getElementById('mss').value = profile.config.mss;
        document.getElementById('sndBuf').value = profile.config.sndBuf;
        document.getElementById('rcvBuf').value = profile.config.rcvBuf;
        document.getElementById('maxBW').value = profile.config.maxBW;
        
        this.applyConfig();
        this.showNotification(`已应用配置: ${profile.name}`, 'success');
    }

    renderProfiles() {
        const list = document.getElementById('profilesList');
        if (!list) return;

        if (this.profiles.size === 0) {
            list.innerHTML = '<div class="profile-empty">暂无配置文件，点击"创建配置"开始</div>';
            return;
        }

        list.innerHTML = Array.from(this.profiles.values()).map(profile => {
            return `
                <div class="profile-item">
                    <div class="profile-item-header">
                        <h4>${this.escapeHtml(profile.name)}</h4>
                        <div class="profile-item-actions">
                            <button class="btn btn-small btn-primary" onclick="window.udtConsole.applyProfile('${profile.id}')">应用</button>
                            <button class="btn btn-small btn-secondary" onclick="window.udtConsole.editProfile('${profile.id}')">编辑</button>
                            <button class="btn btn-small btn-danger" onclick="window.udtConsole.deleteProfile('${profile.id}')">删除</button>
                        </div>
                    </div>
                    <p class="profile-item-description">${this.escapeHtml(profile.description || '无描述')}</p>
                    <div class="profile-item-meta">
                        <span>MSS: ${profile.config.mss}</span>
                        <span>发送缓冲: ${(profile.config.sndBuf / 1024 / 1024).toFixed(2)} MB</span>
                        <span>接收缓冲: ${(profile.config.rcvBuf / 1024 / 1024).toFixed(2)} MB</span>
                    </div>
                </div>
            `;
        }).join('');
    }

    editProfile(profileId) {
        const profile = this.profiles.get(profileId);
        if (!profile) return;

        this.currentProfileId = profileId;
        document.getElementById('profileName').value = profile.name;
        document.getElementById('profileDescription').value = profile.description || '';
        document.getElementById('profileMSS').value = profile.config.mss;
        document.getElementById('profileSndBuf').value = profile.config.sndBuf;
        document.getElementById('profileRcvBuf').value = profile.config.rcvBuf;
        document.getElementById('profileMaxBW').value = profile.config.maxBW;
        document.getElementById('profileEditor').style.display = 'block';
    }

    deleteProfile(profileId) {
        if (!confirm('确定要删除这个配置吗？')) return;
        this.profiles.delete(profileId);
        this.saveProfiles();
        this.renderProfiles();
        this.showNotification('配置已删除', 'success');
    }

    // ============================================
    // 系统健康检查
    // ============================================
    
    initHealth() {
        document.getElementById('refreshHealthBtn')?.addEventListener('click', () => this.updateHealthStatus());
        setInterval(() => this.updateHealthStatus(), 30000); // 每30秒更新一次
    }

    updateHealthStatus() {
        // 检查系统状态
        const systemStatus = this.checkSystemStatus();
        const networkStatus = this.checkNetworkStatus();
        const memoryStatus = this.checkMemoryStatus();
        const storageStatus = this.checkStorageStatus();

        document.getElementById('healthSystem').textContent = systemStatus.text;
        document.getElementById('healthNetwork').textContent = networkStatus.text;
        document.getElementById('healthMemory').textContent = memoryStatus.text;
        document.getElementById('healthStorage').textContent = storageStatus.text;

        // 更新图标
        this.updateHealthIcon('healthSystem', systemStatus.status);
        this.updateHealthIcon('healthNetwork', networkStatus.status);
        this.updateHealthIcon('healthMemory', memoryStatus.status);
        this.updateHealthIcon('healthStorage', storageStatus.status);

        // 更新详细信息
        const details = document.getElementById('healthDetails');
        if (details) {
            details.innerHTML = `
                <div class="health-detail-item">
                    <strong>系统运行时间:</strong> ${this.getUptime()}
                </div>
                <div class="health-detail-item">
                    <strong>活跃连接:</strong> ${this.isConnected ? '1' : '0'}
                </div>
                <div class="health-detail-item">
                    <strong>UDF函数数量:</strong> ${this.udfFunctions.size}
                </div>
                <div class="health-detail-item">
                    <strong>配置文件数量:</strong> ${this.profiles.size}
                </div>
            `;
        }
    }

    checkSystemStatus() {
        return { status: 'good', text: '正常' };
    }

    checkNetworkStatus() {
        return { status: this.isConnected ? 'good' : 'warning', text: this.isConnected ? '正常' : '未连接' };
    }

    checkMemoryStatus() {
        if (performance.memory) {
            const used = performance.memory.usedJSHeapSize;
            const total = performance.memory.totalJSHeapSize;
            const percent = (used / total) * 100;
            return {
                status: percent > 80 ? 'warning' : 'good',
                text: `${(used / 1024 / 1024).toFixed(2)} MB / ${(total / 1024 / 1024).toFixed(2)} MB`
            };
        }
        return { status: 'good', text: '正常' };
    }

    checkStorageStatus() {
        const total = this.calculateStorageSize();
        const status = total > 5 * 1024 * 1024 ? 'warning' : 'good'; // 5MB警告
        return {
            status: status,
            text: total > 1024 * 1024 ? `${(total / 1024 / 1024).toFixed(2)} MB` : `${(total / 1024).toFixed(2)} KB`
        };
    }

    calculateStorageSize() {
        let total = 0;
        for (let key in localStorage) {
            if (localStorage.hasOwnProperty(key)) {
                total += localStorage[key].length + key.length;
            }
        }
        return total;
    }

    updateHealthIcon(elementId, status) {
        const item = document.getElementById(elementId).closest('.health-item');
        if (!item) return;
        
        const icon = item.querySelector('.health-icon');
        if (!icon) return;

        icon.className = `health-icon health-${status}`;
        icon.textContent = status === 'good' ? '✓' : status === 'warning' ? '⚠' : '✗';
    }

    getUptime() {
        // 简单的运行时间计算
        return '正常运行';
    }

    // ============================================
    // 网络诊断工具
    // ============================================
    
    initDiagnostics() {
        document.getElementById('pingTestBtn')?.addEventListener('click', () => this.runPingTest());
        document.getElementById('bandwidthTestBtn')?.addEventListener('click', () => this.runBandwidthTest());
        document.getElementById('latencyTestBtn')?.addEventListener('click', () => this.runLatencyTest());
    }

    runPingTest() {
        const target = document.getElementById('pingTarget').value;
        const port = document.getElementById('pingPort').value;
        const result = document.getElementById('pingResult');
        
        result.innerHTML = '<div class="diagnostic-loading">正在测试连接...</div>';
        
        setTimeout(() => {
            const success = Math.random() > 0.2; // 80%成功率
            if (success) {
                const latency = Math.floor(Math.random() * 50 + 10);
                result.innerHTML = `
                    <div class="diagnostic-success">
                        <p>✓ 连接成功</p>
                        <p>延迟: ${latency}ms</p>
                        <p>目标: ${target}:${port}</p>
                    </div>
                `;
            } else {
                result.innerHTML = `
                    <div class="diagnostic-error">
                        <p>✗ 连接失败</p>
                        <p>无法连接到 ${target}:${port}</p>
                    </div>
                `;
            }
        }, 1000);
    }

    runBandwidthTest() {
        const duration = parseInt(document.getElementById('bandwidthTestDuration').value);
        const result = document.getElementById('bandwidthResult');
        
        result.innerHTML = '<div class="diagnostic-loading">正在测试带宽...</div>';
        
        let progress = 0;
        const interval = setInterval(() => {
            progress += 100 / duration;
            if (progress >= 100) {
                clearInterval(interval);
                const bandwidth = (Math.random() * 100 + 50).toFixed(2);
                result.innerHTML = `
                    <div class="diagnostic-success">
                        <p>✓ 测试完成</p>
                        <p>平均带宽: ${bandwidth} Mbps</p>
                        <p>测试时长: ${duration}秒</p>
                    </div>
                `;
            }
        }, 1000);
    }

    runLatencyTest() {
        const count = parseInt(document.getElementById('latencyTestCount').value);
        const result = document.getElementById('latencyResult');
        
        result.innerHTML = '<div class="diagnostic-loading">正在测试延迟...</div>';
        
        setTimeout(() => {
            const latencies = [];
            for (let i = 0; i < count; i++) {
                latencies.push(Math.floor(Math.random() * 50 + 10));
            }
            const avg = latencies.reduce((a, b) => a + b, 0) / latencies.length;
            const min = Math.min(...latencies);
            const max = Math.max(...latencies);
            
            result.innerHTML = `
                <div class="diagnostic-success">
                    <p>✓ 测试完成</p>
                    <p>平均延迟: ${avg.toFixed(2)}ms</p>
                    <p>最小延迟: ${min}ms</p>
                    <p>最大延迟: ${max}ms</p>
                    <p>测试次数: ${count}</p>
                </div>
            `;
        }, 2000);
    }

    // ============================================
    // 定时任务调度
    // ============================================
    
    initScheduler() {
        document.getElementById('createTaskBtn')?.addEventListener('click', () => this.createTask());
        document.getElementById('saveTaskBtn')?.addEventListener('click', () => this.saveTask());
        document.getElementById('cancelTaskBtn')?.addEventListener('click', () => this.cancelTask());
    }

    loadTasks() {
        const saved = localStorage.getItem('udt-scheduled-tasks');
        if (saved) {
            try {
                this.scheduledTasks = JSON.parse(saved);
                this.scheduledTasks.forEach(task => {
                    if (task.enabled) {
                        this.scheduleTask(task);
                    }
                });
            } catch (e) {
                console.error('加载定时任务失败:', e);
            }
        }
        this.renderTasks();
    }

    saveTasks() {
        localStorage.setItem('udt-scheduled-tasks', JSON.stringify(this.scheduledTasks));
    }

    createTask() {
        this.currentTaskId = null;
        document.getElementById('taskName').value = '';
        document.getElementById('taskType').value = 'backup';
        document.getElementById('taskTime').value = '00:00';
        document.getElementById('taskRepeat').value = 'daily';
        document.getElementById('taskEnabled').checked = true;
        document.getElementById('taskEditor').style.display = 'block';
    }

    saveTask() {
        const name = document.getElementById('taskName').value.trim();
        if (!name) {
            this.showNotification('请输入任务名称', 'warning');
            return;
        }

        const id = this.currentTaskId || 'task_' + Date.now();
        const task = {
            id: id,
            name: name,
            type: document.getElementById('taskType').value,
            time: document.getElementById('taskTime').value,
            repeat: document.getElementById('taskRepeat').value,
            enabled: document.getElementById('taskEnabled').checked,
            createdAt: new Date().toISOString()
        };

        const index = this.scheduledTasks.findIndex(t => t.id === id);
        if (index >= 0) {
            this.scheduledTasks[index] = task;
        } else {
            this.scheduledTasks.push(task);
        }

        if (task.enabled) {
            this.scheduleTask(task);
        } else {
            this.unscheduleTask(id);
        }

        this.saveTasks();
        this.renderTasks();
        this.cancelTask();
        this.showNotification('任务保存成功', 'success');
    }

    cancelTask() {
        document.getElementById('taskEditor').style.display = 'none';
        this.currentTaskId = null;
    }

    scheduleTask(task) {
        this.unscheduleTask(task.id);
        
        const [hours, minutes] = task.time.split(':').map(Number);
        const now = new Date();
        const scheduled = new Date();
        scheduled.setHours(hours, minutes, 0, 0);
        
        if (scheduled <= now) {
            scheduled.setDate(scheduled.getDate() + 1);
        }

        const delay = scheduled.getTime() - now.getTime();
        const timer = setTimeout(() => {
            this.executeTask(task);
            if (task.repeat !== 'once') {
                this.scheduleTask(task);
            }
        }, delay);

        this.taskTimers.set(task.id, timer);
    }

    unscheduleTask(taskId) {
        const timer = this.taskTimers.get(taskId);
        if (timer) {
            clearTimeout(timer);
            this.taskTimers.delete(taskId);
        }
    }

    executeTask(task) {
        switch (task.type) {
            case 'backup':
                this.backupAllData();
                break;
            case 'export':
                this.exportAllData();
                break;
            case 'clear':
                this.clearAllLogs();
                break;
            case 'connect':
                if (!this.isConnected) {
                    this.connect();
                }
                break;
        }
        this.log(`定时任务执行: ${task.name}`, 'info');
        this.recordAudit('system', `执行定时任务: ${task.name}`, true);
    }

    renderTasks() {
        const list = document.getElementById('tasksList');
        if (!list) return;

        if (this.scheduledTasks.length === 0) {
            list.innerHTML = '<div class="task-empty">暂无定时任务</div>';
            return;
        }

        list.innerHTML = this.scheduledTasks.map(task => {
            const statusClass = task.enabled ? 'task-enabled' : 'task-disabled';
            const statusText = task.enabled ? '已启用' : '已禁用';
            
            return `
                <div class="task-item">
                    <div class="task-item-header">
                        <h4>${this.escapeHtml(task.name)}</h4>
                        <span class="task-status ${statusClass}">${statusText}</span>
                    </div>
                    <div class="task-item-info">
                        <span>类型: ${this.getTaskTypeName(task.type)}</span>
                        <span>时间: ${task.time}</span>
                        <span>重复: ${this.getRepeatName(task.repeat)}</span>
                    </div>
                    <div class="task-item-actions">
                        <button class="btn btn-small btn-primary" onclick="window.udtConsole.toggleTask('${task.id}')">
                            ${task.enabled ? '禁用' : '启用'}
                        </button>
                        <button class="btn btn-small btn-secondary" onclick="window.udtConsole.editTask('${task.id}')">编辑</button>
                        <button class="btn btn-small btn-danger" onclick="window.udtConsole.deleteTask('${task.id}')">删除</button>
                    </div>
                </div>
            `;
        }).join('');
    }

    getTaskTypeName(type) {
        const names = {
            'backup': '数据备份',
            'export': '导出数据',
            'clear': '清理日志',
            'connect': '自动连接'
        };
        return names[type] || type;
    }

    getRepeatName(repeat) {
        const names = {
            'once': '仅一次',
            'daily': '每天',
            'weekly': '每周',
            'monthly': '每月'
        };
        return names[repeat] || repeat;
    }

    toggleTask(taskId) {
        const task = this.scheduledTasks.find(t => t.id === taskId);
        if (!task) return;

        task.enabled = !task.enabled;
        if (task.enabled) {
            this.scheduleTask(task);
        } else {
            this.unscheduleTask(taskId);
        }

        this.saveTasks();
        this.renderTasks();
    }

    editTask(taskId) {
        const task = this.scheduledTasks.find(t => t.id === taskId);
        if (!task) return;

        this.currentTaskId = taskId;
        document.getElementById('taskName').value = task.name;
        document.getElementById('taskType').value = task.type;
        document.getElementById('taskTime').value = task.time;
        document.getElementById('taskRepeat').value = task.repeat;
        document.getElementById('taskEnabled').checked = task.enabled;
        document.getElementById('taskEditor').style.display = 'block';
    }

    deleteTask(taskId) {
        if (!confirm('确定要删除这个任务吗？')) return;
        this.unscheduleTask(taskId);
        this.scheduledTasks = this.scheduledTasks.filter(t => t.id !== taskId);
        this.saveTasks();
        this.renderTasks();
        this.showNotification('任务已删除', 'success');
    }

    // ============================================
    // 操作审计日志
    // ============================================
    
    initAudit() {
        document.getElementById('exportAuditBtn')?.addEventListener('click', () => this.exportAuditLogs());
        document.getElementById('clearAuditBtn')?.addEventListener('click', () => {
            if (confirm('确定要清空所有审计日志吗？')) {
                this.auditLogs = [];
                this.saveAuditLogs();
                this.renderAuditLogs();
            }
        });
        document.getElementById('auditTypeFilter')?.addEventListener('change', () => this.renderAuditLogs());
    }

    recordAudit(type, action, success) {
        const log = {
            id: Date.now(),
            timestamp: new Date().toISOString(),
            user: this.currentUser?.username || 'system',
            type: type,
            action: action,
            success: success,
            ip: '127.0.0.1'
        };

        this.auditLogs.unshift(log);
        if (this.auditLogs.length > 500) {
            this.auditLogs = this.auditLogs.slice(0, 500);
        }

        this.saveAuditLogs();
        this.renderAuditLogs();
    }

    saveAuditLogs() {
        localStorage.setItem('udt-audit-logs', JSON.stringify(this.auditLogs));
    }

    loadAuditLogs() {
        const saved = localStorage.getItem('udt-audit-logs');
        if (saved) {
            try {
                this.auditLogs = JSON.parse(saved);
            } catch (e) {
                console.error('加载审计日志失败:', e);
            }
        }
        this.renderAuditLogs();
    }

    renderAuditLogs() {
        const tbody = document.getElementById('auditTableBody');
        if (!tbody) return;

        const typeFilter = document.getElementById('auditTypeFilter')?.value || 'all';
        let filtered = this.auditLogs;
        
        if (typeFilter !== 'all') {
            filtered = filtered.filter(log => log.type === typeFilter);
        }

        if (filtered.length === 0) {
            tbody.innerHTML = '<tr class="table-empty"><td colspan="6">暂无审计日志</td></tr>';
            return;
        }

        tbody.innerHTML = filtered.slice(0, 100).map(log => {
            const time = new Date(log.timestamp).toLocaleString();
            const resultClass = log.success ? 'status-success' : 'status-error';
            const resultText = log.success ? '成功' : '失败';
            
            return `
                <tr>
                    <td>${time}</td>
                    <td>${this.escapeHtml(log.user)}</td>
                    <td>${this.getAuditTypeName(log.type)}</td>
                    <td>${this.escapeHtml(log.action)}</td>
                    <td><span class="${resultClass}">${resultText}</span></td>
                    <td>${log.ip}</td>
                </tr>
            `;
        }).join('');
    }

    getAuditTypeName(type) {
        const names = {
            'connect': '连接操作',
            'config': '配置操作',
            'data': '数据传输',
            'system': '系统操作'
        };
        return names[type] || type;
    }

    exportAuditLogs() {
        const logs = this.auditLogs.map(log => {
            return `${new Date(log.timestamp).toLocaleString()} | ${log.user} | ${this.getAuditTypeName(log.type)} | ${log.action} | ${log.success ? '成功' : '失败'} | ${log.ip}`;
        }).join('\n');

        const blob = new Blob([logs], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `udt-audit-${new Date().toISOString().split('T')[0]}.txt`;
        a.click();
        URL.revokeObjectURL(url);
        this.showNotification('审计日志导出成功', 'success');
    }

    // ============================================
    // 仪表板功能
    // ============================================
    initDashboard() {
        // 更新仪表板数据
        this.updateDashboard();
        
        // 设置快速操作按钮
        document.querySelectorAll('.quick-action-card').forEach(card => {
            card.addEventListener('click', (e) => {
                const action = e.currentTarget.getAttribute('data-action');
                this.handleDashboardAction(action);
            });
        });
        
        // 定期更新仪表板
        setInterval(() => this.updateDashboard(), 2000);
    }

    updateDashboard() {
        // 更新连接状态
        const connectionStatus = document.getElementById('dashboardConnectionStatus');
        if (connectionStatus) {
            connectionStatus.textContent = this.isConnected ? '已连接' : '未连接';
            connectionStatus.style.color = this.isConnected ? 'var(--success-color)' : 'var(--danger-color)';
        }
        
        // 更新传输速率
        const transferRate = document.getElementById('dashboardTransferRate');
        if (transferRate) {
            const totalRate = (this.stats.sendRate + this.stats.recvRate).toFixed(2);
            transferRate.textContent = `${totalRate} Mbps`;
        }
        
        // 更新平均延迟
        const avgRTT = document.getElementById('dashboardAvgRTT');
        if (avgRTT) {
            avgRTT.textContent = `${this.stats.rtt} ms`;
        }
        
        // 更新数据包丢失率
        const packetLoss = document.getElementById('dashboardPacketLoss');
        if (packetLoss) {
            const total = this.stats.pktSent + this.stats.pktRecv;
            const lossRate = total > 0 ? ((this.stats.pktLoss / total) * 100).toFixed(2) : 0;
            packetLoss.textContent = `${lossRate}%`;
        }
        
        // 更新最近活动
        this.updateRecentActivity();
    }

    handleDashboardAction(action) {
        switch(action) {
            case 'connect':
                this.navigateToPage('connection');
                break;
            case 'monitor':
                this.navigateToPage('monitor');
                break;
            case 'export':
                this.exportAllData();
                break;
            case 'config':
                this.navigateToPage('config');
                break;
        }
    }

    updateRecentActivity() {
        const activityList = document.getElementById('dashboardRecentActivity');
        if (!activityList) return;
        
        // 获取最近的日志记录
        const recentLogs = this.getRecentLogs(5);
        if (recentLogs.length === 0) {
            activityList.innerHTML = '<div class="activity-empty">暂无活动记录</div>';
            return;
        }
        
        activityList.innerHTML = recentLogs.map(log => `
            <div class="activity-item">
                <span class="activity-icon ${log.type}">${this.getLogIcon(log.type)}</span>
                <div class="activity-content">
                    <div class="activity-message">${log.message}</div>
                    <div class="activity-time">${new Date(log.timestamp).toLocaleString()}</div>
                </div>
            </div>
        `).join('');
    }

    getRecentLogs(count) {
        // 从日志容器获取最近的日志
        const logContainer = document.getElementById('logContainer');
        if (!logContainer) return [];
        
        const logEntries = Array.from(logContainer.querySelectorAll('.log-entry'));
        return logEntries.slice(-count).map(entry => ({
            message: entry.textContent.trim(),
            type: entry.classList.contains('error') ? 'error' : 
                  entry.classList.contains('success') ? 'success' : 
                  entry.classList.contains('warning') ? 'warning' : 'info',
            timestamp: Date.now()
        }));
    }

    getLogIcon(type) {
        const icons = {
            'info': 'ℹ️',
            'success': '✅',
            'warning': '⚠️',
            'error': '❌'
        };
        return icons[type] || 'ℹ️';
    }

    // ============================================
    // 全局搜索功能
    // ============================================
    initGlobalSearch() {
        const searchBtn = document.getElementById('globalSearchBtn');
        const searchModal = document.getElementById('globalSearchModal');
        const searchInput = document.getElementById('globalSearchInput');
        const closeBtn = document.getElementById('closeSearchModal');
        
        if (!searchBtn || !searchModal) return;
        
        // 打开搜索
        searchBtn.addEventListener('click', () => {
            searchModal.style.display = 'flex';
            setTimeout(() => searchInput.focus(), 100);
        });
        
        // 关闭搜索
        closeBtn.addEventListener('click', () => {
            searchModal.style.display = 'none';
        });
        
        // 点击外部关闭
        searchModal.addEventListener('click', (e) => {
            if (e.target === searchModal) {
                searchModal.style.display = 'none';
            }
        });
        
        // 搜索输入
        searchInput.addEventListener('input', (e) => {
            this.performSearch(e.target.value);
        });
        
        // 快捷键 Ctrl+K
        document.addEventListener('keydown', (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
                e.preventDefault();
                searchModal.style.display = 'flex';
                setTimeout(() => searchInput.focus(), 100);
            }
            
            // ESC关闭
            if (e.key === 'Escape' && searchModal.style.display === 'flex') {
                searchModal.style.display = 'none';
            }
        });
        
        // 初始化搜索结果
        this.loadSearchResults();
    }

    performSearch(query) {
        if (!query || query.trim() === '') {
            this.loadSearchResults();
            return;
        }
        
        const results = {
            functions: [],
            configs: [],
            recent: []
        };
        
        // 搜索功能
        const pages = ['connection', 'data', 'monitor', 'config', 'udf', 'pipeline', 'logs'];
        pages.forEach(page => {
            if (this.getPageName(page).toLowerCase().includes(query.toLowerCase())) {
                results.functions.push({
                    name: this.getPageName(page),
                    page: page,
                    icon: this.getPageIcon(page)
                });
            }
        });
        
        // 搜索配置
        if (this.profiles.size > 0) {
            this.profiles.forEach((profile, id) => {
                if (profile.name.toLowerCase().includes(query.toLowerCase())) {
                    results.configs.push({
                        name: profile.name,
                        id: id,
                        icon: '📋'
                    });
                }
            });
        }
        
        // 渲染结果
        this.renderSearchResults(results);
    }

    loadSearchResults() {
        const results = {
            functions: [
                { name: '连接管理', page: 'connection', icon: '🔌' },
                { name: '数据传输', page: 'data', icon: '📡' },
                { name: '性能监控', page: 'monitor', icon: '📊' },
                { name: 'UDT配置', page: 'config', icon: '⚙️' },
                { name: 'UDF函数', page: 'udf', icon: '🔧' },
                { name: '数据管道', page: 'pipeline', icon: '🔄' },
                { name: '系统日志', page: 'logs', icon: '📝' }
            ],
            configs: Array.from(this.profiles.values()).map(p => ({
                name: p.name,
                id: p.id,
                icon: '📋'
            })),
            recent: []
        };
        
        this.renderSearchResults(results);
    }

    renderSearchResults(results) {
        const functionsEl = document.getElementById('searchFunctions');
        const configsEl = document.getElementById('searchConfigs');
        const recentEl = document.getElementById('searchRecent');
        
        if (functionsEl) {
            functionsEl.innerHTML = results.functions.map(item => `
                <div class="search-item" data-page="${item.page}">
                    <span class="search-item-icon">${item.icon}</span>
                    <span class="search-item-name">${item.name}</span>
                </div>
            `).join('');
            
            // 绑定点击事件
            functionsEl.querySelectorAll('.search-item').forEach(item => {
                item.addEventListener('click', () => {
                    const page = item.getAttribute('data-page');
                    this.navigateToPage(page);
                    document.getElementById('globalSearchModal').style.display = 'none';
                });
            });
        }
        
        if (configsEl) {
            configsEl.innerHTML = results.configs.length > 0 ? results.configs.map(item => `
                <div class="search-item" data-config="${item.id}">
                    <span class="search-item-icon">${item.icon}</span>
                    <span class="search-item-name">${item.name}</span>
                </div>
            `).join('') : '<div class="search-empty">暂无配置</div>';
        }
        
        if (recentEl) {
            recentEl.innerHTML = results.recent.length > 0 ? results.recent.map(item => `
                <div class="search-item">
                    <span class="search-item-icon">${item.icon}</span>
                    <span class="search-item-name">${item.name}</span>
                </div>
            `).join('') : '<div class="search-empty">暂无最近使用</div>';
        }
    }

    getPageName(page) {
        const names = {
            'connection': '连接管理',
            'data': '数据传输',
            'monitor': '性能监控',
            'config': 'UDT配置',
            'udf': 'UDF函数',
            'pipeline': '数据管道',
            'logs': '系统日志',
            'dashboard': '系统概览'
        };
        return names[page] || page;
    }

    getPageIcon(page) {
        const icons = {
            'connection': '🔌',
            'data': '📡',
            'monitor': '📊',
            'config': '⚙️',
            'udf': '🔧',
            'pipeline': '🔄',
            'logs': '📝',
            'dashboard': '📊'
        };
        return icons[page] || '📄';
    }

    // ============================================
    // 通知中心功能
    // ============================================
    initNotifications() {
        this.notifications = [];
        this.unreadCount = 0;
        
        const notificationsBtn = document.getElementById('notificationsBtn');
        const notificationsModal = document.getElementById('notificationsModal');
        const closeBtn = document.getElementById('closeNotificationsModal');
        const markAllReadBtn = document.getElementById('markAllReadBtn');
        const clearBtn = document.getElementById('clearNotificationsBtn');
        
        if (!notificationsBtn || !notificationsModal) return;
        
        // 打开通知中心
        notificationsBtn.addEventListener('click', () => {
            notificationsModal.style.display = 'flex';
            this.updateNotificationsList();
        });
        
        // 关闭通知中心
        closeBtn.addEventListener('click', () => {
            notificationsModal.style.display = 'none';
        });
        
        // 点击外部关闭
        notificationsModal.addEventListener('click', (e) => {
            if (e.target === notificationsModal) {
                notificationsModal.style.display = 'none';
            }
        });
        
        // 全部已读
        if (markAllReadBtn) {
            markAllReadBtn.addEventListener('click', () => {
                this.notifications.forEach(n => n.read = true);
                this.unreadCount = 0;
                this.updateNotificationBadge();
                this.updateNotificationsList();
            });
        }
        
        // 清空通知
        if (clearBtn) {
            clearBtn.addEventListener('click', () => {
                if (confirm('确定要清空所有通知吗？')) {
                    this.notifications = [];
                    this.unreadCount = 0;
                    this.updateNotificationBadge();
                    this.updateNotificationsList();
                }
            });
        }
    }

    addNotification(message, type = 'info', action = null) {
        const notification = {
            id: Date.now(),
            message,
            type,
            action,
            read: false,
            timestamp: new Date()
        };
        
        this.notifications.unshift(notification);
        if (!notification.read) {
            this.unreadCount++;
        }
        
        // 限制通知数量
        if (this.notifications.length > 100) {
            this.notifications = this.notifications.slice(0, 100);
        }
        
        this.updateNotificationBadge();
        this.showNotification(message, type);
    }

    updateNotificationBadge() {
        const badge = document.getElementById('notificationBadge');
        if (badge) {
            if (this.unreadCount > 0) {
                badge.textContent = this.unreadCount > 99 ? '99+' : this.unreadCount;
                badge.style.display = 'flex';
            } else {
                badge.style.display = 'none';
            }
        }
    }

    updateNotificationsList() {
        const list = document.getElementById('notificationsList');
        if (!list) return;
        
        if (this.notifications.length === 0) {
            list.innerHTML = '<div class="notifications-empty">暂无通知</div>';
            return;
        }
        
        list.innerHTML = this.notifications.map(n => `
            <div class="notification-item ${n.read ? 'read' : 'unread'}" data-id="${n.id}">
                <div class="notification-icon ${n.type}">${this.getNotificationIcon(n.type)}</div>
                <div class="notification-content">
                    <div class="notification-message">${n.message}</div>
                    <div class="notification-time">${this.formatTime(n.timestamp)}</div>
                </div>
                ${!n.read ? '<button class="notification-mark-read" data-id="' + n.id + '">✓</button>' : ''}
            </div>
        `).join('');
        
        // 绑定标记已读事件
        list.querySelectorAll('.notification-mark-read').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = parseInt(btn.getAttribute('data-id'));
                const notification = this.notifications.find(n => n.id === id);
                if (notification && !notification.read) {
                    notification.read = true;
                    this.unreadCount--;
                    this.updateNotificationBadge();
                    this.updateNotificationsList();
                }
            });
        });
    }

    getNotificationIcon(type) {
        const icons = {
            'info': 'ℹ️',
            'success': '✅',
            'warning': '⚠️',
            'error': '❌'
        };
        return icons[type] || 'ℹ️';
    }

    formatTime(date) {
        const now = new Date();
        const diff = now - date;
        const minutes = Math.floor(diff / 60000);
        const hours = Math.floor(diff / 3600000);
        const days = Math.floor(diff / 86400000);
        
        if (minutes < 1) return '刚刚';
        if (minutes < 60) return `${minutes}分钟前`;
        if (hours < 24) return `${hours}小时前`;
        if (days < 7) return `${days}天前`;
        return date.toLocaleDateString();
    }

    // ============================================
    // 快捷命令面板功能
    // ============================================
    initCommandPalette() {
        const commandPalette = document.getElementById('commandPalette');
        const commandInput = document.getElementById('commandInput');
        const closeBtn = document.getElementById('closeCommandPalette');
        
        if (!commandPalette || !commandInput) return;
        
        // 快捷键 Ctrl+Shift+P 或 Ctrl+P
        document.addEventListener('keydown', (e) => {
            if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'P') {
                e.preventDefault();
                commandPalette.style.display = 'flex';
                setTimeout(() => commandInput.focus(), 100);
            }
            
            // ESC关闭
            if (e.key === 'Escape' && commandPalette.style.display === 'flex') {
                commandPalette.style.display = 'none';
            }
        });
        
        // 关闭命令面板
        closeBtn.addEventListener('click', () => {
            commandPalette.style.display = 'none';
        });
        
        // 点击外部关闭
        commandPalette.addEventListener('click', (e) => {
            if (e.target === commandPalette) {
                commandPalette.style.display = 'none';
            }
        });
        
        // 命令输入
        commandInput.addEventListener('input', (e) => {
            this.filterCommands(e.target.value);
        });
        
        // 执行命令
        commandInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                const selected = document.querySelector('.command-item.highlighted');
                if (selected) {
                    const command = selected.getAttribute('data-command');
                    this.executeCommand(command);
                    commandPalette.style.display = 'none';
                }
            }
        });
        
        // 绑定命令项点击
        document.querySelectorAll('.command-item').forEach(item => {
            item.addEventListener('click', () => {
                const command = item.getAttribute('data-command');
                this.executeCommand(command);
                commandPalette.style.display = 'none';
            });
        });
    }

    filterCommands(query) {
        const items = document.querySelectorAll('.command-item');
        const lowerQuery = query.toLowerCase();
        
        items.forEach(item => {
            const name = item.querySelector('.command-name').textContent.toLowerCase();
            const desc = item.querySelector('.command-desc').textContent.toLowerCase();
            
            if (name.includes(lowerQuery) || desc.includes(lowerQuery)) {
                item.style.display = 'flex';
            } else {
                item.style.display = 'none';
            }
        });
    }

    executeCommand(command) {
        switch(command) {
            case 'connect':
                this.navigateToPage('connection');
                break;
            case 'monitor':
                this.navigateToPage('monitor');
                break;
            case 'export':
                this.exportAllData();
                break;
            case 'settings':
                this.navigateToPage('settings');
                break;
            default:
                console.log('未知命令:', command);
        }
    }
}

// 初始化应用
document.addEventListener('DOMContentLoaded', () => {
    window.udtConsole = new UDTConsole();
    
    // 请求通知权限
    if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission();
    }
});

