import { createElement, type SVGProps } from 'react';

type IconNode = [tag: string, attrs: Record<string, string | number>][];
declare global {
  interface Window {
    lucide?: { icons: Record<string, IconNode> };
  }
}

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'name'> {
  /** Lucide icon name in kebab-case, e.g. "chevron-down". Loaded from the Lucide CDN script in index.html. */
  name: string;
  /** Supported icon sizes are 12 / 14 / 16 / 18 / 20 / 24px. Default: 18px. */
  size?: number;
  /** Rendered stroke width in px, identical at every icon size (non-scaling stroke). Default: 1.5. */
  strokeWidth?: number;
}

const pascal = (s: string) => s.split('-').map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join('');

const camel = (k: string) => k.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());

/** Lucide icon rendered as an inline SVG from the CDN-provided icon data. */
export function Icon({ name, size = 18, strokeWidth = 1.5, className, ...rest }: IconProps) {
  const node = typeof window !== 'undefined' ? window.lucide?.icons?.[pascal(name)] : undefined;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={rest['aria-label'] ? undefined : true}
      className={className ? `ui-icon ${className}` : 'ui-icon'}
      style={{ flexShrink: 0 }}
      {...rest}
    >
      {node?.map(([tag, attrs], i) =>
        createElement(tag, { key: i, ...Object.fromEntries(Object.entries(attrs).map(([k, v]) => [camel(k), v])), vectorEffect: 'non-scaling-stroke' }),
      )}
    </svg>
  );
}
