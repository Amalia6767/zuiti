const app = getApp();
const { DEFAULT_PERSONAS, TEMP_MODES, PERSONA_TO_BACKEND } = require('../../utils/personas.js');

function getPersonaLabel(defaultP, tempMode, customText) {
  if (customText && customText.trim()) return customText.trim();
  if (tempMode && tempMode !== 'default') {
    const m = TEMP_MODES.find((x) => x.value === tempMode);
    return m ? `${m.emoji} ${m.label}` : '';
  }
  const p = DEFAULT_PERSONAS.find((x) => x.value === defaultP);
  return p ? `${p.emoji} ${p.label}` : '';
}

Page({
  data: {
    message: '',
    extraContext: '',
    defaultPersona: 'novice',
    defaultPersonaLabel: '🌱 职场萌新',
    tempMode: 'default',
    customPersona: '',
    personaDisplay: '',
    sheetVisible: false,
    loading: false,
    error: '',
    defaultPersonas: DEFAULT_PERSONAS,
    tempModes: TEMP_MODES,
  },

  updatePersonaDisplay() {
    const { defaultPersona, tempMode, customPersona } = this.data;
    let display = '';
    if (customPersona && customPersona.trim()) {
      display = customPersona.trim();
    } else if (tempMode && tempMode !== 'default') {
      const m = TEMP_MODES.find((x) => x.value === tempMode);
      display = m ? `${m.emoji} ${m.label}` : '';
    } else {
      const p = DEFAULT_PERSONAS.find((x) => x.value === defaultPersona);
      display = p ? `${p.emoji} ${p.label}` : '';
    }
    this.setData({ personaDisplay: display });
  },

  onLoad() {
    const msg = wx.getStorageSync('contextMessage') || '';
    const defaultP = wx.getStorageSync('defaultPersona') || 'novice';
    const p = DEFAULT_PERSONAS.find((x) => x.value === defaultP);
    this.setData({
      message: msg,
      defaultPersona: defaultP,
      defaultPersonaLabel: p ? `${p.emoji} ${p.label}` : '🌱 职场萌新',
    });
    this.updatePersonaDisplay();
  },

  onMessageInput(e) {
    this.setData({ message: e.detail.value });
  },

  onExtraInput(e) {
    this.setData({ extraContext: e.detail.value });
  },

  onPersonaBarTap() {
    this.setData({ sheetVisible: true });
  },

  onSheetClose() {
    this.setData({ sheetVisible: false });
  },

  preventTouchMove() {},

  onTempModeTap(e) {
    const value = e.currentTarget.dataset.value;
    this.setData({ tempMode: value, customPersona: '', sheetVisible: false });
    this.updatePersonaDisplay();
  },

  onDefaultPersonaTap(e) {
    const value = e.currentTarget.dataset.value;
    const p = DEFAULT_PERSONAS.find(function (x) { return x.value === value; });
    if (!p) return;
    wx.setStorageSync('defaultPersona', value);
    this.setData({
      defaultPersona: value,
      defaultPersonaLabel: p.emoji + ' ' + p.label,
      tempMode: 'default',
      customPersona: '',
      sheetVisible: false,
    });
    this.updatePersonaDisplay();
  },

  onCustomPersonaInput(e) {
    this.setData({ customPersona: e.detail.value });
    this.updatePersonaDisplay();
  },

  getBackendPersona() {
    const { defaultPersona, tempMode, customPersona } = this.data;
    if (customPersona && customPersona.trim()) {
      return { persona: customPersona.trim(), style: 'formal' };
    }
    const key = tempMode && tempMode !== 'default' ? tempMode : defaultPersona;
    return PERSONA_TO_BACKEND[key] || PERSONA_TO_BACKEND.novice;
  },

  getPersonaLabel() {
    const { defaultPersona, tempMode, customPersona } = this.data;
    return getPersonaLabel(defaultPersona, tempMode, customPersona);
  },

  onGenerate() {
    const msg = (this.data.message || '').trim();
    if (!msg) {
      wx.showToast({ title: '请先输入对方发来的消息', icon: 'none' });
      return;
    }
    const { persona, style } = this.getBackendPersona();
    const extraContext = (this.data.extraContext || '').trim();

    wx.setStorageSync('contextMessage', msg);
    wx.setStorageSync('pendingGeneratePayload', {
      message: msg,
      extraContext: extraContext,
      persona: persona,
      style: style,
    });
    wx.navigateTo({ url: '/pages/result/result' });
  },
});
