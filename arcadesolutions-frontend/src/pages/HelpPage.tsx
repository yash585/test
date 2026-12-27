import { useState } from 'react';
import { AccordionCard } from '../components/Accordion';
import { PageHeader } from '../components/PageHeader';

const FAQ = [
  { q: 'How are sites, PLCs and sensors related?', a: 'A site contains PLCs, and each PLC has sensors. Readings come from the sensors through their PLC, and every reading belongs to one site.' },
  { q: 'What is a memory address?', a: 'It is the register or memory location on the PLC that holds the sensor value, for example 40001 or D100. Your control-panel documentation lists them.' },
  { q: 'Why does a new site say "Waiting for data"?', a: 'Until a connected PLC sends its first reading there is nothing to show. The status changes once data arrives.' },
  { q: 'How do I change the theme?', a: 'Use the sun or moon button in the top bar, or choose Light or Dark under Settings, then Appearance.' },
  { q: 'What are the config files?', a: 'Each PLC has a config file named after its site and PLC. Keep it to restore that PLC on a new system without configuring it again. Find them under Files.' },
];

/** Accordion: one answer open at a time; opening another closes the current one. */
export function HelpPage() {
  const [open, setOpen] = useState<number | null>(null);
  return <>
    <PageHeader title="Help & support" subtitle="Answers to common questions." />
    <section className="acc-list" aria-label="Frequently asked questions">
      {FAQ.map((f, i) => <AccordionCard key={f.q} title={f.q} open={open === i} onToggle={() => setOpen(open === i ? null : i)}><p className="faq-answer">{f.a}</p></AccordionCard>)}
    </section>
  </>;
}
