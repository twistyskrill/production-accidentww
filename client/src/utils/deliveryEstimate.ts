export type DeliveryType = 'PICKUP' | 'COURIER' | 'POST';

const RANGES: Record<DeliveryType, [number, number]> = {
  PICKUP: [3, 5],
  COURIER: [2, 4],
  POST: [7, 14],
};

const RU_MONTHS_GEN = [
  'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
];

function addDays(date: Date, days: number) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function format(d: Date) {
  return `${d.getDate()} ${RU_MONTHS_GEN[d.getMonth()]}`;
}

export function estimateDelivery(type: DeliveryType, from: Date = new Date()): string {
  const [min, max] = RANGES[type];
  const start = addDays(from, min);
  const end = addDays(from, max);
  if (start.getMonth() === end.getMonth()) {
    return `${start.getDate()}–${end.getDate()} ${RU_MONTHS_GEN[end.getMonth()]}`;
  }
  return `${format(start)} — ${format(end)}`;
}
