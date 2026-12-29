'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api/client';
import styles from './vps.module.css';

type Reading = number | null;
type Host = {
  name: string; at: string; os: string | null; demo: boolean;
  cores: Reading; uptime: Reading; cpu: Reading; ram: Reading; disk: Reading;
  memory: Reading; storage: Reading; temp: Reading; rx: Reading; tx: Reading;
  rx_display?: string | null; tx_display?: string | null;
};
const format = (n: Reading, unit: string, scale = 1) =>
  n == null ? 'N/A' : Number((n / scale).toFixed(1)) + unit;
const formatSpeed = (bytesPerSec: Reading, serverDisplay?: string | null) => {
  if (serverDisplay) return serverDisplay;
  if (bytesPerSec == null || !Number.isFinite(bytesPerSec) || bytesPerSec < 0) return 'N/A';
  if (bytesPerSec >= 1048576) return (bytesPerSec / 1048576).toFixed(2) + ' MB/s';
  return (bytesPerSec / 1024).toFixed(2) + ' KB/s';
};

export default function VpsPanel() {
  const [samples, setSamples] = useState<Host[]>([]);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let closed = false;
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      if (closed) return;
      if (!document.hidden) {
        try {
          const host: Host = await apiFetch('/super-admin/infrastructure/server');
          if (closed) return;
          if (!host?.name || !host.at) throw new Error('Missing host');
          setSamples(old => {
            const last = old.at(-1);
            if (!last || last.name !== host.name || last.demo !== host.demo) return [host];
            return last.at === host.at ? old : [...old.slice(-39), host];
          });
          setError('');
        } catch (e) {
          if (closed) return;
          setSamples([]);
          const status = (e as {status?: number})?.status;
          if (status === 401 || status === 403) {
            setError('VPS access denied. Check your administrator permissions.');
            return;
          }
          setError('Host readings unavailable. Check Prometheus and Node Exporter.');
        }
      }
      if (!closed) timer = setTimeout(poll, 15000);
    }
    void poll();
    return () => { closed = true; clearTimeout(timer); };
  }, [retry]);
  const host = samples.at(-1);
  if (!host) return <section className={styles.panel} role="status">
    {error || 'Loading VPS readings…'}
    {error && <button onClick={() => {setError(''); setRetry(n => n + 1);}}>Retry</button>}
  </section>;
  const cards = [
    ['cpu','CPU',format(host.cores,' vCPU')],
    ['ram','Memory',format(host.memory,' GiB total',2**30)],
    ['disk','Root disk',format(host.storage,' GiB total',2**30)]
  ] as const;
  const networkCards = [
    ['rx', 'Download (eth0 RX)', host.rx_display, styles.netRx],
    ['tx', 'Upload (eth0 TX)', host.tx_display, styles.netTx],
  ] as const;
  return <section className={styles.panel} aria-label="VPS monitoring">
    <header>
      <div>
        <small>INFRASTRUCTURE / VPS</small>
        <h2>{host.name}</h2>
        <div className={styles.osLine}>{host.os ?? 'OS unavailable'}</div>
      </div>
      <div className={styles.statusBox}>
        <strong className={`${styles.statusPill} ${host.demo ? styles.demo : ''}`}>
          <span className={styles.pulseDot} aria-hidden="true" />
          {host.demo ? 'Demo data' : 'Live readings'}
        </strong>
        <p>Sampled {new Date(host.at).toLocaleTimeString()} · 15s refresh</p>
      </div>
    </header>
    <div className={styles.cards}>
      {cards.map(([key,title,detail]) => {
        const value = host[key];
        const pct = value == null ? 0 : Math.min(100, Math.max(0, value));
        return <article key={key}>
          <div><div className={styles.cardTitle}>{title}</div><span>{detail}</span></div>
          <b>{format(value,'%')}</b>
          <div className={styles.progressTrack} aria-hidden="true">
            <div className={styles.progressFill} style={{ width: `${pct}%` }} />
          </div>
          <svg viewBox="0 0 312 54" role="img" aria-label={title+' usage, last '+samples.length+' samples'}>
            {[4,27,50].map(y=><path key={y} d={'M0 '+y+' H312'} stroke="rgba(148,163,184,0.22)" strokeDasharray="3 4"/>)}
            {samples.map((s,i) => {
              const n = s[key];
              return n == null ? null : <rect className={styles.bar} key={s.at} x={i*7.8} y={50-n*.46}
                width="5.5" height={Math.max(1,n*.46)} rx="2" fill={n>=90?'#ffb269':'currentColor'}>
                <title>{new Date(s.at).toLocaleTimeString()} · {format(n,'%')}</title></rect>;
            })}
          </svg>
        </article>;
      })}
    </div>
    <div className={styles.netCards}>
      {networkCards.map(([key, title, serverDisplay, accentClass]) => {
        const current = host[key];
        const validValues = samples
          .map((s) => s[key])
          .filter((v): v is number => v != null && Number.isFinite(v) && v >= 0);
        const maxVal = validValues.length > 0 ? Math.max(...validValues, 1) : 1;
        const peakDisplay = validValues.length > 0 ? formatSpeed(Math.max(...validValues)) : 'N/A';
        return <article key={key} className={accentClass}>
          <div>
            <div className={styles.cardTitle}>{title}</div>
            <span>Peak {peakDisplay}</span>
          </div>
          <b>{formatSpeed(current, serverDisplay)}</b>
          <svg viewBox="0 0 312 54" role="img" aria-label={title + ' history, last ' + samples.length + ' samples'}>
            {[4, 27, 50].map((y) => (
              <path key={y} d={'M0 ' + y + ' H312'} stroke="rgba(148,163,184,0.22)" strokeDasharray="3 4" />
            ))}
            {samples.map((s, i) => {
              const n = s[key];
              if (n == null || n < 0) return null;
              const h = Math.max(2, (n / maxVal) * 46);
              return (
                <rect
                  className={styles.bar}
                  key={s.at}
                  x={i * 7.8}
                  y={50 - h}
                  width="5.5"
                  height={h}
                  rx="2"
                  fill="currentColor"
                >
                  <title>{new Date(s.at).toLocaleTimeString()} · {formatSpeed(n)}</title>
                </rect>
              );
            })}
          </svg>
        </article>;
      })}
    </div>
    <footer>
      <div>Uptime <b>{host.uptime == null ? 'N/A' : Math.floor(host.uptime/86400)+'d '+Math.floor(host.uptime/3600%24)+'h '+Math.floor(host.uptime/60%60)+'m'}</b></div>
      <div>CPU temperature <b>{format(host.temp,' °C')}</b></div>
      <div>Download <b>{formatSpeed(host.rx, host.rx_display)}</b></div>
      <div>Upload <b>{formatSpeed(host.tx, host.tx_display)}</b></div>
    </footer>
  </section>;
}
