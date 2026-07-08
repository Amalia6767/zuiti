const { DEFAULT_PERSONAS } = require('../../utils/personas.js');

Page({
  data: {
    personas: DEFAULT_PERSONAS,
    selected: null,
  },

  onLoad() {
    const saved = wx.getStorageSync('defaultPersona');
    if (saved) {
      this.setData({ selected: saved });
    }
  },

  onPersonaTap(e) {
    const value = e.currentTarget.dataset.value;
    this.setData({ selected: value });
  },

  onConfirm() {
    const { selected } = this.data;
    if (!selected) {
      wx.showToast({ title: '请选择一个人设', icon: 'none' });
      return;
    }
    wx.setStorageSync('defaultPersona', selected);
    wx.setStorageSync('hasOnboarded', true);
    wx.redirectTo({ url: '/pages/index/index' });
  },
});
