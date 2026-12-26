'use client';

import {
  IconFileUpload,
  IconMessage2Check,
  IconPlus,
  IconWorldPlus,
  IconX,
} from '@tabler/icons-react';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { KindIcon } from '@/components/desk/evidence';
import { WriteAnswer } from '@/components/desk/write-answer';
import { Bones, Button, Card, Empty, Page, Pill, Problem } from '@/components/ui/basics';
import { Field, Input, Select } from '@/components/ui/form';
import { Dialog, Menu, MenuItem } from '@/components/ui/overlay';
import { Tip } from '@/components/ui/tooltip';
import { api, textOf, upload } from '@/lib/api';
import { useBot, useChange, useDesk, useWorkspace } from '@/lib/data';
import { ago, bare, bytes, count, KIND, LANGUAGE, may, plural } from '@/lib/format';
import type { Source } from '@/lib/types';

const TYPES = '.pdf,.docx,.html,.htm,.md,.markdown,.txt,.csv,.xlsx';

interface Sending {
  key: number;
  name: string;
  share: number;
  problem?: string;
}

export default function KnowledgePage() {
  const { path } = useDesk();
  const workspace = useWorkspace().data;
  const admin = may(workspace?.role, 'admin');
  const list = useBot<Source[]>('sources');
  const { refetch } = list;
  const [sending, setSending] = useState<Sending[]>([]);
  const [dialog, setDialog] = useState<'site' | 'answer' | null>(null);
  const [over, setOver] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const last = useRef(0);

  const add = useCallback(
    async (files: File[]) => {
      const rows = files.map((file) => ({ file, key: ++last.current }));
      setSending((all) => [
        ...all,
        ...rows.map(({ file, key }) => ({ key, name: file.name, share: 0 })),
      ]);
      const change = (key: number, next: Partial<Sending>) =>
        setSending((all) => all.map((s) => (s.key === key ? { ...s, ...next } : s)));
      for (const { file, key } of rows) {
        try {
          await upload(`${path}/sources`, file, (share) => change(key, { share }));
          setSending((all) => all.filter((s) => s.key !== key));
          void refetch();
        } catch (error) {
          change(key, { problem: textOf(error) });
        }
      }
    },
    [path, refetch],
  );

  // A file may be dropped anywhere on the page.
  useEffect(() => {
    if (!admin) return;
    let depth = 0;
    const files = (e: DragEvent) => e.dataTransfer?.types.includes('Files');
    const enter = (e: DragEvent) => files(e) && ++depth && setOver(true);
    const leave = (e: DragEvent) => files(e) && --depth <= 0 && setOver(false);
    const move = (e: DragEvent) => files(e) && e.preventDefault();
    const drop = (e: DragEvent) => {
      if (!files(e)) return;
      e.preventDefault();
      depth = 0;
      setOver(false);
      void add([...(e.dataTransfer?.files ?? [])]);
    };
    addEventListener('dragenter', enter);
    addEventListener('dragleave', leave);
    addEventListener('dragover', move);
    addEventListener('drop', drop);
    return () => {
      removeEventListener('dragenter', enter);
      removeEventListener('dragleave', leave);
      removeEventListener('dragover', move);
      removeEventListener('drop', drop);
    };
  }, [admin, add]);

  const sources = list.data;
  const sentences = sources?.reduce((sum, s) => sum + s.sentences, 0) ?? 0;
  const most = Math.max(1, ...(sources ?? []).map((s) => s.used));
  return (
    <Page
      wide
      title="Knowledge"
      note={
        sources &&
        `${plural(sources.length, 'source')} with ${count(sentences)} sentences. The bot says nothing that is not in one of them.`
      }
      actions={
        admin && (
          <Menu
            trigger={
              <Button look="main">
                <IconPlus size={18} /> Add a source
              </Button>
            }
          >
            <MenuItem
              icon={<IconFileUpload size={19} />}
              note="PDF, Word, Excel, CSV, HTML, Markdown, text"
              onSelect={() => picker.current?.click()}
            >
              Upload files
            </MenuItem>
            <MenuItem
              icon={<IconWorldPlus size={19} />}
              note="Reads the pages, and reads them again later"
              onSelect={() => setDialog('site')}
            >
              Your website
            </MenuItem>
            <MenuItem
              icon={<IconMessage2Check size={19} />}
              note="For what is written down nowhere"
              onSelect={() => setDialog('answer')}
            >
              Write an answer
            </MenuItem>
          </Menu>
        )
      }
    >
      <input
        ref={picker}
        type="file"
        multiple
        hidden
        accept={TYPES}
        aria-label="Files"
        onChange={(e) => {
          void add([...(e.target.files ?? [])]);
          e.target.value = '';
        }}
      />
      {sending.length > 0 && (
        <Card className="mb-4">
          <ul>
            {sending.map((s) => (
              <li
                key={s.key}
                className="flex items-center gap-4 border-b border-line px-4 py-2.5 last:border-0"
              >
                <span className="min-w-0 flex-1 truncate">{s.name}</span>
                {s.problem ? (
                  <>
                    <span role="alert" className="text-red">
                      {s.problem}
                    </span>
                    <Button
                      look="quiet"
                      size="icon"
                      aria-label="Remove from the list"
                      onClick={() => setSending((all) => all.filter((x) => x.key !== s.key))}
                    >
                      <IconX size={17} />
                    </Button>
                  </>
                ) : (
                  <Meter share={s.share} label="Uploading" />
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}
      {list.error && !sources && <Problem error={list.error} again={() => void refetch()} />}
      {!sources && !list.error && <Bones />}
      {sources?.length === 0 && (
        <Card>
          <Empty title="Nothing to read yet">
            Drop files anywhere on this page, or let Sanad read your website.
            <p className="mt-4 flex justify-center gap-2">
              <Button look="main" onClick={() => picker.current?.click()}>
                Upload files
              </Button>
              <Button onClick={() => setDialog('site')}>Read my website</Button>
            </p>
          </Empty>
        </Card>
      )}
      {sources && sources.length > 0 && (
        <Card className="relative thin-scroll overflow-x-auto">
          <table className="w-full min-w-3xl">
            <thead>
              <tr className="border-b border-line text-left text-sm text-soft">
                <th className="py-2.5 pl-4 font-medium">Source</th>
                <th className="px-3 font-medium">Size</th>
                <th className="px-3 font-medium">Used in answers</th>
                <th className="px-3 font-medium">Read</th>
                <th className="px-4 font-medium">Visitors</th>
              </tr>
            </thead>
            <tbody>
              {sources.map((s) => (
                <Row key={s.no} source={s} most={most} />
              ))}
            </tbody>
          </table>
        </Card>
      )}
      {over && (
        <div className="pointer-events-none fixed inset-0 z-50 grid place-items-center bg-blue/15 p-6">
          <p className="rounded-lg bg-white px-8 py-6 text-lg font-semibold shadow-float">
            Drop the files to add them
          </p>
        </div>
      )}
      <AddSite
        open={dialog === 'site'}
        onClose={() => setDialog(null)}
        pages={workspace?.usage.limits.site_pages ?? 0}
      />
      <WriteAnswer open={dialog === 'answer'} onClose={() => setDialog(null)} />
    </Page>
  );
}

const DOING = {
  waiting: 'In the queue',
  reading: 'Reading',
  learning: 'Learning',
  ready: 'Ready',
  failed: 'Failed',
};

function Row({ source: s, most }: { source: Source; most: number }) {
  const { desk } = useDesk();
  const details = [
    KIND[s.kind],
    LANGUAGE[s.language],
    s.kind === 'site' && s.url ? bare(s.url) : bytes(s.size),
  ]
    .filter(Boolean)
    .join(', ');
  return (
    <tr className="border-b border-line last:border-0 hover:bg-wash">
      <td className="py-3 pl-4">
        <div className="flex items-center gap-3">
          <KindIcon kind={s.kind} size={24} />
          <div className="min-w-0">
            <Link href={`${desk}/knowledge/${s.no}`} className="font-medium hover:underline">
              {s.title}
            </Link>
            <p className="text-sm text-soft">{details}</p>
          </div>
        </div>
      </td>
      {s.status === 'failed' ? (
        <td colSpan={3} className="px-3 text-red">
          {s.note ?? 'This source could not be read.'}
        </td>
      ) : s.status !== 'ready' ? (
        <td colSpan={3} className="px-3">
          <Meter share={s.progress} label={s.note ?? DOING[s.status]} />
        </td>
      ) : (
        <>
          <td className="px-3 text-sm num">
            {plural(s.kind === 'qa' ? s.pages : s.pages, s.kind === 'qa' ? 'answer' : 'page')}
            <span className="block text-soft">{count(s.sentences)} sentences</span>
          </td>
          <td className="px-3">
            <div className="flex items-center gap-2">
              <span
                className="h-2 rounded-r-[4px] bg-[#2a6fdb]"
                style={{ width: `${Math.max(2, (s.used / most) * 90)}px` }}
              />
              <span className="text-sm num">{s.used}</span>
            </div>
          </td>
          <td className="px-3 text-sm">
            {s.readAt ? ago(s.readAt) : '–'}
            {s.note && (
              <Tip text={s.note}>
                <span tabIndex={0} className="block text-amber">
                  Has a note
                </span>
              </Tip>
            )}
          </td>
        </>
      )}
      <td className="px-4">
        <Tip
          text={
            s.openToVisitors
              ? 'Visitors can open the page an answer comes from.'
              : 'Used for answers. Visitors do not see the title and cannot open it.'
          }
        >
          <span tabIndex={0}>
            <Pill tone={s.openToVisitors ? 'green' : 'grey'}>
              {s.openToVisitors ? 'Can open it' : 'Closed'}
            </Pill>
          </span>
        </Tip>
      </td>
    </tr>
  );
}

function Meter({ share, label }: { share: number; label: string }) {
  return (
    <div className="flex max-w-sm min-w-52 items-center gap-3">
      <span className="text-sm whitespace-nowrap text-soft">{label}</span>
      <span
        role="progressbar"
        aria-label={label}
        aria-valuenow={Math.round(share * 100)}
        className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#d5e2f7]"
      >
        <span
          className="block h-full rounded-full bg-[#2a6fdb] transition-[width]"
          style={{ width: `${Math.max(3, share * 100)}%` }}
        />
      </span>
      <span className="w-9 text-right text-sm num">{Math.round(share * 100)}%</span>
    </div>
  );
}

function AddSite({ open, onClose, pages }: { open: boolean; onClose: () => void; pages: number }) {
  const { path } = useDesk();
  const [url, setUrl] = useState('');
  const [days, setDays] = useState('7');
  const add = useChange({
    run: () =>
      api(`${path}/sources/site`, 'POST', { url, refreshDays: days ? Number(days) : null }),
    done: () => {
      setUrl('');
      onClose();
    },
  });
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Read a website"
      note={`Starts at this page and follows the links on the same website, up to ${pages} pages. It respects robots.txt.`}
    >
      <form
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          add.mutate();
        }}
      >
        <Field label="Address">
          <Input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            required
            placeholder="www.example.com/help"
            inputMode="url"
          />
        </Field>
        <Field label="Read it again">
          <Select value={days} onChange={(e) => setDays(e.target.value)}>
            <option value="1">Every day</option>
            <option value="7">Every week</option>
            <option value="30">Every month</option>
            <option value="">Only when I say so</option>
          </Select>
        </Field>
        <Button type="submit" look="main" busy={add.isPending} className="justify-self-end">
          Read it
        </Button>
      </form>
    </Dialog>
  );
}
