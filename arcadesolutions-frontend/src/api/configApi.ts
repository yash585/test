import { configFileName, type ConfigUpload } from '../lib/configFiles';
import type { PlcRow, SiteRow } from '../lib/sampleData';
import { apiJson, apiText } from './http';

/**
 * Config files (config.toml) kept on the server: GET /v1/configs, GET /v1/configs/{id}/download, PUT /v1/configs/{file name}.
 * The page's one-file-per-PLC rule is carried by the file name, `<site>__<plc>.config.toml` (see lib/configFiles.ts): a file whose
 * name matches a PLC is that PLC's uploaded config; the backend itself only stores named files per user.
 */

interface ApiConfigFile { config_id: string; file_name: string; size: number; updated: string | null }

/** The uploaded file of every PLC that has one, keyed by PLC id (as `FilesPage` expects). */
export async function loadUploads(sites: SiteRow[], plcs: PlcRow[]): Promise<Record<string, ConfigUpload>> {
  const files = await apiJson<ApiConfigFile[]>('/v1/configs');
  const byName = new Map(files.map((f) => [f.file_name, f]));
  const matched = plcs.flatMap((plc) => {
    const site = sites.find((s) => s.id === plc.siteId);
    const file = site ? byName.get(configFileName(site.name, plc.name)) : undefined;
    return file ? [{ plc, file }] : [];
  });
  const contents = await Promise.all(matched.map(({ file }) => apiText(`/v1/configs/${encodeURIComponent(file.config_id)}/download`)));
  return Object.fromEntries(matched.map(({ plc, file }, i) => [plc.id, { content: contents[i], uploadedName: file.file_name, updated: file.updated ?? '' } satisfies ConfigUpload]));
}

/** Stores (or replaces) the file with this name. Rejects with the server's reason, e.g. "The file is not valid TOML: ...". */
export async function saveUpload(fileName: string, content: string): Promise<void> {
  await apiText(`/v1/configs/${encodeURIComponent(fileName)}`, { method: 'PUT', headers: { 'Content-Type': 'text/plain' }, body: content });
}
