export const cn = (
  ...classes: Array<string | undefined | null | false>
) => classes.filter(Boolean).join(' ');

export const formatNumber = (value: number, fractionDigits = 0) =>
  Number(value.toFixed(fractionDigits));
