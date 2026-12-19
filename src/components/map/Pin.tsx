import type { KeyboardEvent, Ref } from 'react';
import type { Service } from '../../types';
import { useT } from '../../i18n';
import { LockIcon, ServiceIcon } from '../icons';

interface PinProps {
  service: Service;
  selected: boolean;
  justUnlocked: boolean;
  tabIndex: 0 | -1;
  onOpen: (id: string) => void;
  onKeyDown: (e: KeyboardEvent<HTMLButtonElement>) => void;
  onFocus: () => void;
  buttonRef: Ref<HTMLButtonElement>;
}

/**
 * One location on the map. The map never asks "is S3 unlocked?": the pin just
 * renders whatever `service.status` says.
 *
 * Locked pins stay focusable (aria-disabled instead of disabled) so keyboard and
 * screen-reader users still hear "S3 Tables, coming soon" while moving along the trail.
 */
export function Pin({
  service,
  selected,
  justUnlocked,
  tabIndex,
  onOpen,
  onKeyDown,
  onFocus,
  buttonRef,
}: PinProps) {
  const t = useT();
  const locked = service.status === 'locked';
  const { x, y } = service.mapPosition;

  return (
    <div
      className="group absolute hover:z-10 focus-within:z-10 -translate-x-1/2 -translate-y-1/2 rtl:translate-x-1/2"
      style={{ insetInlineStart: `${x}%`, top: `${y}%` }}
    >
      {locked ? (
        <button
          ref={buttonRef}
          type="button"
          tabIndex={tabIndex}
          aria-disabled="true"
          aria-label={`${service.name}, ${t.soon}`}
          onKeyDown={onKeyDown}
          onFocus={onFocus}
          className="flex h-11 w-11 cursor-not-allowed items-center justify-center rounded-full border-4 border-white bg-[#E3E8EE] text-[#6B778A]"
        >
          <LockIcon size={18} />
        </button>
      ) : (
        <button
          ref={buttonRef}
          type="button"
          tabIndex={tabIndex}
          aria-pressed={selected}
          aria-label={`${service.name}, ${t.openCard}`}
          onClick={() => onOpen(service.id)}
          onKeyDown={onKeyDown}
          onFocus={onFocus}
          className={`flex h-13 w-13 cursor-pointer items-center justify-center rounded-full border-4 border-white shadow-[0_6px_16px_rgba(14,95,82,.25)] transition-transform hover:scale-105 ${justUnlocked ? 'pin-unlock' : 'pin-glow'}`}
          style={{
            background: selected ? 'var(--region)' : '#FFFFFF',
            color: selected ? '#FFFFFF' : 'var(--region)',
          }}
        >
          <ServiceIcon icon={service.icon} />
        </button>
      )}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute start-1/2 top-full mt-1.5 -translate-x-1/2 rtl:translate-x-1/2 whitespace-nowrap rounded-lg px-2.5 py-1 ${
          locked
            ? 'bg-white/85 text-xs font-semibold text-[#4A5670]'
            : 'bg-white text-[13px] font-bold text-ink shadow-[0_2px_6px_rgba(15,27,45,.08)]'
        }`}
      >
        {service.shortName ?? service.name}
        {locked && (
          <span className="hidden group-focus-within:inline group-hover:inline"> · {t.soon}</span>
        )}
      </span>
    </div>
  );
}
