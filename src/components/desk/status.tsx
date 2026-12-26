import type { Status } from '@/lib/types';
import { Pill } from '../ui/basics';

export function StatusPill({ status, person }: { status: Status; person?: string | null }) {
  if (status === 'waiting') return <Pill tone="red">Waits for a person</Pill>;
  if (status === 'person') return <Pill tone="blue">{person ?? 'With a person'}</Pill>;
  if (status === 'closed') return <Pill>Closed</Pill>;
  return null;
}
