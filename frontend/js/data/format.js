/* Display formatting: timestamps, chart labels, values. */
(function () {
  const A = window.Arcade;

  const DASH = '—';

  const dateTime = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
  const timeOnly = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit', hour12: false });
  const dayTime = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false });

  /** Local-time timestamp, or an em dash when there is none. */
  const formatTimestamp = (iso) => (iso ? dateTime.format(new Date(iso)) : DASH);
  const formatChartLabel = (iso, spansDays) => (spansDays ? dayTime : timeOnly).format(new Date(iso));

  const formatValue = (value) => (value === null || value === undefined ? DASH : String(Math.round(value * 100) / 100));

  const isLive = (s) => s === 'connected';

  A.data.format = { DASH, formatTimestamp, formatChartLabel, formatValue, isLive };
})();
