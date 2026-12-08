'use strict';

/* 图拉斯木鱼桌宠 V2 皮肤表
 * 壳图由真实渲染底图分区重着色生成；support 决定叠加的支架形态：
 *   ring  纯圆环（O 系列）
 *   qring 圆环 + 底部定点小柄（Q 系列）
 *   dframe 圆角矩形支架框（D 系列，壳图已去环）
 * ice/crystal 为 PC 冰透壳的光泽与细闪叠加。
 */
const SKINS = [
  { id: 'default', group: 'O 系列', name: '冰川银白', support: 'ring',
    shell: '#F2F1EE', edge: '#D8D9DE', ring: '#B7B8BE', brand: 'rgba(126,124,130,.62)' },
  { id: 'o1s', group: 'O 系列', name: '曜石黑', support: 'ring', ice: true, crystal: true,
    shell: '#2A2A2E', edge: '#151517', ring: '#4A4A52', brand: 'rgba(235,233,238,.55)' },
  { id: 'o1l', group: 'O 系列', name: '勃艮第酒红', support: 'ring', ice: true,
    shell: '#5A333C', edge: '#401F26', ring: '#7A4A55', brand: 'rgba(240,222,228,.6)' },
  { id: 'o3light', group: 'O 系列', name: '樱花粉', support: 'ring', ice: true,
    shell: '#F6D7DC', edge: '#EFB6C9', ring: '#E893B8', brand: 'rgba(150,90,110,.55)' },
  { id: 'o3neo', group: 'O 系列', name: '雾霾蓝', support: 'ring', ice: true,
    shell: '#C7DCEF', edge: '#A9CBE2', ring: '#9FC4DE', brand: 'rgba(80,110,140,.55)' },
  { id: 'o3hue', group: 'O 系列', name: '撞色紫', support: 'ring',
    shell: '#8A7BC8', edge: '#3FB6A8', ring: '#33B1A2', brand: 'rgba(245,240,255,.6)' },
  { id: 'o3air', group: 'O 系列', name: '活力橙', support: 'ring',
    shell: '#F2823C', edge: '#E4702B', ring: '#E87A34', brand: 'rgba(255,244,235,.65)' },
  { id: 'bios-m', group: 'O 系列', name: '紫粉蜜柑', support: 'ring',
    shell: '#E9B6D5', edge: '#B48AC9', ring: '#E8C33E', brand: 'rgba(120,70,110,.55)' },
  { id: 'bios-s', group: 'O 系列', name: '冰蓝紫晶', support: 'ring',
    shell: '#C3D5F1', edge: '#7FA8E0', ring: '#9A86C9', brand: 'rgba(70,90,140,.55)' },
  { id: 'bios-g', group: 'O 系列', name: '薄荷奶绿', support: 'ring',
    shell: '#F3D5D9', edge: '#7FC9A8', ring: '#57C39A', brand: 'rgba(90,120,105,.55)' },
  { id: 'bios-l', group: 'O 系列', name: '柠香橙柚', support: 'ring',
    shell: '#E7E9B7', edge: '#E8C23E', ring: '#E88A4A', brand: 'rgba(130,110,50,.55)' },

  { id: 'q1', group: 'Q 系列', name: '清透白', support: 'qring', ice: true,
    shell: '#F4F3F1', edge: '#D5D5DB', ring: '#C6C6CE', brand: 'rgba(126,124,130,.62)' },
  { id: 'q3mono', group: 'Q 系列', name: '雾蓝硅胶', support: 'qring',
    shell: '#BED1E1', edge: '#ADC5D8', ring: '#8C9BA8', brand: 'rgba(70,90,110,.55)' },
  { id: 'q3soft', group: 'Q 系列', name: '玫瑰素皮', support: 'qring',
    shell: '#D7D4CD', edge: '#C8C3B9', ring: '#BF7E5E', brand: 'rgba(110,90,75,.6)' },
  { id: 'q3air', group: 'Q 系列', name: '香芋紫', support: 'qring',
    shell: '#D8C5E7', edge: '#F0B7C8', ring: '#B48FD6', brand: 'rgba(100,75,130,.55)' },

  { id: 'd1', group: 'D 系列', name: '奶白实色', support: 'dframe',
    shell: '#EDE8DF', edge: '#E1DBCF', frame: '#E7E1D6', brand: 'rgba(120,110,95,.6)' },
  { id: 'd1frost', group: 'D 系列', name: '纱雾', support: 'dframe', ice: true,
    shell: '#F5F5F7', edge: '#DBDBE0', frame: '#E4E4E8', brand: 'rgba(120,120,130,.6)' },
  { id: 'd1kev', group: 'D 系列', name: '凯夫拉红', support: 'dframe',
    shell: '#B83A32', edge: '#A6312A', frame: '#C98A7A', brand: 'rgba(255,235,230,.65)' },
  { id: 'd1s', group: 'D 系列', name: '香槟金', support: 'dframe',
    shell: '#D9C6A7', edge: '#CCB793', frame: '#CDB894', brand: 'rgba(110,90,55,.6)' }
];

const SKIN_MAP = Object.fromEntries(SKINS.map((s) => [s.id, s]));
const DEFAULT_SKIN = 'default';

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { SKINS, SKIN_MAP, DEFAULT_SKIN };
}
if (typeof window !== 'undefined') {
  window.PET_SKINS = SKINS;
  window.PET_SKIN_MAP = SKIN_MAP;
  window.PET_DEFAULT_SKIN = DEFAULT_SKIN;
}
