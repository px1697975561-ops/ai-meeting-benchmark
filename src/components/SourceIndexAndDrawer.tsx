import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import {
  BookOpenText,
  ArrowSquareOut,
  MagnifyingGlass,
  X,
  ArrowUp,
} from '@phosphor-icons/react';
import { SourceRecord } from '../types';

interface SourceIndexProps {
  sources: SourceRecord[];
  activeSourceId: string | null;
  onCloseSource: () => void;
  changelog: string[];
  authorProfile: { background: string; goal: string };
}

const GRADE_DESC: Record<string, { label: string; cls: string }> = {
  A: { label: 'A · 官方规则/条款/一手实测', cls: 'bg-[#ECFAF6] text-[#0F766E]' },
  B: { label: 'B · 学术基准/研报/操作记录', cls: 'bg-[#EFF6FF] text-[#2563EB]' },
  C: { label: 'C · 公开用户反馈', cls: 'bg-[#FEF7E6] text-[#B45309]' },
  D: { label: 'D · 厂商功能介绍文章', cls: 'bg-[#F2EFE9] text-[#57534E]' },
};

export function SourceIndexAndDrawer({
  sources,
  activeSourceId,
  onCloseSource,
  changelog,
  authorProfile,
}: SourceIndexProps) {
  const [gradeFilter, setGradeFilter] = useState<'ALL' | 'A' | 'B' | 'C' | 'D'>('ALL');
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState(false);
  const deferredQuery = useDeferredValue(query);

  const activeSource = useMemo(
    () => (activeSourceId ? sources.find((s) => s.id === activeSourceId) ?? null : null),
    [sources, activeSourceId]
  );

  useEffect(() => {
    if (!activeSource) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseSource();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeSource, onCloseSource]);

  const filteredSources = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    return sources.filter((s) => {
      if (gradeFilter !== 'ALL' && s.grade !== gradeFilter) return false;
      if (!q) return true;
      return `${s.id} ${s.label} ${s.legacy_ids.join(' ')} ${s.url}`
        .toLowerCase()
        .includes(q);
    });
  }, [sources, gradeFilter, deferredQuery]);

  const visibleList = expanded ? filteredSources : filteredSources.slice(0, 18);

  return (
    <>
      <section id="sources" className="bg-[#F2EFE9]/75 py-12 lg:py-16">
        <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-3xl">
              <div className="font-editorial-num text-[13px] font-semibold tracking-wider text-[#C96442]">
                SECTION 05 · AUDITABLE EVIDENCE REGISTRY
              </div>
              <h2 className="mt-1 flex items-center gap-2 text-[22px] font-bold tracking-tight text-[#191817] sm:text-[26px]">
                <BookOpenText size={22} className="text-[#C96442]" aria-hidden="true" />
                全局去重证据索引（共 {sources.length} 条独立来源）
              </h2>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#57534E]">
                已合并六轮调研及合库新增来源，去除跨轮次 16 处同源异号与 5 组重复链接。等级仅反映来源性质，不直接等同产品识别准确率。
              </p>
            </div>
          </div>

          {/* Changelog note */}
          <div className="mt-4 rounded-xl border border-[#E5E0D5] bg-white p-4 text-[12.5px] text-[#57534E]">
            <div className="font-semibold text-[#191817]">数据清洗与补证变更记录（相比 R4 原始版）：</div>
            <ul className="mt-1.5 list-disc space-y-1 pl-5">
              {changelog.map((c) => (
                <li key={c}>{c}</li>
              ))}
              <li>
                新增 EXP-01 五款产品同源音频一手实测、B 端企业采购门槛对照、海外 4 款标杆与软硬一体硬件趋势模块。
              </li>
            </ul>
          </div>

          {/* Filter Bar */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(['ALL', 'A', 'B', 'C', 'D'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGradeFilter(g)}
                  className={`cursor-pointer rounded-md border px-2.5 py-1 text-[12px] font-medium ${
                    gradeFilter === g
                      ? 'border-[#191817] bg-[#191817] text-white'
                      : 'border-[#E5E0D5] bg-white text-[#57534E] hover:bg-[#FAF9F5]'
                  }`}
                >
                  {g === 'ALL' ? `全部 (${sources.length})` : `${g} 级`}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-64">
              <MagnifyingGlass
                size={14}
                className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-[#78716C]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="搜索编号、产品或来源标题..."
                className="w-full rounded-lg border border-[#D1C9BA] bg-white py-1.5 pr-3 pl-8 text-[12.5px] text-[#191817] placeholder:text-[#78716C] focus:border-[#C96442] focus:outline-none"
              />
            </div>
          </div>

          {/* Sources Grid */}
          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {visibleList.map((src) => {
              const gInfo = GRADE_DESC[src.grade] ?? GRADE_DESC.D;
              const isExternal = src.url.startsWith('http');
              return (
                <div
                  key={src.id}
                  className="flex flex-col justify-between rounded-xl border border-[#E5E0D5] bg-white p-3 text-[12px]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-num font-semibold text-[#191817]">{src.id}</span>
                      <span className={`rounded px-1.5 py-0.5 text-[10.5px] font-semibold ${gInfo.cls}`}>
                        {src.grade} 级
                      </span>
                    </div>
                    <div className="mt-1 font-medium text-[#191817]">{src.label}</div>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2 border-t border-[#EFECE4] pt-2 text-[11px] text-[#78716C]">
                    <span className="truncate font-mono-num">
                      原编号：{src.legacy_ids.join(', ')}
                    </span>
                    {isExternal ? (
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex shrink-0 items-center gap-0.5 font-medium text-[#C96442] hover:underline"
                      >
                        原网页
                        <ArrowSquareOut size={12} aria-hidden="true" />
                      </a>
                    ) : (
                      <a
                        href="#hands-on"
                        className="shrink-0 font-medium text-[#0F766E] hover:underline"
                      >
                        见实测区
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {filteredSources.length > 18 && (
            <div className="mt-5 text-center">
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                className="cursor-pointer rounded-lg border border-[#D1C9BA] bg-white px-4 py-2 text-[13px] font-medium text-[#191817] hover:bg-[#FAF9F5]"
              >
                {expanded
                  ? '收起部分来源'
                  : `展开全部 ${filteredSources.length} 条去重证据`}
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#E5E0D5] bg-[#FAF9F5] py-8">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-4 px-4 text-[12.5px] text-[#78716C] sm:px-6 lg:px-8">
          <div>
            <div className="font-semibold text-[#191817]">
              MeetingBench CN · 国产 AI 会议纪要工具深度横评与决策实验室
            </div>
            <div className="mt-0.5">
              {authorProfile.background} · {authorProfile.goal} · 资料与实测截至 2026-12-12
            </div>
          </div>
          <a
            href="#overview"
            className="inline-flex items-center gap-1 rounded-lg border border-[#E5E0D5] bg-white px-3 py-1.5 font-medium text-[#57534E] hover:text-[#191817]"
          >
            <ArrowUp size={13} aria-hidden="true" />
            回到顶部
          </a>
        </div>
      </footer>

      {/* Quick Source Modal when clicking any SRC-xxx badge */}
      {activeSource && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#191817]/60 p-4 backdrop-blur-xs"
          onClick={onCloseSource}
          role="dialog"
          aria-modal="true"
          aria-label={`来源详情 ${activeSource.id}`}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-[#E5E0D5] bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono-num text-[14px] font-bold text-[#C96442]">
                    {activeSource.id}
                  </span>
                  <span
                    className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                      (GRADE_DESC[activeSource.grade] ?? GRADE_DESC.D).cls
                    }`}
                  >
                    {(GRADE_DESC[activeSource.grade] ?? GRADE_DESC.D).label}
                  </span>
                </div>
                <h4 className="mt-1.5 text-[15px] font-semibold text-[#191817]">
                  {activeSource.label}
                </h4>
              </div>
              <button
                type="button"
                onClick={onCloseSource}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#E5E0D5] text-[#57534E] hover:bg-[#F2EFE9]"
                aria-label="关闭来源弹窗"
              >
                <X size={16} />
              </button>
            </div>

            <div className="mt-4 space-y-2 rounded-xl bg-[#FAF9F5] p-3.5 text-[12.5px] text-[#57534E]">
              <div>
                <strong className="text-[#191817]">归并原编号：</strong>
                <span className="font-mono-num">{activeSource.legacy_ids.join(' / ')}</span>
              </div>
              <div>
                <strong className="text-[#191817]">出现轮次：</strong>
                <span className="font-mono-num">{activeSource.rounds.join(' · ')}</span>
              </div>
              <div className="break-all">
                <strong className="text-[#191817]">链接地址：</strong>
                <span className="font-mono-num text-[11.5px]">{activeSource.url}</span>
              </div>
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={onCloseSource}
                className="cursor-pointer rounded-lg border border-[#D1C9BA] px-3.5 py-1.5 text-[12.5px] font-medium text-[#57534E] hover:bg-[#F2EFE9]"
              >
                关闭
              </button>
              {activeSource.url.startsWith('http') ? (
                <a
                  href={activeSource.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#C96442] px-3.5 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#B25232]"
                >
                  打开原始网页
                  <ArrowSquareOut size={14} aria-hidden="true" />
                </a>
              ) : (
                <a
                  href="#hands-on"
                  onClick={onCloseSource}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#191817] px-3.5 py-1.5 text-[12.5px] font-medium text-white"
                >
                  跳转一手实测区
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
