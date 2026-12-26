import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { Button, Icon, Input, Select } from '@ds/index';
import { usePresence } from '../design-system/hooks/usePresence';
import { Brand } from './Brand';
import { PLC_TYPES, SENSOR_TYPES, equipmentValidators as v, newId, sensorType, type Plc, type Sensor } from '../lib/equipment';
import { normalizePhone, validators, type Site } from '../lib/registration';
import { generateSiteCredentials, type SiteCredentials } from '../lib/siteCredentials';
import { CredentialFields } from './CredentialFields';

type Step = 'site' | 'plc' | 'sensors' | 'credentials';
type SiteField = 'name' | 'location' | 'phone';
type PlcField = 'site' | 'name' | 'type';
type SensorField = 'name' | 'type' | 'address';

export type SetupMode = 'site' | 'plc';

const emptySite = { name: '', location: '', phone: '' };
const emptyPlc = (site: string) => ({ site, name: '', type: '' });
const emptySensor = { name: '', type: '', address: '' };

const TITLES: Record<Step, (plcName: string) => string> = {
  site: () => 'Add a site',
  plc: () => 'Add a PLC',
  sensors: (plc) => `Add sensors to ${plc || 'this PLC'}`,
  credentials: () => 'Your site credentials',
};
const HINTS: Record<Step, string> = {
  site: 'A site is a plant or location you monitor.',
  plc: 'Choose the site and name your controller.',
  sensors: 'Add each sensor connected to this PLC.',
  credentials: 'The Windows app signs in to this site with these. You can view them again later in the site details.',
};
const ICONS: Record<Step, string> = { site: 'factory', plc: 'cpu', sensors: 'radio', credentials: 'key-round' };
const RAIL: Record<Step, { label: string; note: string }> = {
  site: { label: 'Site', note: 'Where you monitor' },
  plc: { label: 'PLC', note: 'The controller' },
  sensors: { label: 'Sensors', note: 'What it measures' },
  credentials: { label: 'Credentials', note: 'For the Windows app' },
};

/**
 * Full-screen setup flow opened from the dashboard. mode "site" runs site -> PLC -> sensors; mode "plc" starts at the PLC.
 * The site is saved when its step is completed; a PLC is saved with its sensors when finished (it needs at least one).
 * "Add another sensor" stays on the sensors step; "Save and add another PLC" returns to the PLC step with the same site.
 */
export function SetupFlow({ open, mode, onClose, sites, companyName = 'company', onSaveSite, onSavePlc }: {
  open: boolean; mode: SetupMode; onClose: () => void; sites: Site[]; /** Used in the generated Site ID. */ companyName?: string; onSaveSite: (site: Site) => void; onSavePlc: (plc: Plc) => void;
}) {
  const [step, setStep] = useState<Step>('site');
  const [site, setSite] = useState(emptySite);
  const [siteTouched, setSiteTouched] = useState<Partial<Record<SiteField, boolean>>>({});
  const [plc, setPlc] = useState(emptyPlc(''));
  const [plcTouched, setPlcTouched] = useState<Partial<Record<PlcField, boolean>>>({});
  const [sensors, setSensors] = useState<Sensor[]>([]);
  const [draft, setDraft] = useState(emptySensor);
  const [draftTouched, setDraftTouched] = useState<Partial<Record<SensorField, boolean>>>({});
  const [credentials, setCredentials] = useState<SiteCredentials | null>(null);
  const [savedPlcs, setSavedPlcs] = useState<{ id: string; name: string; sensors: number }[]>([]);
  const { mounted, state } = usePresence(open, 160);
  const siteNameRef = useRef<HTMLInputElement>(null);
  const plcNameRef = useRef<HTMLInputElement>(null);
  const sensorNameRef = useRef<HTMLInputElement>(null);
  const focusSoon = (ref: { current: HTMLInputElement | null }) => window.setTimeout(() => ref.current?.focus(), 0);

  // Fresh flow each time it opens
  useEffect(() => {
    if (!open) return;
    setStep(mode === 'site' ? 'site' : 'plc'); setSite(emptySite); setSiteTouched({}); setPlc(emptyPlc(sites[0]?.name ?? '')); setPlcTouched({});
    setSensors([]); setDraft(emptySensor); setDraftTouched({}); setSavedPlcs([]); setCredentials(null);
    focusSoon(mode === 'site' ? siteNameRef : plcNameRef);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, mode]);

  // Escape exits; the page behind does not scroll while the flow is open
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const app = document.getElementById('root');
    app?.setAttribute('inert', ''); // keep focus and screen readers inside the flow
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = overflow; app?.removeAttribute('inert'); };
  }, [open, onClose]);

  const stepList: Step[] = mode === 'site' ? ['site', 'plc', 'sensors', 'credentials'] : ['plc', 'sensors'];
  const stepLabel = `Step ${stepList.indexOf(step) + 1} of ${stepList.length}`;

  const siteErrors: Record<SiteField, string> = {
    name: validators.required('a site name')(site.name) || (sites.some((s) => s.name.toLowerCase() === site.name.trim().toLowerCase()) ? 'You already have a site with this name.' : ''),
    location: validators.required('a location')(site.location),
    phone: validators.phone(site.phone),
  };
  const plcErrors: Record<PlcField, string> = { site: v.site(plc.site), name: v.plcName(plc.name), type: v.plcType(plc.type) };
  const draftErrors: Record<SensorField, string> = { name: v.sensorName(draft.name), type: v.sensorType(draft.type), address: v.address(draft.address) };
  const siteShown = (f: SiteField) => (siteTouched[f] ? siteErrors[f] : '');
  const plcShown = (f: PlcField) => (plcTouched[f] ? plcErrors[f] : '');
  const draftShown = (f: SensorField) => (draftTouched[f] ? draftErrors[f] : '');
  const draftEmpty = !draft.name.trim() && !draft.type && !draft.address.trim();
  const unit = sensorType(draft.type)?.unit;

  const submitSite = (event: FormEvent) => {
    event.preventDefault();
    setSiteTouched({ name: true, location: true, phone: true });
    if (Object.values(siteErrors).some(Boolean)) return;
    // the Site ID and password the Windows app will sign in with are generated here and shown on the last step
    const generated = generateSiteCredentials(companyName, site.name, sites.flatMap((x) => (x.credentials ? [x.credentials.siteId] : [])));
    const saved = { name: site.name.trim(), location: site.location.trim(), phone: normalizePhone(site.phone), credentials: generated };
    onSaveSite(saved);
    setCredentials(generated);
    setPlc(emptyPlc(saved.name)); setPlcTouched({}); setStep('plc');
    focusSoon(plcNameRef);
  };

  const submitPlc = (event: FormEvent) => {
    event.preventDefault();
    setPlcTouched({ site: true, name: true, type: true });
    if (Object.values(plcErrors).some(Boolean)) return;
    setStep('sensors');
    focusSoon(sensorNameRef);
  };

  /** Adds the sensor being typed to the list. Returns the new list, or null when the draft is invalid. */
  const commitDraft = (): Sensor[] | null => {
    setDraftTouched({ name: true, type: true, address: true });
    if (Object.values(draftErrors).some(Boolean)) return null;
    const next = [...sensors, { id: newId(), name: draft.name.trim(), type: draft.type, address: draft.address.trim().toUpperCase() }];
    setSensors(next); setDraft(emptySensor); setDraftTouched({});
    return next;
  };

  const addAnotherSensor = (event: FormEvent) => {
    event.preventDefault();
    if (commitDraft()) focusSoon(sensorNameRef);
  };

  /** Saves the PLC with its sensors. A blank draft is ignored when at least one sensor is already listed. */
  const finish = (andAddPlc: boolean) => {
    const list = draftEmpty && sensors.length ? sensors : commitDraft();
    if (!list) return;
    const id = newId();
    onSavePlc({ id, site: plc.site, name: plc.name.trim(), type: plc.type, sensors: list });
    setSavedPlcs((saved) => [...saved, { id, name: plc.name.trim(), sensors: list.length }]);
    if (!andAddPlc) { if (mode === 'site' && credentials) setStep('credentials'); else onClose(); return; }
    setStep('plc'); setPlc((p) => ({ site: p.site, name: '', type: '' })); setPlcTouched({}); setSensors([]); setDraft(emptySensor); setDraftTouched({});
    focusSoon(plcNameRef);
  };

  const siteInput = (field: SiteField) => ({
    value: site[field], status: siteShown(field) ? 'error' as const : 'default' as const, hint: siteShown(field) || undefined,
    onChange: (e: { target: { value: string } }) => setSite((s) => ({ ...s, [field]: e.target.value })),
    onBlur: () => setSiteTouched((t) => ({ ...t, [field]: true })),
  });

  const siteInfo = sites.find((x) => x.name === plc.site);
  const stepIndex = stepList.indexOf(step);
  const showSummary = step !== 'site' || savedPlcs.length > 0;

  if (!mounted) return null;
  return createPortal(
    <div className="setup-screen" data-state={state} role="dialog" aria-modal="true" aria-labelledby="setup-title">
      <aside className="auth-art setup-rail">
        <div className="setup-rail__top"><Brand /></div>
        <div className="setup-rail__copy">
          <h2>Set up your equipment</h2>
          <p>Add a site, its controllers and sensors so Arcade can start monitoring.</p>
        </div>
        <ol className="setup-rail__steps" aria-label="Setup progress">
          {stepList.map((key, i) => <li key={key} className={i < stepIndex ? 'is-done' : i === stepIndex ? 'is-current' : ''} aria-current={i === stepIndex ? 'step' : undefined}>
            <span className="setup-rail__dot">{i < stepIndex ? <Icon name="check" size={14} /> : i + 1}</span>
            <span className="setup-rail__label"><strong>{RAIL[key].label}</strong><small>{RAIL[key].note}</small></span>
          </li>)}
        </ol>
        {showSummary && <div className="setup-summary" aria-label="Your setup so far">
          <p className="setup-summary__title">Your setup so far</p>
          {siteInfo && <div className="setup-summary__row"><Icon name="factory" size={18} /><span><strong>{siteInfo.name}</strong><small>{siteInfo.location}</small></span></div>}
          {step === 'sensors' && <div className="setup-summary__row is-child"><Icon name="cpu" size={18} /><span><strong>{plc.name.trim()}</strong><small>{plc.type}</small></span></div>}
          {step === 'sensors' && sensors.map((s) => <div className="setup-summary__row is-grandchild" key={s.id}><Icon name={sensorType(s.type)?.icon ?? 'radio'} size={18} /><span><strong>{s.name}</strong><small>{sensorType(s.type)?.unit} · {s.address}</small></span></div>)}
          {savedPlcs.map((saved) => <div className="setup-summary__row is-saved" key={saved.id}><Icon name="circle-check" size={18} /><span><strong>{saved.name}</strong><small>Saved · {saved.sensors} {saved.sensors === 1 ? 'sensor' : 'sensors'}</small></span></div>)}
        </div>}
      </aside>

      <section className="setup-main">
        <header className="setup-main__top">
          <span className="setup-main__count">{stepLabel}</span>
          <Button variant="tertiary" icon="x" onClick={onClose}>Exit setup</Button>
        </header>
        <div className="setup-main__scroll">
          <div className="setup-main__body" key={step}>
            <span className="setup-emblem"><Icon name={ICONS[step]} size={18} /></span>
            <h1 id="setup-title">{TITLES[step](plc.name.trim())}</h1>
            <p className="setup-main__hint">{HINTS[step]}</p>

            {step === 'site' && (
              <form className="plc-flow" onSubmit={submitSite} noValidate>
                <Input ref={siteNameRef} label="Site name" required placeholder="e.g. Nashik Plant" autoComplete="off" {...siteInput('name')} />
                <Input label="Location" required placeholder="City, State" leadingIcon="map-pin" autoComplete="off" {...siteInput('location')} />
                <Input label="Plant phone number" type="tel" required placeholder="+91 98765 43210" leadingIcon="phone" {...siteInput('phone')} hint={siteShown('phone') || 'A number for staff at this plant.'} />
                <div className="plc-flow__actions">
                  <Button size="lg" variant="outline" onClick={onClose}>Cancel</Button>
                  <Button size="lg" htmlType="submit">Continue <Icon name="arrow-right" size={18} /></Button>
                </div>
              </form>
            )}
            {step === 'plc' && (
              <form className="plc-flow" onSubmit={submitPlc} noValidate>
                <Select label="Site" required options={sites.map((x) => ({ value: x.name, label: x.name }))} value={plc.site} onChange={(value) => { setPlc((p) => ({ ...p, site: String(value) })); setPlcTouched((t) => ({ ...t, site: true })); }} leadingIcon="map-pin" status={plcShown('site') ? 'error' : 'default'} hint={plcShown('site') || undefined} />
                <Input ref={plcNameRef} label="PLC name" required placeholder="e.g. Boiler room PLC" autoComplete="off" value={plc.name} onChange={(e) => setPlc((p) => ({ ...p, name: e.target.value }))} onBlur={() => setPlcTouched((t) => ({ ...t, name: true }))} status={plcShown('name') ? 'error' : 'default'} hint={plcShown('name') || undefined} />
                <Select label="PLC type" required placeholder="Choose a type" options={PLC_TYPES.map((t) => ({ value: t, label: t }))} value={plc.type} onChange={(value) => { setPlc((p) => ({ ...p, type: String(value) })); setPlcTouched((t) => ({ ...t, type: true })); }} status={plcShown('type') ? 'error' : 'default'} hint={plcShown('type') || undefined} />
                <div className="plc-flow__actions">
                  <Button size="lg" variant="outline" onClick={onClose}>Cancel</Button>
                  <Button size="lg" htmlType="submit">Continue <Icon name="arrow-right" size={18} /></Button>
                </div>
              </form>
            )}
            {step === 'credentials' && credentials && (
              <div className="plc-flow">
                <CredentialFields credentials={credentials} />
                <p className="setup-main__hint">Save them now or come back later: open the site and choose View credentials.</p>
                <div className="plc-flow__actions">
                  <Button size="lg" onClick={onClose}>Done</Button>
                </div>
              </div>
            )}
            {step === 'sensors' && (
              <form className="plc-flow" onSubmit={addAnotherSensor} noValidate>
                <Input ref={sensorNameRef} label="Sensor name" required placeholder="e.g. Boiler temperature" autoComplete="off" value={draft.name} onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))} onBlur={() => draft.name ? setDraftTouched((t) => ({ ...t, name: true })) : undefined} status={draftShown('name') ? 'error' : 'default'} hint={draftShown('name') || undefined} />
                <Select label="Sensor type" required placeholder="Choose a type" options={SENSOR_TYPES.map((t) => ({ value: t.value, label: t.label, icon: t.icon, description: t.unit }))} value={draft.type} onChange={(value) => { setDraft((d) => ({ ...d, type: String(value) })); setDraftTouched((t) => ({ ...t, type: true })); }} status={draftShown('type') ? 'error' : 'default'} hint={draftShown('type') || (unit ? `Measured in ${unit}` : 'The type sets the unit of measurement.')} />
                <Input label="Memory address" required placeholder="e.g. 40001" autoComplete="off" spellCheck={false} value={draft.address} onChange={(e) => setDraft((d) => ({ ...d, address: e.target.value }))} onBlur={() => draft.address ? setDraftTouched((t) => ({ ...t, address: true })) : undefined} status={draftShown('address') ? 'error' : 'default'} hint={draftShown('address') || 'The register or memory address on the PLC.'} />
                {sensors.length > 0 && (
                  <div className="sensor-list" role="group" aria-label="Sensors added">
                    <p className="sensor-list__title">Added ({sensors.length})</p>
                    <ul>
                      {sensors.map((x) => {
                        const t = sensorType(x.type);
                        return <li key={x.id}>
                          <Icon name={t?.icon ?? 'radio'} size={18} />
                          <span className="sensor-list__copy"><strong>{x.name}</strong><small>{t?.label} · {t?.unit} · {x.address}</small></span>
                          <Button htmlType="button" variant="tertiary" icon="x" iconPosition="only" className="sensor-list__remove" aria-label={`Remove ${x.name}`} onClick={() => setSensors((list) => list.filter((y) => y.id !== x.id))} />
                        </li>;
                      })}
                    </ul>
                  </div>
                )}
                <div className="plc-flow__actions">
                  <Button size="lg" htmlType="submit" variant="outline" icon="plus">Add another sensor</Button>
                  <Button size="lg" onClick={() => finish(false)}>Finish</Button>
                </div>
                <Button variant="tertiary" className="plc-flow__link" onClick={() => finish(true)}>Save and add another PLC</Button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>,
    document.body,
  );
}
