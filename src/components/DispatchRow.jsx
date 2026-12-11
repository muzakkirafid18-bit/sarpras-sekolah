import React from 'react';
import { formatTimestampID } from '../utils/ticketUtils';

function getStatusStamp(status) {
  if (status === 'resolved') {
    return {
      code: '03',
      text: '03 Selesai',
      className: 'border border-[#14171c] bg-[#14171c] text-white',
    };
  }
  if (status === 'checking') {
    return {
      code: '02',
      text: '02 Dicek',
      className:
        'status-checking-surface status-checking-hatch border border-[#14171c] text-[#14171c]',
    };
  }
  return {
    code: '01',
    text: '01 Dilaporkan',
    className: 'border border-[#14171c]/35 bg-white text-[#14171c]',
  };
}

export default function DispatchRow({
  ticket,
  facility,
  isSelected = false,
  onSelect,
}) {
  if (!ticket) return null;

  const statusStamp = getStatusStamp(ticket.status);
  const isCritical = ticket.urgency === 'high';
  const facilityLabel = facility?.name || 'Fasilitas Lainnya';
  const facilityCode = facility?.code || '06';
  const timestamp = formatTimestampID(ticket.createdAt);

  return (
    <button
      type="button"
      data-testid={`dispatch-row-${ticket.id}`}
      aria-current={isSelected ? 'true' : undefined}
      onClick={() => onSelect?.(ticket.id)}
      className={`group block min-h-[56px] w-full border-b border-[#14171c]/12 border-l-4 px-3.5 py-3 text-left transition-colors sm:px-4 sm:py-3.5 cursor-pointer ${
        isSelected
          ? 'border-l-[#14171c] bg-[#14171c]/[0.06]'
          : 'border-l-transparent bg-transparent hover:bg-[#14171c]/[0.03]'
      }`}
    >
      {/* Responsive Grid: Stacked below sm (320px safe), 4-column index on sm+ */}
      <div className="flex flex-col gap-2 sm:grid sm:grid-cols-[84px_minmax(0,1fr)_118px_126px] sm:items-center sm:gap-3">
        {/* Col 1: Code + mobile status stamp */}
        <div className="flex items-center justify-between gap-2 sm:block">
          <div className="flex items-center gap-1.5">
            <span className="font-['Martian_Mono',ui-monospace,monospace] text-[12px] font-semibold tracking-[0.06em] text-[#14171c]">
              {ticket.code}
            </span>
            {isCritical && (
              <span
                title="Urgensi Kritis"
                className="inline-flex items-center gap-1 bg-[#e0322b] px-1 py-0.5 font-['Martian_Mono',ui-monospace,monospace] text-[8px] font-semibold uppercase tracking-[0.06em] text-white sm:hidden"
              >
                Kritis
              </span>
            )}
          </div>

          <span
            className={`inline-flex shrink-0 items-center px-2 py-0.5 font-['Martian_Mono',ui-monospace,monospace] text-[9.5px] font-medium uppercase tracking-[0.07em] sm:hidden ${statusStamp.className}`}
          >
            {statusStamp.text}
          </span>
        </div>

        {/* Col 2: Critical Indicator + Title + Room & Facility */}
        <div className="min-w-0">
          <div className="flex items-start gap-2">
            {isCritical && (
              <span
                aria-label="Kritis"
                title="Urgensi Kritis"
                className="mt-1.5 hidden h-2 w-2 shrink-0 bg-[#e0322b] sm:inline-block"
              />
            )}
            <span
              className="min-w-0 flex-1 font-['Archivo',system-ui,sans-serif] text-[15px] font-semibold leading-[1.24] tracking-[-0.01em] text-[#14171c] line-clamp-2"
              style={{ fontStretch: '106%' }}
            >
              {ticket.title}
            </span>
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-['Martian_Mono',ui-monospace,monospace] text-[10px] uppercase tracking-[0.06em] text-[#4f5762]">
            <span className="font-medium text-[#14171c]">{ticket.room}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">
              {facilityCode} {facilityLabel}
            </span>
          </p>
        </div>

        {/* Col 3: Status Stamp (sm+) */}
        <div className="hidden sm:flex sm:justify-start">
          <span
            className={`inline-flex items-center px-2 py-1 font-['Martian_Mono',ui-monospace,monospace] text-[9.5px] font-medium uppercase tracking-[0.07em] ${statusStamp.className}`}
          >
            {statusStamp.text}
          </span>
        </div>

        {/* Col 4: Mono Timestamp */}
        <div className="flex items-center justify-between gap-2 sm:justify-end">
          <time
            dateTime={ticket.createdAt}
            className="font-['Martian_Mono',ui-monospace,monospace] text-[10px] uppercase tracking-[0.05em] text-[#4f5762] sm:text-right"
          >
            {timestamp}
          </time>
          {isSelected && (
            <span className="font-['Martian_Mono',ui-monospace,monospace] text-[9px] font-semibold uppercase tracking-[0.08em] text-[#14171c] sm:hidden">
              Terpilih →
            </span>
          )}
        </div>
      </div>
    </button>
  );
}
