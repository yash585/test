import type { PlcRow, SensorRow, SiteRow } from './sampleData';

/**
 * Per-PLC configuration files (config.toml). A file holds one PLC's setup so it can be restored on a new system without configuring the PLC again.
 * Frontend-only: the TOML layout below is a placeholder until the collector's real schema and the file API are confirmed (see docs/API.md).
 */

export const CONFIG_EXT = '.config.toml';
export const MAX_CONFIG_BYTES = 256 * 1024;

const slug = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'unnamed';

/** Naming convention: `<site>__<plc>.config.toml`, e.g. `nashik-plant__nashik-plc-01.config.toml`. */
export const configFileName = (siteName: string, plcName: string) => `${slug(siteName)}__${slug(plcName)}${CONFIG_EXT}`;

const q = (value: string) => `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;

/** Placeholder TOML for a PLC and its sensors. */
export function generateConfig(site: SiteRow, plc: PlcRow, sensors: SensorRow[]): string {
  const lines = [
    '# Arcade PLC configuration (placeholder format)',
    `# Site: ${site.name}   PLC: ${plc.name}`,
    '',
    '[site]',
    `id = ${q(site.id)}`,
    `name = ${q(site.name)}`,
    '',
    '[plc]',
    `id = ${q(plc.id)}`,
    `name = ${q(plc.name)}`,
    `type = ${q(plc.type)}`,
  ];
  for (const s of sensors) lines.push('', '[[sensors]]', `name = ${q(s.name)}`, `type = ${q(s.type)}`, `unit = ${q(s.unit)}`, `address = ${q(s.address)}`);
  return `${lines.join('\n')}\n`;
}

/** Light shape check (comments, [tables], key = value), not a full TOML parser. Returns an error message or ''. */
export function checkToml(name: string, text: string): string {
  if (!name.toLowerCase().endsWith('.toml')) return 'Choose a .toml file.';
  if (!text.trim()) return 'The file is empty.';
  if (new Blob([text]).size > MAX_CONFIG_BYTES) return 'The file is larger than 256 KB.';
  const bad = text.split(/\r?\n/).findIndex((line) => { const l = line.trim(); return l && !l.startsWith('#') && !/^\[\[?[^\]]+\]\]?$/.test(l) && !/^[A-Za-z0-9_."'-]+\s*=\s*\S/.test(l); });
  return bad === -1 ? '' : `Line ${bad + 1} is not valid TOML.`;
}

export interface ConfigUpload { content: string; uploadedName: string; updated: string }

export interface ConfigFile {
  plcId: string; plcName: string; siteId: string; siteName: string;
  name: string; content: string; sensors: number; bytes: number;
  source: 'generated' | 'uploaded'; uploadedName?: string; updated?: string;
}

/** One file per PLC: the generated one, or the uploaded one that replaced it. */
export function buildConfigFiles(sites: SiteRow[], plcs: PlcRow[], sensors: SensorRow[], uploads: Record<string, ConfigUpload>): ConfigFile[] {
  return plcs.flatMap((plc) => {
    const site = sites.find((s) => s.id === plc.siteId);
    if (!site) return [];
    const upload = uploads[plc.id];
    const content = upload?.content ?? generateConfig(site, plc, sensors.filter((s) => s.plcId === plc.id));
    return [{
      plcId: plc.id, plcName: plc.name, siteId: site.id, siteName: site.name, name: configFileName(site.name, plc.name), content,
      sensors: (content.match(/^\s*\[\[sensors\]\]/gm) ?? []).length, bytes: new Blob([content]).size,
      source: upload ? 'uploaded' : 'generated', uploadedName: upload?.uploadedName, updated: upload?.updated,
    } satisfies ConfigFile];
  });
}

export const formatBytes = (bytes: number) => (bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`);

export function downloadText(filename: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/toml;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
