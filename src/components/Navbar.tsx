import { Waveform, ArrowUpRight, List, X } from '@phosphor-icons/react';
import { useState } from 'react';

const NAV_ITEMS = [
  { href: '#overview', label: '格局总览' },
  { href: '#hands-on', label: '一手实测' },
  { href: '#lab', label: '选型与评分' },
  { href: '#market', label: '趋势与反馈' },
  { href: '#prototype', label: '决策复核原型' },
  { href: '#sources', label: '证据库' },
];

export function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5E0D5] bg-[#FAF9F5]/92 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1360px] items-center justify-between px-4 sm:px-6 lg:px-8">
        <a
          href="#overview"
          className="flex items-center gap-2.5 text-[#191817] transition-opacity hover:opacity-80"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#191817] text-[#FAF9F5]">
            <Waveform size={17} weight="bold" aria-hidden="true" />
          </span>
          <span className="text-[15px] font-semibold tracking-tight">
            MeetingBench <span className="font-mono-num text-[#C96442]">CN</span>
          </span>
          <span className="hidden rounded border border-[#E5E0D5] bg-[#F2EFE9] px-1.5 py-0.5 font-mono-num text-[11px] text-[#57534E] md:inline-block">
            2026.12
          </span>
        </a>

        <nav className="hidden items-center gap-6 md:flex" aria-label="主导航">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-[13.5px] font-medium text-[#57534E] transition-colors hover:text-[#191817]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <a
            href="#prototype"
            className="hidden items-center gap-1.5 rounded-lg bg-[#C96442] px-3.5 py-1.5 text-[13px] font-medium text-white transition-colors hover:bg-[#B25232] sm:inline-flex"
          >
            体验交互原型
            <ArrowUpRight size={14} weight="bold" aria-hidden="true" />
          </a>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5E0D5] bg-white text-[#191817] md:hidden"
            aria-label={open ? '关闭导航菜单' : '打开导航菜单'}
            aria-expanded={open}
          >
            {open ? <X size={18} /> : <List size={18} />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-[#E5E0D5] bg-[#FAF9F5] px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="rounded-md px-3 py-2 text-sm font-medium text-[#57534E] hover:bg-[#F2EFE9] hover:text-[#191817]"
              >
                {item.label}
              </a>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
