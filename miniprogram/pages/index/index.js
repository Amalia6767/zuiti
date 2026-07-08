const app = getApp();

Page({
  data: {
    message: '',
    ocrLoading: false,
  },

  onLoad() {
    if (!wx.getStorageSync('hasOnboarded')) {
      wx.redirectTo({ url: '/pages/onboarding/onboarding' });
      return;
    }
  },

  onMessageInput(e) {
    this.setData({ message: e.detail.value });
  },

  onUploadImage() {
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const path = res.tempFilePaths[0];
        this.setData({ ocrLoading: true });
        wx.uploadFile({
          url: `${app.globalData.apiBase}/ocr`,
          filePath: path,
          name: 'image',
          success: (uploadRes) => {
            try {
              const data = JSON.parse(uploadRes.data);
              if (data.text) {
                this.setData({ message: data.text });
                wx.showToast({ title: '识别成功' });
              } else {
                wx.showToast({ title: data.error || '识别失败', icon: 'none' });
              }
            } catch (_) {
              wx.showToast({ title: '识别失败', icon: 'none' });
            }
          },
          fail: () => wx.showToast({ title: '上传失败', icon: 'none' }),
          complete: () => this.setData({ ocrLoading: false }),
        });
      },
    });
  },

  onPasteConfirm() {
    const msg = (this.data.message || '').trim();
    if (!msg) {
      wx.showToast({ title: '请先粘贴或上传截图', icon: 'none' });
      return;
    }
    wx.setStorageSync('contextMessage', msg);
    wx.navigateTo({ url: '/pages/context/context' });
  },
});
