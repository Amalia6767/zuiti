const { API_BASE } = require('./config.js');

App({
  globalData: {
    apiBase: API_BASE,
  },
  onLaunch() {
    console.log('嘴替 ZuiTi 小程序启动');
  },
});
