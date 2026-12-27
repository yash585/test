import { Button, Icon } from '@ds/index';
import type { Plc } from '../lib/equipment';
import type { Site } from '../lib/registration';
import type { SetupMode } from './SetupFlow';

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Dashboard panel for a newly registered account: the next setup step until equipment exists, then a summary of what was added. */
export function SetupCard({ sites, plcs, onStart }: { sites: Site[]; plcs: Plc[]; onStart: (mode: SetupMode) => void }) {
  const sensorCount = plcs.reduce((n, p) => n + p.sensors.length, 0);

  if (!sites.length) {
    return <section className="panel setup-card" aria-label="Finish setting up">
      <div className="panel-heading"><div><h2>Add a site</h2><p>Add a site, its PLCs and sensors to start seeing live readings.</p></div><Button icon="plus" onClick={() => onStart('site')}>Add one more site</Button></div>
      <ol className="setup-steps">
        <li className="is-done"><Icon name="circle-check" size={18} /> Account created</li>
        <li className="is-next"><Icon name="circle-dashed" size={18} /> Add a site</li>
        <li><Icon name="circle-dashed" size={18} /> Add PLCs</li>
        <li><Icon name="circle-dashed" size={18} /> Add sensors</li>
      </ol>
    </section>;
  }

  if (!plcs.length) {
    return <section className="panel setup-card" aria-label="Finish setting up">
      <div className="panel-heading"><div><h2>Add your first PLC</h2><p>Add a PLC and its sensors to start seeing live readings.</p></div><div className="setup-actions"><Button variant="outline" icon="plus" onClick={() => onStart('site')}>Add site</Button><Button icon="plus" onClick={() => onStart('plc')}>Add your first PLC</Button></div></div>
      <ol className="setup-steps">
        <li className="is-done"><Icon name="circle-check" size={18} /> Account created</li>
        <li className="is-done"><Icon name="circle-check" size={18} /> {plural(sites.length, 'site')} added <small>{sites.map((s) => s.name).join(', ')}</small></li>
        <li className="is-next"><Icon name="circle-dashed" size={18} /> Add PLCs</li>
        <li><Icon name="circle-dashed" size={18} /> Add sensors</li>
      </ol>
    </section>;
  }

  return <section className="panel setup-card" aria-label="Your equipment">
    <div className="panel-heading"><div><h2>Your equipment</h2><p>{plural(sites.length, 'site')} · {plural(plcs.length, 'PLC')} · {plural(sensorCount, 'sensor')}</p></div><div className="setup-actions"><Button variant="outline" icon="plus" onClick={() => onStart('site')}>Add site</Button><Button variant="outline" icon="plus" onClick={() => onStart('plc')}>Add PLC</Button></div></div>
    <ul className="plc-list">
      {plcs.map((plc) => <li key={plc.id}>
        <span className="plc-list__icon"><Icon name="cpu" size={18} /></span>
        <span className="plc-list__copy"><strong>{plc.name}</strong><small>{plc.type} · {plc.site}</small></span>
        <span className="plc-list__count">{plural(plc.sensors.length, 'sensor')}</span>
      </li>)}
    </ul>
  </section>;
}
