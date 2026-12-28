import { type ItemStatus, STATUS_LABEL } from '@/lib/types';

export function StatusPill({ status }: { status: ItemStatus }) {
  return <span className={`status-pill s-${status}`}>{STATUS_LABEL[status]}</span>;
}
