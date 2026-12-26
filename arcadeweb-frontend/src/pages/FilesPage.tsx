import { useCallback, useMemo, useState } from 'react';
import { Alert, Badge, Button, EmptyState, Icon, Input, Tooltip } from '@ds/index';
import { AccordionCard } from '../components/Accordion';
import { PageHeader } from '../components/PageHeader';
import { ConfigPreviewDialog, ConfigReplaceDialog, PasswordConfirmDialog } from '../components/ConfigDialogs';
import { buildConfigFiles, downloadText, formatBytes, type ConfigFile, type ConfigUpload } from '../lib/configFiles';
import type { PlcRow, SensorRow, SiteRow } from '../lib/sampleData';

interface Props { sites: SiteRow[]; plcs: PlcRow[]; sensors: SensorRow[]; uploads: Record<string, ConfigUpload>; onUpload: (plcId: string, content: string, uploadedName: string) => void | Promise<void>; /** Re-checks the user's password; when absent, actions run without asking. */ confirmPassword?: (password: string) => Promise<void>; /** Why the stored files could not be loaded. */ error?: string }

/** Config files (config.toml), one per PLC, grouped under their site. Sites are collapsible cards. */
export function FilesPage({ sites, plcs, sensors, uploads, onUpload, confirmPassword, error }: Props) {
  const [query, setQuery] = useState('');
  const [openSites, setOpenSites] = useState<Set<string>>(() => new Set(sites[0] ? [sites[0].id] : []));
  const [preview, setPreview] = useState<ConfigFile | null>(null);
  const [gate, setGate] = useState<{ id: number; description: string; run: () => void; open: boolean } | null>(null);
  const [replace, setReplace] = useState<{ id: number; file: ConfigFile; open: boolean } | null>(null);

  const files = useMemo(() => buildConfigFiles(sites, plcs, sensors, uploads), [sites, plcs, sensors, uploads]);
  const q = query.trim().toLowerCase();
  const groups = useMemo(() => sites
    .map((site) => ({ site, files: files.filter((f) => f.siteId === site.id && (!q || `${f.name} ${f.siteName} ${f.plcName}`.toLowerCase().includes(q))) }))
    .filter((g) => !q || g.files.length > 0), [sites, files, q]);

  const toggle = (id: string) => setOpenSites((set) => { const next = new Set(set); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  const closePreview = useCallback(() => setPreview(null), []);
  const closeGate = useCallback(() => setGate((g) => (g ? { ...g, open: false } : g)), []);
  /** Viewing, downloading and replacing a config file each need the password first. */
  const guarded = (description: string, run: () => void) => { if (!confirmPassword) run(); else setGate((g) => ({ id: (g?.id ?? 0) + 1, description, run, open: true })); };
  const confirm = async (password: string) => { await confirmPassword?.(password); const run = gate?.run; closeGate(); run?.(); };
  const closeReplace = useCallback(() => setReplace((r) => (r ? { ...r, open: false } : r)), []);

  const row = (f: ConfigFile) => <li className="file-row" key={f.plcId}>
    <span className="file-row__icon"><Icon name="file-text" size={18} /></span>
    <button type="button" className="file-row__main" onClick={() => guarded(`to view the config file for ${f.plcName}.`, () => setPreview(f))}>{f.plcName}</button>
    <span className="file-row__size">{formatBytes(f.bytes)}</span>
    <span className="file-row__updated" title={f.uploadedName ? `Uploaded as ${f.uploadedName}` : undefined}>{f.updated ? `Replaced ${new Date(f.updated).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}` : ''}</span>
    <span className="file-actions">
      <Tooltip title="Preview" placement="left"><Button variant="tertiary" icon="eye" iconPosition="only" aria-label={`Preview ${f.name}`} onClick={() => guarded(`to view the config file for ${f.plcName}.`, () => setPreview(f))} /></Tooltip>
      <Tooltip title="Download" placement="left"><Button variant="tertiary" icon="download" iconPosition="only" aria-label={`Download ${f.name}`} onClick={() => guarded(`to download the config file for ${f.plcName}.`, () => downloadText(f.name, f.content))} /></Tooltip>
      <Tooltip title="Replace file" placement="left"><Button variant="tertiary" icon="upload" iconPosition="only" aria-label={`Replace ${f.name}`} onClick={() => guarded(`to replace the config file for ${f.plcName}.`, () => setReplace((r) => ({ id: (r?.id ?? 0) + 1, file: f, open: true })))} /></Tooltip>
    </span>
  </li>;

  return <>
    <PageHeader title="Files" subtitle="Configuration files for your PLCs, by site." actions={
      <Input className="page-search" aria-label="Search files" placeholder="Search files" leadingIcon="search" value={query} onChange={(e) => setQuery(e.target.value)} />} />
    {error && <Alert placement="inline" type="error" title="We could not load your uploaded files" message={error} />}
    <Alert placement="inline" type="info" title="One config file per PLC"
      message={<>Keep these files to restore a PLC on a new system without configuring it again. Files are named <code>site__plc.config.toml</code>, for example <code>nashik-plant__nashik-plc-01.config.toml</code>.</>} />
    {groups.length ? <section className="acc-list" aria-label="Config files by site">
      {groups.map(({ site, files: siteFiles }) => <AccordionCard key={site.id} icon="factory" open={!!q || openSites.has(site.id)} onToggle={() => toggle(site.id)}
        title={<><strong>{site.name}</strong><small>{site.city}</small></>} meta={<Badge size="sm" color="neutral">{siteFiles.length} {siteFiles.length === 1 ? 'file' : 'files'}</Badge>}>
        {siteFiles.length ? <ul className="file-list">{siteFiles.map(row)}</ul> : <p className="faq-answer file-empty">No PLCs at this site yet.</p>}
      </AccordionCard>)}
    </section> : <EmptyState size="card" scenario="no-results" title="No files match" description="Try a different search." />}
    <ConfigPreviewDialog file={preview} onClose={closePreview} />
    {gate && <PasswordConfirmDialog key={gate.id} open={gate.open} description={`Enter your password ${gate.description}`} onClose={closeGate} onConfirm={confirm} />}
    {replace && <ConfigReplaceDialog key={replace.id} file={replace.file} open={replace.open} onClose={closeReplace} onSave={onUpload} />}
  </>;
}
