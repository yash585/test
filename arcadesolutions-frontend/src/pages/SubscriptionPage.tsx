import { Badge, Button, Icon } from '@ds/index';
import { PageHeader } from '../components/PageHeader';
import type { Account } from '../lib/registration';

/** Placeholder until the API provides the signed-in company's plan. */
const CURRENT_PLAN = 'Starter';

/** Placeholder number (country code + number, digits only) until the real sales WhatsApp number is provided. */
const SALES_WHATSAPP = '910000000000';

type Plan = { name: string; featured?: boolean; price?: number; blurb: string; features: string[]; custom?: boolean };

const PLANS: Plan[] = [
  { name: 'Starter', price: 399, blurb: 'One plant, to get started.', features: ['1 plant', '1 PLC', '10 sensors', '1024 MB storage', '12 months of data', '1 web client', 'No mobile app'] },
  { name: 'Growth', featured: true, price: 799, blurb: 'A few plants, growing.', features: ['3 plants', '5 PLCs', '50 sensors', '3 GB storage', '24 months of data', '2 web clients', 'No mobile app'] },
  { name: 'Scale', price: 1299, blurb: 'Many plants, everywhere.', features: ['5 plants', '8 PLCs', '80 sensors', '5 GB storage', '3 years of data', '5 web clients', 'Mobile app included'] },
  { name: 'Custom', blurb: 'Tailored to your operation.', features: ['Plants, PLCs and sensors to your needs', 'Storage and retention to your needs', 'Web and mobile access to your needs'], custom: true },
];

/** Plans and limits. Read-only; every plan's Contact sales button opens a prefilled WhatsApp message to sales. */
export function SubscriptionPage({ account, company }: { account: Account; company: string }) {
  const contactSales = (plan: string) => {
    const text = `Hi, I'm ${account.firstName} ${account.lastName} from ${company} (${account.email}). I'd like to talk about the ${plan} plan for ArcadeOT.`;
    window.open(`https://wa.me/${SALES_WHATSAPP}?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };
  return <>
    <PageHeader title="Subscription" subtitle="Your plan and what each plan includes." />
    <div className="plan-grid">
      {PLANS.map((p) => {
        const current = p.name === CURRENT_PLAN;
        return <section key={p.name} className={`plan-card${current ? ' is-current' : ''}${p.featured ? ' is-featured' : ''}`} aria-label={`${p.name} plan`}>
          <div className="plan-card__head"><h2>{p.name}</h2>{current && <Badge size="sm" color="primary">Current plan</Badge>}</div>
          <div className="plan-card__price">{p.price !== undefined ? <><strong>₹{p.price.toLocaleString('en-IN')}</strong><span>/mo</span></> : <strong>Let's talk</strong>}</div>
          <p>{p.blurb}</p>
          <Button variant={p.featured ? 'primary' : 'tertiary'} size="lg" className="plan-card__cta" icon="message-circle" onClick={() => contactSales(p.name)}>Contact sales</Button>
          <div className="plan-card__features">
            <h3>What you get</h3>
            <ul>{p.features.map((f) => <li key={f}><Icon name="circle-check" size={16} />{f}</li>)}</ul>
          </div>
        </section>;
      })}
    </div>
  </>;
}
