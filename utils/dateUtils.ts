export const formatGregorian = (dateString: string) => {
  try {
    const date = new Date(dateString);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}/${month}/${day}`;
  } catch (e) {
    return dateString;
  }
};

export const formatJalali = (dateString: string) => {
  try {
    const date = new Date(dateString);
    const { jy, jm, jd } = toJalaali(date.getFullYear(), date.getMonth() + 1, date.getDate());
    return `${jy}/${String(jm).padStart(2, '0')}/${String(jd).padStart(2, '0')}`;
  } catch (e) {
    return dateString;
  }
};

export const formatJalaliFull = (dateString: string) => {
  try {
    const date = new Date(dateString);
    const { jy, jm, jd } = toJalaali(date.getFullYear(), date.getMonth() + 1, date.getDate());
    return `${jd} ${jalaaliMonths[jm - 1]} ${jy}`;
  } catch (e) {
    return dateString;
  }
};

/*
  Jalaali JavaScript functions
  Source: https://github.com/jalaali/jalaali-js
*/

function div(a: number, b: number) {
  return ~~(a / b);
}

function remainder(a: number, b: number) {
  return a - div(a, b) * b;
}

export function toJalaali(gy: number, gm: number, gd: number) {
  var g_d_m, jy, jm, jd, gy2, days;
  g_d_m = [0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  gy2 = (gm > 2) ? (gy + 1) : gy;
  days = 355666 + (365 * gy) + div((gy2 + 3), 4) - div((gy2 + 99), 100) + div((gy2 + 399), 400) + gd + g_d_m[gm - 1];
  jy = -1595 + (33 * div(days, 12053));
  days %= 12053;
  jy += 4 * div(days, 1461);
  days %= 1461;
  if (days > 365) {
    jy += div((days - 1), 365);
    days = (days - 1) % 365;
  }
  if (days < 186) {
    jm = 1 + div(days, 31);
    jd = 1 + (days % 31);
  } else {
    jm = 7 + div((days - 186), 30);
    jd = 1 + ((days - 186) % 30);
  }
  return {
    jy: jy,
    jm: jm,
    jd: jd
  };
}

export function toGregorian(jy: number, jm: number, jd: number) {
  var gy, gm, gd, days, sal_a, v;
  jy += 1595;
  days = -355668 + (365 * jy) + (div(jy, 33) * 8) + div(((jy % 33) + 3), 4) + jd + ((jm < 7) ? (jm - 1) * 31 : ((jm - 7) * 30) + 186);
  gy = 400 * div(days, 146097);
  days %= 146097;
  if (days > 36524) {
    days--;
    gy += 100 * div(days, 36524);
    days %= 36524;
    if (days >= 365) days++;
  }
  gy += 4 * div(days, 1461);
  days %= 1461;
  if (days > 365) {
    gy += div((days - 1), 365);
    days = (days - 1) % 365;
  }
  gd = days + 1;
  sal_a = [0, 31, ((gy % 4 === 0 && gy % 100 !== 0) || (gy % 400 === 0)) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  for (gm = 0; gm < 13; gm++) {
    v = sal_a[gm];
    if (gd <= v) break;
    gd -= v;
  }
  return {
    gy: gy,
    gm: gm,
    gd: gd
  };
}

export function jalaaliMonthLength(jy: number, jm: number) {
  if (jm <= 6) return 31;
  if (jm <= 11) return 30;
  if (isLeapJalaaliYear(jy)) return 30;
  return 29;
}

export function isLeapJalaaliYear(jy: number) {
  return jalCal(jy).leap === 0;
}

function jalCal(jy: number) {
  var breaks = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178];
  var bl = breaks.length;
  var gy = jy + 621;
  var leapJ = -14;
  var jp = breaks[0];
  var jm, jump, leap, n, i;

  if (jy < jp || jy >= breaks[bl - 1])
    throw new Error('Invalid Jalaali year ' + jy);

  for (i = 1; i < bl; i += 1) {
    jm = breaks[i];
    jump = jm - jp;
    if (jy < jm)
      break;
    leapJ = leapJ + div(jump, 33) * 8 + div(jump % 33, 4);
    jp = jm;
  }
  n = jy - jp;
  leapJ = leapJ + div(n, 33) * 8 + div(n % 33 + 3, 4);
  if (jump % 33 === 4 && jump - n === 4)
    leapJ += 1;
  leap = (leapJ + 20) % 2820; // Will not overflow
  if (leap < 0) leap += 2820; // Just in case

  return {
    leap: leap,
    gy: gy,
    march: 20
  };
}

export const jalaaliMonths = [
  'حمل', 'ثور', 'جوزا', 'سرطان', 'اسد', 'سنبله',
  'میزان', 'عقرب', 'قوس', 'جدی', 'دلو', 'حوت'
];

export const gregorianMonths = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export const jalaaliDays = [
  'شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنج‌شنبه', 'جمعه'
];

// Gregorian Days
export const gregorianDays = [
  'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'
];

export const formatDate = (dateString: string, calendarSystem: 'jalali' | 'gregorian' = 'jalali') => {
  if (calendarSystem === 'gregorian') {
    return formatGregorian(dateString);
  }
  return formatJalali(dateString);
};

export const getToday = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const formatFullDate = (dateString: string, calendarSystem: 'jalali' | 'gregorian' = 'jalali') => {
  try {
    const date = new Date(dateString);
    if (calendarSystem === 'gregorian') {
      const day = date.getDate();
      const month = gregorianMonths[date.getMonth()];
      const year = date.getFullYear();
      const dayName = gregorianDays[date.getDay()];
      return `${dayName}, ${day} ${month} ${year}`;
    } else {
      const { jy, jm, jd } = toJalaali(date.getFullYear(), date.getMonth() + 1, date.getDate());
      const dayOfWeekIndex = (date.getDay() + 1) % 7;
      return `${jalaaliDays[dayOfWeekIndex]} ${jd} ${jalaaliMonths[jm - 1]} ${jy}`;
    }
  } catch (e) {
    return dateString;
  }
};

