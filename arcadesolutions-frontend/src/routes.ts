/** Single source of truth for application URLs. Pages and the sidebar refer to these, never to string literals. */
export const paths = {
  signIn: '/sign-in',
  signUp: '/sign-up',
  overview: '/overview',
  sites: '/sites',
  equipment: '/equipment',
  alerts: '/alerts',
  files: '/files',
  /** Old URL, redirects to files. */
  reportsLegacy: '/reports',
  help: '/help',
  settings: '/settings',
  profile: '/profile',
  subscription: '/subscription',
} as const;

/** Page label (as used by the sidebar, spotlight and help links) to its URL. */
export const pathByLabel: Record<string, string> = {
  Overview: paths.overview,
  Sites: paths.sites,
  Equipment: paths.equipment,
  Alerts: paths.alerts,
  Files: paths.files,
  'Help & support': paths.help,
  Settings: paths.settings,
  Profile: paths.profile,
  Subscription: paths.subscription,
};

/** The page label whose URL contains `pathname`; falls back to Overview. */
export function labelForPath(pathname: string): string {
  const match = Object.entries(pathByLabel).find(([, path]) => pathname === path || pathname.startsWith(`${path}/`));
  return match ? match[0] : 'Overview';
}

/** Detail pages: /sites/<site>, /sites/<site>/plcs/<plc>, /sites/<site>/plcs/<plc>/sensors/<sensor>. */
export const detailRoutes = {
  site: `${paths.sites}/:siteId`,
  plc: `${paths.sites}/:siteId/plcs/:plcId`,
  sensor: `${paths.sites}/:siteId/plcs/:plcId/sensors/:sensorId`,
} as const;
export const sitePath = (siteId: string) => `${paths.sites}/${encodeURIComponent(siteId)}`;
export const plcPath = (siteId: string, plcId: string) => `${sitePath(siteId)}/plcs/${encodeURIComponent(plcId)}`;
export const sensorPath = (siteId: string, plcId: string, sensorId: string) => `${plcPath(siteId, plcId)}/sensors/${encodeURIComponent(sensorId)}`;
