// 主应用入口 - 模块化加载器
class UDTConsoleMain {
    constructor() {
        this.modules = new Map();
        this.isInitialized = false;
    }

    // 注册模块
    registerModule(name, module) {
        this.modules.set(name, module);
    }

    // 获取模块
    getModule(name) {
        return this.modules.get(name);
    }

    // 初始化所有模块
    async init() {
        if (this.isInitialized) return;
        
        // 按顺序初始化核心模块
        const initOrder = [
            'auth',
            'connection',
            'config',
            'data',
            'monitor',
            'udf',
            'pipeline',
            'logs',
            'settings',
            'ai'
        ];

        for (const moduleName of initOrder) {
            const module = this.modules.get(moduleName);
            if (module && typeof module.init === 'function') {
                try {
                    await module.init();
                    console.log(`模块 ${moduleName} 初始化完成`);
                } catch (error) {
                    console.error(`模块 ${moduleName} 初始化失败:`, error);
                }
            }
        }

        this.isInitialized = true;
    }
}

// 全局实例
window.UDTConsoleMain = UDTConsoleMain;

