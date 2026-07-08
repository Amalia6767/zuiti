const app = getApp();
const { getBodyAndThink } = require('../../utils/think.js');
const { mdToHtml } = require('../../utils/md.js');

Page({
  data: {
    suggestions: '',
    bodyText: '',
    bodyHtml: '',
    thinkBlocks: [],
    thinkExpanded: false,
    personaDisplay: '',
    copiedIndex: null,
    loading: false,
    error: '',
  },

  onLoad() {
    const defaultP = wx.getStorageSync('defaultPersona') || 'novice';
    const labels = { novice: '🌱 职场萌新', expert: '⚡ 资深专家', sly: '🛡️ 摸鱼老油条', aggressive: '⚔️ 阴阳怪气' };
    const payload = wx.getStorageSync('pendingGeneratePayload');
    if (payload && payload.message) {
      wx.removeStorageSync('pendingGeneratePayload');
      this.setData({ personaDisplay: labels[defaultP] || '🌱 职场萌新', loading: true, error: '' });
      this.runGeneration(payload);
      return;
    }
    const suggestions = wx.getStorageSync('resultSuggestions') || '';
    const { bodyText, thinkBlocks } = getBodyAndThink(suggestions);
    const body = bodyText || suggestions;
    const blocksWithHtml = (thinkBlocks || []).map(function (b) { return { content: b.content, contentHtml: mdToHtml(b.content) }; });
    this.setData({
      suggestions,
      bodyText: body,
      bodyHtml: mdToHtml(body),
      thinkBlocks: blocksWithHtml,
      personaDisplay: labels[defaultP] || '🌱 职场萌新',
    });
  },

  runGeneration(payload) {
    const apiBase = app.globalData.apiBase;
    const { message, extraContext, persona, style } = payload;
    console.log('[DEBUG] runGeneration 开始', { apiBase, message: message.substring(0, 50), persona, style });
    wx.request({
      url: apiBase + '/analyze/sync',
      method: 'POST',
      header: { 'Content-Type': 'application/json' },
      data: { message, persona },
      timeout: 120000,
      success: (res) => {
        console.log('[DEBUG] analyze/sync success', res.statusCode);
        if (res.statusCode !== 200 || !res.data?.analysis) {
          console.log('[DEBUG] analyze failed', res.data);
          this.setData({ error: (res.data?.error) || '解读失败', loading: false });
          return;
        }
        const analysis = extraContext ? res.data.analysis + '\n\n【用户补充】' + extraContext : res.data.analysis;
        console.log('[DEBUG] 开始调用 suggest/sync');
        wx.request({
          url: apiBase + '/suggest/sync',
          method: 'POST',
          header: { 'Content-Type': 'application/json' },
          data: { message, analysis, persona, style },
          timeout: 120000,
          success: (sres) => {
            console.log('[DEBUG] suggest/sync success', sres.statusCode);
            if (sres.statusCode === 200 && sres.data?.suggestions) {
              wx.setStorageSync('resultSuggestions', sres.data.suggestions);
              const { bodyText, thinkBlocks } = getBodyAndThink(sres.data.suggestions);
              const body = bodyText || sres.data.suggestions;
              const blocksWithHtml = (thinkBlocks || []).map(function (b) { return { content: b.content, contentHtml: mdToHtml(b.content) }; });
              this.setData({
                suggestions: sres.data.suggestions,
                bodyText: body,
                bodyHtml: mdToHtml(body),
                thinkBlocks: blocksWithHtml,
                loading: false,
                error: '',
              });
            } else {
              console.log('[DEBUG] suggest failed', sres.data);
              this.setData({ error: (sres.data?.error) || '生成建议失败', loading: false });
            }
          },
          fail: (err) => {
            console.error('[DEBUG] suggest/sync fail', err);
            this.setData({
              error: (err.errMsg && err.errMsg.indexOf('timeout') !== -1) ? '请求超时，请重试' : (err.errMsg || '网络异常'),
              loading: false,
            });
          },
        });
      },
      fail: (err) => {
        console.error('[DEBUG] analyze/sync fail', err);
        this.setData({
          error: (err.errMsg && err.errMsg.indexOf('timeout') !== -1) ? '请求超时，请重试' : (err.errMsg || '网络异常'),
          loading: false,
        });
      },
    });
  },

  onThinkTap() {
    this.setData({ thinkExpanded: !this.data.thinkExpanded });
  },

  onPersonaTap() {
    wx.navigateBack();
  },

  copyAll() {
    const t = this.data.suggestions;
    if (!t) return;
    wx.setClipboardData({
      data: t,
      success: () => {
        this.setData({ copiedIndex: 'all' });
        setTimeout(() => this.setData({ copiedIndex: null }), 1500);
        wx.showToast({ title: '已复制' });
      },
    });
  },
});
