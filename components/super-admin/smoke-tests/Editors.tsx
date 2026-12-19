import { useState, type ReactNode } from 'react';
import { Button, Input, Modal, Select } from '@/components/ui';
import { save, type Overview, type Run, type SmokeCase, type Suite } from '@/lib/api/smokeTests';
import { area, field, label, Notice, type Action } from './Shared';

export type Editor =
  | { kind: 'case'; record?: SmokeCase }
  | { kind: 'suite'; ids: number[]; record?: Suite }
  | { kind: 'run'; ids?: number[]; suite?: Suite; parent?: Run };

type Props = {
  editor: Editor;
  meta: Overview;
  close: () => void;
  act: Action;
  busy: boolean;
  error?: string;
  done: (id?: number) => void;
};

export function Editors({ editor, meta, close, act, busy, error, done }: Props) {
  const [submission] = useState(() => crypto.randomUUID());
  let heading: string;
  let fields: ReactNode;
  let submit: (data: FormData) => Promise<void>;
  if (editor.kind === 'case') {
    const c = editor.record;
    heading = c ? 'Edit ' + c.code : 'New test case';
    fields = (
      <>
        <div className="grid grid-cols-2 gap-3">
          <Input
            required
            label="Case code"
            name="code"
            disabled={!!c}
            defaultValue={c?.code}
            placeholder="SM-061"
            pattern="SM-[0-9]{3,20}"
          />
          <Select label="Priority" name="priority" defaultValue={c?.priority}>
            <option>P0</option>
            <option>P1</option>
          </Select>
        </div>
        <Input
          required
          label="Module"
          name="module"
          list="quality-modules"
          defaultValue={c?.module}
          maxLength={80}
        />
        <datalist id="quality-modules">
          {meta.modules.map((m) => (
            <option key={m} value={m} />
          ))}
        </datalist>
        <Input required label="Title" name="title" defaultValue={c?.title} maxLength={255} />
        {(['prerequisites', 'steps', 'expected_result', 'cleanup'] as const).map((key) => (
          <label key={key} className={field}>
            {key === 'steps' ? 'Ordered steps · one per line' : label(key)}
            <textarea
              required
              rows={key === 'steps' ? 4 : 2}
              className={area}
              name={key}
              defaultValue={key === 'steps' ? c?.steps.join('\n') : c?.[key]}
            />
          </label>
        ))}
        <fieldset className="flex gap-4 text-sm">
          <legend className={field + ' mb-2'}>Permitted environments</legend>
          {meta.environments.map((env) => (
            <label key={env}>
              <input
                className="accent-brand"
                type="checkbox"
                name="environments"
                value={env}
                defaultChecked={(c?.environments ?? ['staging']).includes(env)}
              />{' '}
              {label(env)}
            </label>
          ))}
        </fieldset>
      </>
    );
    submit = async (data) => {
      const body = {
        ...Object.fromEntries(data),
        version: c?.version,
        environments: data.getAll('environments'),
        steps: String(data.get('steps'))
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
      };
      await save(c ? 'cases/' + c.id : 'cases', body, c ? 'PATCH' : 'POST');
      done();
    };
  } else if (editor.kind === 'suite') {
    const suite = editor.record;
    heading = suite ? 'Update suite' : 'Save selection as suite';
    fields = (
      <>
        <Input label="Suite name" required maxLength={120} name="name" defaultValue={suite?.name} />
        <p className="text-sm">
          {editor.ids.length} selected cases will be included. Change the selection in Checklist to edit
          membership.
        </p>
      </>
    );
    submit = async (data) => {
      await save(
        suite ? 'suites/' + suite.id : 'suites',
        { name: data.get('name'), case_ids: editor.ids, version: suite?.version },
        suite ? 'PATCH' : 'POST',
      );
      done();
    };
  } else {
    const { ids, suite, parent } = editor;
    heading = parent ? 'Follow up on run #' + parent.id : 'Start a manual run';
    fields = (
      <>
        <p className="bg-slate-50 rounded-xl p-3 text-sm">
          {suite?.name || 'Checklist selection'} · {(suite?.case_ids ?? ids)?.length} cases will start as
          Pending. {parent && 'Uses current active case definitions.'}
        </p>
        <Select name="environment" label="Environment" defaultValue={parent?.environment ?? 'staging'}>
          {meta.environments.map((env) => (
            <option key={env} value={env}>
              {label(env)}
            </option>
          ))}
        </Select>
        <Input
          name="branch"
          label="Branch"
          required
          defaultValue={parent?.branch}
          placeholder="release/rc-1"
          maxLength={160}
        />
        <Input
          name="commit_sha"
          label="Commit SHA"
          required
          pattern="[0-9a-fA-F]{7,64}"
          placeholder="7 to 64 hexadecimal characters"
        />
        <Select
          name="tester_id"
          label="Tester"
          defaultValue={meta.user_id}
          disabled={!meta.abilities.includes('assign')}
        >
          {meta.staff.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </Select>
        {!parent && (
          <Input
            label="Original run ID (optional)"
            name="original"
            type="number"
            min={1}
            helperText="For follow-ups with a different selection, enter the earlier run ID."
          />
        )}
        <p className="text-xs text-slate-500">
          Use isolated fixtures and sandbox payments. Mark missing dependencies as Blocked.
        </p>
      </>
    );
    submit = async (data) => {
      const original = data.get('original');
      data.delete('original');
      const run = await save<Run>('runs', {
        ...Object.fromEntries(data),
        submission_id: submission,
        suite_id: suite?.id,
        case_ids: ids,
        parent_id: parent?.id ?? (original ? Number(original) : undefined),
      });
      done(run.id);
    };
  }
  return (
    <Modal isOpen onClose={close} title={heading} maxWidth="xl">
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          act(() => submit(data));
        }}
      >
        {fields}
        <Notice error={error} />
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={close} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" loading={busy}>
            {editor.kind === 'run' ? 'Start run' : 'Save'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
