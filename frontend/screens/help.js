/* Help & support: frequently asked questions as expandable cards (one open at a time). */
(function () {
  const A = window.Arcade;
  if (!A.data.store.requireLogin()) return;
  const { esc } = A.util;

  /** Questions about the Arcade web application. Wording follows the product description; no support contact is invented. */
  const FAQS = [
    { question: 'What is Arcade?', answer: 'Arcade is an industrial monitoring service. The web application lets plant owners check how their sites and equipment are performing from anywhere, without visiting the site to read the control-panel HMI.' },
    { question: 'How are sites, PLCs and sensors organized?', answer: 'A company can have several sites. Each site has one or more PLCs, and each PLC has one or more sensors, such as temperature, pressure or flow. The number and types vary by site.' },
    { question: 'How does the web application get its readings?', answer: 'This Windows application runs at the site, reads data from the connected PLCs and sends it to the cloud. The web application then shows those readings and the health of each PLC and sensor.' },
    { question: 'How do I sign in to this Windows application?', answer: 'Use the Site ID and password the web application generated when the site was created. Admins can view them in the web application after confirming their own password. Each site has its own login.' },
    { question: 'What does Live or Offline mean?', answer: 'Live means the PLC responded and current readings are available. Offline covers every other state: no response, a late response, or a PLC that has not been checked yet.' },
    { question: 'Why does a PLC show as Offline?', answer: 'The PLC may be powered off, unreachable on the network, or newly added. A PLC is also Offline until its first status check. Check its power and network connection, then wait for the next check.' },
    { question: 'How do I add PLCs and sensors?', answer: 'Open Equipments and select Add PLC, then upload the plant config file (.toml, up to 256 KB). Every PLC and sensor listed in the file is added together.' },
    { question: 'How do I download the plant configuration?', answer: 'Open Equipments and select Download config file in the page header. It saves one config file for the whole plant, which you can upload again to set the plant up on another system.' },
    { question: 'How do I export sensor readings?', answer: 'Open Equipments, select a PLC, then select Download CSV in the page header. The file has every stored reading of that PLC\'s sensors.' },
    { question: 'Where can I see problems with my equipment?', answer: 'The Overview page shows the alerts from the last 24 hours. The Alerts page lists all current alerts, with the most serious first.' },
    { question: 'Can I use Arcade on my phone?', answer: 'A mobile application is planned alongside the web application, so you can follow your plant from a phone.' },
  ];

  A.components.AppShell.mount();
  document.getElementById('screen').innerHTML = A.components.PageHeading({ title: 'Help & support', subtitle: 'Answers to common questions about Arcade.' })
    + '<section class="acc-list" aria-label="Frequently asked questions">'
    + FAQS.map((f) => A.components.AccordionCard({ title: esc(f.question), children: `<p class="faq-answer">${esc(f.answer)}</p>` })).join('')
    + '</section>';
})();
