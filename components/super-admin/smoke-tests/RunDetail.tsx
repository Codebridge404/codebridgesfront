import { useState } from 'react';
import { ArrowLeft, Download, Paperclip, RotateCcw } from 'lucide-react';
import { Button, Card, Input, Select } from '@/components/ui';
import {
  download,
  save,
  type Attempt,
  type Detail,
  type Item,
  type Overview,
  type Status,
} from '@/lib/api/smokeTests';
import {
  area,
  field,
  FilterBar,
  label,
  Metrics,
  Notice,
  staffName,
  State,
  useRemote,
  when,
  type Action,
  type Filters,
} from './Shared';
import type { Editor } from './Editors';

type Props = {
  meta: Overview;
  act: Action;
  busy: boolean;
  revision: number;
  id: number;
  open: (id: number) => void;
  back: () => void;
  edit: (editor: Editor) => void;
  refresh: () => void;
  failed: boolean;
  report: boolean;
};
type ItemProps = Pick<Props, 'meta' | 'busy' | 'act' | 'refresh'> & {
  item: Item;
  run: Detail;
  readonly: boolean;
  onRetest: () => void;
};
const latest = (item: Item) => item.attempts[item.attempts.length - 1];

function History({ attempt: a, meta, act }: { attempt: Attempt; meta: Overview; act: Action }) {
  return (
    <div className="space-y-2 border-t border-slate-200 py-3 text-sm break-words">
      <div className="flex items-center flex-wrap gap-2">
        <strong>Attempt {a.attempt}</strong>
        <State value={a.status} />
        <span className="text-xs text-slate-500">
          {a.recorded_by && staffName(meta, a.recorded_by) + ' · '}
          {when(a.updated_at)}
        </span>
      </div>
      {a.actual_result && <p className="whitespace-pre-wrap">{a.actual_result}</p>}
      {a.reason && <p className="whitespace-pre-wrap">Reason · {a.reason}</p>}
      <div className="flex flex-wrap gap-3 text-xs text-slate-500">
        <span>Developer · {staffName(meta, a.assignee_id)}</span>
        {a.bug_reference && <span>Bug · {a.bug_reference}</span>}
        {a.trace_id && (
          <a
            className="text-brand underline"
            href={'/super-admin/infrastructure/requests?search=' + encodeURIComponent(a.trace_id)}
            target="_blank"
            rel="noopener noreferrer"
          >
            View request · {a.trace_id}
          </a>
        )}
      </div>
      {a.comments.map((c) => (
        <div className="rounded-lg bg-slate-50 p-3" key={c.id}>
          <p className="text-xs text-slate-500">
            {staffName(meta, c.user_id)} · {when(c.created_at)}
          </p>
          <p className="mt-1 whitespace-pre-wrap">{c.body}</p>
        </div>
      ))}
      {a.attachments.map((file) => (
        <Button
          key={file.id}
          size="sm"
          variant="outline"
          iconLeft={<Paperclip size={14} />}
          onClick={() => act(() => download('attachments/' + file.id, 'screenshot-' + file.id + '.webp'))}
        >
          Screenshot #{file.id} · {staffName(meta, file.user_id)}
        </Button>
      ))}
    </div>
  );
}

function CaseResult({ item, run, meta, act, busy, refresh, readonly, onRetest }: ItemProps) {
  const a = latest(item);
  const s = item.snapshot;
  const canExecute = !readonly && meta.abilities.includes('execute');
  const canAssign = !readonly && meta.abilities.includes('assign');
  const canRecord = canExecute && ['pending', 'in_progress', 'retest'].includes(a.status);
  const canRetry = canExecute && ['blocked', 'failed', 'skipped'].includes(a.status);
  const [status, setStatus] = useState<Status>(a.status);
  const [dirty, setDirty] = useState(false);
  const path = 'runs/' + run.id + '/items/' + item.id;
  const result = 'results/' + a.id;
  const version = item.version;
  function submit(path: string, data: object, method = 'POST') {
    act(async () => {
      await save(path, data, method);
      if (path.endsWith('/attempts')) onRetest();
      refresh();
    });
  }
  return (
    <Card className="bg-white p-4 sm:p-5 space-y-4 min-w-0 break-words">
      <div className="flex items-center gap-2 flex-wrap text-xs font-semibold text-slate-500">
        <span>
          {item.code} · {item.module} · {item.priority}
        </span>
        <State value={a.status} />
      </div>
      <h3 className="text-lg font-bold">{item.title}</h3>
      <div className="grid xl:grid-cols-2 gap-5">
        <div className="space-y-4 text-sm text-slate-700 whitespace-pre-wrap">
          <div>
            <h4 className="font-bold mb-1">Prerequisites</h4>
            {s.prerequisites}
          </div>
          <div>
            <h4 className="font-bold mb-1">Steps</h4>
            <ol className="space-y-2 list-decimal pl-5 marker:text-brand marker:font-bold">
              {s.steps.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          </div>
          <div className="rounded-xl bg-emerald-50 p-3 text-emerald-900">
            <h4 className="font-bold mb-1">Expected result</h4>
            {s.expected_result}
          </div>
          <div>
            <h4 className="font-bold mb-1">Cleanup</h4>
            {s.cleanup}
          </div>
        </div>
        <div className="space-y-4">
          {canExecute || canAssign ? (
            <form
              className="space-y-3"
              onChange={() => setDirty(true)}
              onSubmit={(e) => {
                e.preventDefault();
                const input = new FormData(e.currentTarget);
                const body: Record<string, unknown> = { version };
                if (canRecord && status !== a.status) body.status = status;
                for (const key of [
                  'actual_result',
                  'reason',
                  'bug_reference',
                  'trace_id',
                  'assignee_id',
                ] as const) {
                  if (!input.has(key)) continue;
                  const value = String(input.get(key)).trim() || null;
                  if (value !== (a[key]?.toString() || null)) body[key] = value;
                }
                submit(path, body, 'PATCH');
              }}
            >
              <h4 className="font-bold text-sm">Attempt {a.attempt}</h4>
              {canRecord ? (
                <>
                  <Select label="Result" value={status} onChange={(e) => setStatus(e.target.value as Status)}>
                    {[...new Set([a.status, 'in_progress', 'passed', 'failed', 'blocked', 'skipped'])].map(
                      (v) => (
                        <option value={v} key={v}>
                          {label(v)}
                        </option>
                      ),
                    )}
                  </Select>
                  <label className={field}>
                    Actual result
                    <textarea
                      name="actual_result"
                      maxLength={4000}
                      rows={4}
                      className={area}
                      defaultValue={a.actual_result ?? ''}
                      required={['passed', 'failed'].includes(status)}
                      placeholder="Record what you observed"
                    />
                  </label>
                  <label className={field}>
                    Reason for blocking or skipping
                    <textarea
                      className={area}
                      name="reason"
                      rows={2}
                      maxLength={2000}
                      defaultValue={a.reason ?? ''}
                      required={['blocked', 'skipped'].includes(status)}
                    />
                  </label>
                </>
              ) : (
                <p className="text-sm whitespace-pre-wrap">{a.actual_result || a.reason}</p>
              )}
              {canExecute && (
                <div className="grid sm:grid-cols-2 gap-2">
                  <Input
                    label="Bug reference"
                    name="bug_reference"
                    maxLength={80}
                    placeholder="QA-123"
                    defaultValue={a.bug_reference ?? ''}
                  />
                  <Input
                    label="Request or trace ID"
                    name="trace_id"
                    maxLength={64}
                    defaultValue={a.trace_id ?? ''}
                  />
                </div>
              )}
              {canAssign && (
                <Select label="Developer" name="assignee_id" defaultValue={a.assignee_id ?? ''}>
                  <option value="">Unassigned</option>
                  {meta.staff.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </Select>
              )}
              <p className="text-xs text-slate-500">
                Remove credentials and personal data from notes and images. Save each change before adding
                evidence.
              </p>
              <div className="flex gap-2 flex-wrap">
                <Button type="submit" disabled={!dirty || busy}>
                  {canRecord ? 'Save result' : 'Save changes'}
                </Button>
                {canRetry && (
                  <Button
                    variant="outline"
                    disabled={dirty || busy}
                    iconLeft={<RotateCcw size={14} />}
                    onClick={() => submit(path + '/attempts', { version })}
                  >
                    Start retest
                  </Button>
                )}
              </div>
            </form>
          ) : (
            <History meta={meta} act={act} attempt={a} />
          )}
        </div>
      </div>
      {canExecute && (
        <fieldset className="space-y-3 border-t border-slate-200 pt-4" disabled={busy || dirty}>
          <form
            className="flex gap-2 items-end"
            onSubmit={(e) => {
              e.preventDefault();
              submit(result + '/comments', { version, body: new FormData(e.currentTarget).get('body') });
            }}
          >
            <Input label="Comment" name="body" required maxLength={2000} />
            <Button type="submit" variant="outline">
              Add
            </Button>
          </form>
          <form
            className="flex items-center flex-wrap gap-3 text-xs"
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              data.set('version', String(version));
              submit(result + '/attachments', data);
            }}
          >
            <label className={field}>
              Screenshot · PNG or JPEG up to 4 MB
              <input
                type="file"
                name="screenshot"
                required
                accept="image/png,image/jpeg"
                className="block mt-2 max-w-full file:mr-2 file:bg-slate-100 file:px-3 file:py-2 file:rounded-lg"
              />
            </label>
            <label>
              <input type="checkbox" required name="reviewed" className="accent-brand" /> I masked secrets and
              personal data.
            </label>
            <Button type="submit" size="sm" variant="outline">
              Attach
            </Button>
          </form>
        </fieldset>
      )}
      <div>
        {[...item.attempts]
          .reverse()
          .filter((row) => canExecute || canAssign || row.id !== a.id)
          .map((row) => (
            <History key={row.id} meta={meta} act={act} attempt={row} />
          ))}
      </div>
    </Card>
  );
}

export function RunDetail(props: Props) {
  const { id, meta, revision, refresh, edit, busy, act, report } = props;
  const { value, error } = useRemote<{ data: Detail }>('runs/' + id, revision);
  const [active, setActive] = useState<number>();
  const [filters, apply] = useState<Filters>(props.failed ? { status: 'failed' } : {});
  const run = value?.data;
  if (!run)
    return (
      <>
        <Button variant="outline" onClick={props.back}>
          Back
        </Button>
        {error ? <Notice error={error} /> : <p role="status">Loading run…</p>}
      </>
    );
  const readonly = !!run.finalized_at || report;
  const filtered = run.items.filter((item) => {
    const a = latest(item);
    return (
      (!filters.status || filters.status === a.status) &&
      (!filters.priority || filters.priority === item.priority) &&
      (!filters.assignee_id || Number(filters.assignee_id) === a.assignee_id) &&
      (!filters.module || filters.module === item.module) &&
      (!filters.search ||
        (item.code + ' ' + item.title + ' ' + item.module)
          .toLowerCase()
          .includes(filters.search.toLowerCase()))
    );
  });
  const item = filtered.find((i) => i.id === active) ?? filtered[0];
  return (
    <div className="space-y-4">
      <div className="flex gap-2 flex-wrap">
        <Button variant="ghost" size="sm" onClick={props.back} iconLeft={<ArrowLeft size={14} />}>
          Back to list
        </Button>
        {run.parent_id && (
          <Button variant="outline" size="sm" onClick={() => props.open(run.parent_id!)}>
            Original #{run.parent_id}
          </Button>
        )}
        {meta.abilities.includes('export') && (
          <Button
            variant="outline"
            size="sm"
            iconLeft={<Download size={14} />}
            onClick={() => act(() => download('runs/' + id + '/export', 'smoke-run-' + id + '.csv'))}
          >
            Export CSV
          </Button>
        )}
        {!report && meta.abilities.includes('execute') && (
          <>
            <Button
              size="sm"
              variant="outline"
              onClick={() => edit({ kind: 'run', ids: run.items.map((i) => i.case_id), parent: run })}
            >
              Follow-up run
            </Button>
            {!readonly && (
              <Button
                size="sm"
                disabled={busy || !run.summary.complete}
                onClick={() => {
                  if (
                    window.confirm(
                      'Finalize this run as ' +
                        run.summary.readiness +
                        '? All attempts will become read-only.',
                    )
                  )
                    act(async () => {
                      await save('runs/' + id + '/finalize', { version: run.version });
                      refresh();
                    });
                }}
              >
                Finalize run
              </Button>
            )}
          </>
        )}
      </div>
      <Card className="bg-white space-y-3 p-4">
        <h2 className="text-lg font-bold break-all">
          Run #{id} · {run.suite_name ?? 'Selected cases'} · {label(run.environment)}{' '}
          {readonly && '· Read-only'}
        </h2>
        <p className="text-xs text-slate-500 break-all">
          {run.branch} · {run.commit_sha} · Tester {staffName(meta, run.tester_id)} · Created by{' '}
          {staffName(meta, run.creator_id)} · {when(run.started_at)}{' '}
          {run.finalized_at &&
            ' · Finalized by ' + staffName(meta, run.finalized_by) + ' · ' + when(run.finalized_at)}
        </p>
        <Metrics run={run} />
      </Card>
      <FilterBar key={JSON.stringify(filters)} kind="items" filters={filters} apply={apply} meta={meta} />
      <div className="grid gap-4 lg:grid-cols-[15rem_1fr] items-start">
        <Card className="bg-white divide-y divide-slate-100 max-h-64 lg:max-h-[70vh] overflow-y-auto">
          {filtered.map((i) => (
            <button
              key={i.id}
              type="button"
              onClick={() => setActive(i.id)}
              aria-pressed={item.id === i.id}
              className={
                'block text-left w-full p-3 space-y-1.5 hover:bg-slate-50 cursor-pointer ' +
                (item.id === i.id ? 'bg-brand-subtle border-l-4 border-brand' : '')
              }
            >
              <span className="flex gap-2 items-center justify-between text-[11px] font-bold">
                {i.code} · {i.priority}
                <State value={latest(i).status} />
              </span>
              <span className="text-sm block break-words">{i.title}</span>
            </button>
          ))}
          {!item && <p className="p-4 text-sm">No matching cases. Clear filters to see all attempts.</p>}
        </Card>
        {item && (
          <CaseResult
            key={item.id + '-' + item.version}
            {...props}
            item={item}
            run={run}
            readonly={readonly}
            onRetest={() => {
              setActive(item.id);
              apply({});
            }}
          />
        )}
      </div>
    </div>
  );
}
