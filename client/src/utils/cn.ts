export function cn(...classes: Array<string | number | bigint | false | undefined | null>): string {
  return classes.filter(Boolean).join(' ');
}
