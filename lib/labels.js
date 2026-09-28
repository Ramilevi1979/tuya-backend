'use strict';

const MODE_LABELS = { 0: 'קירור', 1: 'חימום', 2: 'אוטו', 3: 'מאוורר', 4: 'ייבוש' };
const WIND_LABELS = { 0: 'אוטו', 1: 'נמוך', 2: 'בינוני', 3: 'גבוה' };

const acCommandDetail = (code, value) => {
  if (code === 'power') return value ? 'הדלקה' : 'כיבוי';
  if (code === 'mode') return `מצב ${MODE_LABELS[value] ?? value}`;
  if (code === 'temp') return `טמפרטורה ${value}°`;
  if (code === 'wind') return `מאוורר ${WIND_LABELS[value] ?? value}`;
  return `${code}: ${value}`;
};

/** The single combined "turn the AC on" command (scene command or automation run). */
function acOnDetail({ temp, mode, wind } = {}) {
  const parts = ['הדלקה'];
  if (mode !== undefined && mode !== null) parts.push(MODE_LABELS[mode] ?? '');
  if (temp !== undefined && temp !== null) parts.push(`${temp}°`);
  if (wind !== undefined && wind !== null && WIND_LABELS[wind] !== 'אוטו') parts.push(`מאוורר ${WIND_LABELS[wind]}`);
  return parts.filter(Boolean).join(' ');
}

const switchDetail = (value) => (value ? 'הדלקה' : 'כיבוי');
const tvDetail = () => 'לחיצת הפעלה (הדלקה או כיבוי)';

module.exports = { MODE_LABELS, WIND_LABELS, acCommandDetail, acOnDetail, switchDetail, tvDetail };
