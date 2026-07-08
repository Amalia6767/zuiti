// 默认人设（白皮书：职场萌新、资深专家、摸鱼老油条、阴阳怪气）
module.exports.DEFAULT_PERSONAS = [
  { value: 'novice', label: '职场萌新', emoji: '🌱', desc: '谦逊、好学、请教、感谢指点' },
  { value: 'expert', label: '资深专家', emoji: '⚡', desc: '干练、自信、结果导向、复盘、ROI' },
  { value: 'sly', label: '摸鱼老油条', emoji: '🛡️', desc: '圆滑、太极、收到、明白、再看看' },
  { value: 'aggressive', label: '阴阳怪气', emoji: '⚔️', desc: '防御、暗讽、回怼不合理需求' },
];

// 临时回话姿态（语境确认页底部弹窗）
module.exports.TEMP_MODES = [
  { value: 'confront', label: '硬刚回去', emoji: '😠' },
  { value: 'defense', label: '疯狂甩锅', emoji: '🛡️' },
  { value: 'flatter', label: '舔狗模式', emoji: '🎩' },
  { value: 'neutral', label: '公事公办', emoji: '👔' },
];

module.exports.PERSONA_TO_BACKEND = {
  novice: { persona: '职场萌新，谦逊好学，多用请教、感谢指点', style: 'humble' },
  expert: { persona: '资深专家，干练自信，结果导向，多用复盘、ROI、底层逻辑', style: 'formal' },
  sly: { persona: '摸鱼老油条，圆滑太极，多用收到、明白、再看看', style: 'concise' },
  aggressive: { persona: '阴阳怪气，防御性强、暗讽、适合回怼不合理需求', style: 'concise' },
  confront: { persona: '硬刚怼人模式', style: 'concise' },
  defense: { persona: '疯狂甩锅防御模式', style: 'concise' },
  flatter: { persona: '舔狗模式极度卑微', style: 'humble' },
  neutral: { persona: '公事公办莫得感情', style: 'formal' },
};
