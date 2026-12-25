'use client';

import { useState } from 'react';
import { BookOpenCheck, ClipboardList, Layers, RefreshCw, Timer, Plus, Download } from 'lucide-react';
import { Badge, Button, Card, Tabs } from '@/components/ui';
import {
  download,
  message,
  save,
  type Overview,
  type Page,
  type Run,
  type SmokeCase,
  type Suite,
} from '@/lib/api/smokeTests';
import { Editors, type Editor } from './Editors';
import { RunDetail } from './RunDetail';
import { FilterBar, label, Metrics, Notice, Pager, staffName, useRemote, when, type Filters } from './Shared';

const tabs = ['Dashboard', 'Checklist', 'Suites', 'Run Tests', 'History', 'Failed Tests', 'Reports'].map(
  (label) => ({ id: label, label }),
);

export function SmokeTests() {
  const [revision, setRevision] = useState(0);
  const [catalogVersion, setCatalogVersion] = useState(0);
  const [tab, setTab] = useState('Dashboard');
  const [runId, setRunId] = useState<number>();
  const [editor, edit] = useState<Editor>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [selection, select] = useState<number[]>([]);
  const [suite, setSuite] = useState<Suite>();
  const [filters, setFilters] = useState<Filters>({});
  const [page, setPage] = useState(1);
  const catalog = useRemote<{ data: Overview }>('overview', catalogVersion);
  const meta = catalog.value?.data;
  const kind = tab === 'Checklist' ? 'cases' : tab === 'Suites' ? 'suites' : 'runs';
  const dashboard = tab === 'Dashboard';
  const failed = tab === 'Failed Tests';
  const params = new URLSearchParams({ ...filters, page: String(page), per_page: dashboard ? '5' : '15' });
  if (failed) params.set('status', 'failed');
  if (tab === 'Run Tests') params.set('open', '1');
  const list = useRemote<Page<SmokeCase | Suite | Run>>(runId ? null : kind + '?' + params, revision);
  function refresh() {
    setRevision((v) => v + 1);
    setError(undefined);
  }
  function reload() {
    refresh();
    setCatalogVersion((v) => v + 1);
  }
  function navigate(name: string) {
    if (runId) reload();
    setRunId(undefined);
    setTab(name);
    setPage(1);
    setFilters({});
    setError(undefined);
  }
  function open(id: number) {
    setError(undefined);
    setRunId(id);
  }
  function close() {
    if (!busy) {
      edit(undefined);
      setError(undefined);
    }
  }
  function toggle(id: number) {
    select((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  }
  function clear() {
    select([]);
    setSuite(undefined);
  }
  async function act(task: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError(undefined);
    try {
      await task();
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }
  if (!meta)
    return (
      <div className="p-6 space-y-3">
        {catalog.error ? (
          <>
            <Notice error={catalog.error} />
            <Button onClick={reload}>Retry</Button>
          </>
        ) : (
          <p role="status">Loading smoke tests…</p>
        )}
      </div>
    );
  const manage = meta.abilities.includes('manage');
  const execute = meta.abilities.includes('execute');
  function showEditor(next: Editor) {
    setError(undefined);
    edit(next);
  }
  function done(id?: number) {
    edit(undefined);
    reload();
    if (id) {
      clear();
      navigate('Run Tests');
      open(id);
    } else if (editor?.kind === 'suite') {
      clear();
      navigate('Suites');
    }
  }
  const dashboardStats = [
    { title: 'Active cases', value: meta.cases, icon: ClipboardList, go: 'Checklist' },
    { title: 'Suites', value: meta.suites, icon: Layers, go: 'Suites' },
    { title: 'Open runs', value: meta.open, icon: Timer, go: 'Run Tests' },
    { title: 'All runs', value: meta.runs, icon: BookOpenCheck, go: 'History' },
  ];
  return (
    <div className="max-w-screen-2xl mx-auto p-3 md:p-6 space-y-5">
      <header className="flex flex-wrap gap-3 items-center justify-between">
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-brand">Testing &amp; Quality</p>
          <h1 className="text-2xl font-black tracking-tight text-slate-900">Smoke Tests</h1>
          <p className="text-xs text-slate-500 mt-1">Manual release checks · Readiness reports only</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={runId ? refresh : reload}
            iconLeft={<RefreshCw size={14} />}
          >
            Refresh
          </Button>
          {kind === 'cases' && manage && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => showEditor({ kind: 'case' })}
              iconLeft={<Plus size={14} />}
            >
              New case
            </Button>
          )}
          {kind === 'suites' && manage && (
            <Button
              size="sm"
              onClick={() => {
                clear();
                navigate('Checklist');
              }}
            >
              Select cases for a suite
            </Button>
          )}
          {kind === 'runs' && !runId && execute && (
            <Button size="sm" onClick={() => navigate('Checklist')} iconLeft={<Plus size={14} />}>
              New run
            </Button>
          )}
        </div>
      </header>
      <Tabs tabs={tabs} activeTab={tab} variant="underline" onChange={navigate} />
      {!editor && error && (
        <div className="sticky top-0 z-10">
          <Notice error={error} />
        </div>
      )}
      {runId ? (
        <RunDetail
          key={runId}
          id={runId}
          open={open}
          back={() => {
            setRunId(undefined);
            reload();
          }}
          revision={revision}
          meta={meta}
          edit={showEditor}
          busy={busy}
          act={act}
          refresh={refresh}
          failed={failed}
          report={tab === 'Reports'}
        />
      ) : (
        <>
          {dashboard && (
            <>
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
                {dashboardStats.map(({ title, value, icon: Icon, go }) => (
                  <button
                    key={title}
                    onClick={() => navigate(go)}
                    className="bg-white rounded-2xl p-4 sm:p-5 text-left border border-slate-200 shadow-xs hover:border-brand cursor-pointer"
                  >
                    <span className="flex justify-between text-xs font-bold text-slate-500">
                      {title}
                      <Icon size={18} className="text-brand" />
                    </span>
                    <span className="text-3xl font-black tracking-tight">{value}</span>
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap justify-between items-center gap-3">
                <h2 className="text-lg font-bold">Recent runs</h2>
                <Button size="sm" variant="ghost" onClick={() => navigate('History')}>
                  View history
                </Button>
              </div>
            </>
          )}
          {kind === 'cases' && (
            <Card className="flex flex-wrap items-center gap-2 p-3 bg-white">
              <strong className="text-sm mr-auto">
                {suite ? 'Editing ' + suite.name + ' · ' : ''}
                {selection.length} selected
              </strong>
              {selection.length > 0 && (
                <Button size="sm" variant="ghost" onClick={clear}>
                  Clear selection
                </Button>
              )}
              {manage && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!selection.length}
                  onClick={() => showEditor({ kind: 'suite', record: suite, ids: selection })}
                >
                  {suite ? 'Update suite' : 'Save as suite'}
                </Button>
              )}
              {execute && (
                <Button
                  size="sm"
                  disabled={!selection.length}
                  onClick={() => showEditor({ kind: 'run', ids: selection })}
                >
                  Run selected
                </Button>
              )}
            </Card>
          )}
          {tab === 'Run Tests' && (
            <p className="text-sm">
              Resume an open run or start one from the{' '}
              <button className="font-bold text-brand" onClick={() => navigate('Checklist')}>
                Checklist
              </button>{' '}
              or{' '}
              <button className="font-bold text-brand" onClick={() => navigate('Suites')}>
                Suites
              </button>
              .
            </p>
          )}
          {failed && (
            <p className="text-sm">
              Runs with a failed latest attempt. Open a run to review failed cases and start a retest.
            </p>
          )}
          {!dashboard && (
            <FilterBar
              key={tab + JSON.stringify(filters)}
              kind={failed ? 'failed' : kind}
              filters={filters}
              apply={(next) => {
                setFilters(next);
                setPage(1);
              }}
              meta={meta}
            />
          )}
          <Notice error={list.error} />
          {!list.value && !list.error && <p role="status">Loading…</p>}
          {list.value && (
            <>
              {!list.value.data.length ? (
                <Card className="p-8 text-center text-sm bg-white">
                  <h3 className="font-bold">{dashboard ? 'No runs yet' : 'No matching ' + kind}</h3>
                  <p className="mt-2 text-slate-500">
                    {dashboard
                      ? 'Select cases in Checklist or open a suite to start your first manual run.'
                      : 'Try another filter or return to Checklist.'}
                  </p>
                </Card>
              ) : (
                <Card className="divide-y divide-slate-200 bg-white">
                  {list.value.data.map((row) => {
                    if ('code' in row)
                      return (
                        <div className="flex items-start gap-3 p-4 hover:bg-slate-50" key={row.id}>
                          {(manage || execute) && (
                            <input
                              aria-label={'Select ' + row.code}
                              checked={selection.includes(row.id)}
                              type="checkbox"
                              onChange={() => toggle(row.id)}
                              className="accent-brand h-4 w-4 mt-1 shrink-0"
                            />
                          )}
                          <details className="flex-1 min-w-0 break-words text-sm">
                            <summary className="cursor-pointer">
                              <span className="text-xs font-semibold text-slate-500">
                                {row.code} · {row.module} · {row.environments.join(', ')}{' '}
                              </span>
                              <Badge variant={row.priority === 'P0' ? 'warning' : 'neutral'}>
                                {row.priority}
                              </Badge>
                              <strong className="block mt-1">{row.title}</strong>
                            </summary>
                            <div className="space-y-2 pt-3 whitespace-pre-wrap">
                              <p>{row.prerequisites}</p>
                              <ol className="list-decimal pl-5">
                                {row.steps.map((step, i) => (
                                  <li key={i}>{step}</li>
                                ))}
                              </ol>
                              <p>
                                <b>Expected result</b> · {row.expected_result}
                              </p>
                              <p>
                                <b>Cleanup</b> · {row.cleanup}
                              </p>
                            </div>
                          </details>
                          {manage && (
                            <div className="flex flex-wrap gap-1 max-sm:flex-col">
                              <Button
                                size="xs"
                                variant="outline"
                                onClick={() => showEditor({ kind: 'case', record: row })}
                              >
                                Edit
                              </Button>
                              <Button
                                size="xs"
                                variant="ghost"
                                onClick={() => {
                                  if (
                                    window.confirm(
                                      'Archive ' + row.code + ' and exclude it from future suites?',
                                    )
                                  )
                                    act(async () => {
                                      await save('cases/' + row.id, { version: row.version }, 'DELETE');
                                      select((prev) => prev.filter((i) => i !== row.id));
                                      reload();
                                    });
                                }}
                              >
                                Archive
                              </Button>
                            </div>
                          )}
                        </div>
                      );
                    if ('case_ids' in row)
                      return (
                        <div key={row.id} className="p-4 flex flex-wrap gap-2 items-center">
                          <div className="mr-auto">
                            <strong className="text-sm">{row.name}</strong>
                            <p className="text-xs text-slate-500">{row.case_ids.length} active cases</p>
                          </div>
                          {manage && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                select(row.case_ids);
                                setSuite(row);
                                navigate('Checklist');
                              }}
                            >
                              Edit suite
                            </Button>
                          )}
                          {execute && (
                            <Button
                              size="sm"
                              disabled={!row.case_ids.length}
                              onClick={() => showEditor({ kind: 'run', suite: row })}
                            >
                              Run suite
                            </Button>
                          )}
                        </div>
                      );
                    return (
                      <div
                        key={row.id}
                        className="flex gap-4 flex-wrap justify-between items-center p-4 sm:p-5"
                      >
                        <div className="space-y-2 flex-1 min-w-48">
                          <div className="flex flex-wrap items-center gap-2">
                            <strong className="text-sm break-all">
                              #{row.id} · {row.suite_name || row.branch}
                            </strong>
                            <Badge>{label(row.environment)}</Badge>
                            <Badge variant={row.finalized_at ? 'neutral' : 'info'}>
                              {row.finalized_at ? 'Finalized' : 'Open'}
                            </Badge>
                            {row.parent_id && <span className="text-xs">Follows #{row.parent_id}</span>}
                          </div>
                          <p className="text-xs text-slate-500 break-all">
                            {row.branch} · {row.commit_sha.slice(0, 10)} · {staffName(meta, row.tester_id)} ·{' '}
                            {when(row.started_at)}
                          </p>
                          <Metrics run={row} compact={tab !== 'Reports'} />
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {tab === 'Reports' && meta.abilities.includes('export') && (
                            <Button
                              size="sm"
                              variant="outline"
                              iconLeft={<Download size={14} />}
                              onClick={() =>
                                act(() =>
                                  download('runs/' + row.id + '/export', 'smoke-run-' + row.id + '.csv'),
                                )
                              }
                            >
                              CSV
                            </Button>
                          )}
                          <Button size="sm" variant="outline" onClick={() => open(row.id)}>
                            {failed ? 'Review failures' : tab === 'Reports' ? 'View report' : 'Open run'}
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </Card>
              )}
              {!dashboard && <Pager meta={list.value.meta} onChange={setPage} />}
            </>
          )}
        </>
      )}
      {editor && (
        <Editors editor={editor} meta={meta} close={close} busy={busy} act={act} done={done} error={error} />
      )}
    </div>
  );
}
