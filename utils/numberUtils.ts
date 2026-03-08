export const toEnglishDigits = (str: string | number | null | undefined): string => {
  if (str === null || str === undefined) {
    return '';
  }
  if (typeof str === 'number') {
    str = str.toString();
  }
  const persianDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  const arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  
  return str.replace(/[۰-۹٠-٩]/g, (char) => {
    const index = persianDigits.indexOf(char) !== -1 ? persianDigits.indexOf(char) : arabicDigits.indexOf(char);
    return index.toString();
  });
};

export const toPersianDate = (date: string | Date): string => {
  const d = new Date(date);
  if (isNaN(d.getTime())) return '';
  try {
    return new Intl.DateTimeFormat('fa-AF', {
      calendar: 'persian',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    }).format(d);
  } catch (e) {
    return d.toLocaleDateString('fa-IR');
  }
};
