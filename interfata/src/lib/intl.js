// Formatoarele Intl sunt costisitoare la creare; le refolosim (aceleași opțiuni → același rezultat).
const formatters = new Map();
export function roNumberFormat(minimumFractionDigits, maximumFractionDigits) {
  const key = minimumFractionDigits + ':' + maximumFractionDigits;
  let f = formatters.get(key);
  if (!f) {
    f = new Intl.NumberFormat('ro-RO', minimumFractionDigits === undefined ? { maximumFractionDigits } : { minimumFractionDigits, maximumFractionDigits });
    formatters.set(key, f);
  }
  return f;
}
