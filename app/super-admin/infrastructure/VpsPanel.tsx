'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api/client';
import styles from './vps.module.css';

type Reading = number | null;
type Host = {
  name: string; at: string; os: string | null; demo: boolean;
  cores: Reading; uptime: Reading; cpu: Reading; ram: Reading; disk: Reading;
  memory: Reading; storage: Reading; temp: Reading; rx: Reading; tx: Reading;
};
const format = (n: Reading, unit: string, scale = 1) =>
  n == null ? 'N/A' : Number((n / scale).toFixed(1)) + unit;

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
    <footer>
      <div>Uptime <b>{host.uptime == null ? 'N/A' : Math.floor(host.uptime/86400)+'d '+Math.floor(host.uptime/3600%24)+'h '+Math.floor(host.uptime/60%60)+'m'}</b></div>
      <div>CPU temperature <b>{format(host.temp,' °C')}</b></div>
      <div>Download <b>{format(host.rx,' KiB/s',1024)}</b></div>
      <div>Upload <b>{format(host.tx,' KiB/s',1024)}</b></div>
    </footer>
  </section>;
}
