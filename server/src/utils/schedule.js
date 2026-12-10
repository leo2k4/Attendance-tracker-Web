const shifts = { sang: [405, 5], chieu: [780, 5], toi: [1095, 4] };
const format = (minutes) => [Math.floor(minutes / 60), minutes % 60]
  .map((value) => String(value).padStart(2, '0')).join(':');

export function getPeriodTime(buoi, tietBatDau, soTiet) {
  const key = String(buoi).trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  const shift = Object.hasOwn(shifts, key) ? shifts[key] : null;
  const last = tietBatDau + soTiet - 1;
  if (!shift || !Number.isInteger(tietBatDau) || !Number.isInteger(soTiet)
      || tietBatDau < 1 || soTiet < 1 || last > shift[1]) throw new RangeError('Tiết học không hợp lệ');
  const offset = (period) => (period - 1) * 50 + Math.min(period - 1, 2) * 5 + (period > 3 ? 10 : 0);
  return { start: format(shift[0] + offset(tietBatDau)), end: format(shift[0] + offset(last) + 50) };
}

export function matchPeriodTime(start, end) {
  for (const [shift, [, count]] of Object.entries(shifts)) {
    for (let first = 1; first <= count; first += 1) {
      for (let length = 1; length <= count - first + 1; length += 1) {
        const time = getPeriodTime(shift, first, length);
        if (time.start === start && time.end === end) return time;
      }
    }
  }
  return { start, end };
}
