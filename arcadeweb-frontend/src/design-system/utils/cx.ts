export type ClassValue = string | false | null | undefined;
/** Join class names, dropping falsy values. */
export const cx = (...v: ClassValue[]): string => v.filter(Boolean).join(' ');
