import { useDeferredValue, useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import {
  GlobeHemisphereWest,
  Cpu,
  ClockCounterClockwise,
  ChatCircleText,
  ArrowSquareOut,
  MagnifyingGlass,
} from '@phosphor-icons/react';
import { FeedbackRecord, PRODUCT_META, ProductName, PRODUCTS } from '../types';

interface MarketAndLandscapeProps {
  market: {
    cloud_vs_hardware_cny_billion: {
      year: number;
      cloud: number;
      hardware: number;
      total: number;
      source: string;
    }[];
    ai_feature_usage_iresearch_2024: {
      sample_n: number;
      date: string;
      source: string;
      items: { feature: string; used_pct: number; frequent_pct: number }[];
      key_insight: string;
    };
    product_updates_timeline: {
      date: string;
      product: ProductName;
      evidence: string;
      event: string;
      source: string;
    }[];
  };
  feedback: {
    meta: {
      total_records: number;
      core_records: number;
      core_unique_groups: number;
      core_evaluations: number;
      caveat: string;
    };
    theme_stats: { theme: string; total_groups: number; neg_or_mix_groups: number }[];
    records: FeedbackRecord[];
  };
  overseas: {
    insight: string;
    products: {
      name: string;
      paradigm: string;
      pricing: string;
      highlight: string;
      lesson_for_cn: string;
      source: string;
    }[];
  };
  hardware: {
    insight: string;
    products: {
      name: string;
      price_cny: string;
      form_factor: string;
      bundled_quota: string;
      ecosystem_role: string;
      sources: string[];
    }[];
  };
  onOpenSource: (id: string) => void;
}

export function MarketAndLandscape({
  market,
  feedback,
  overseas,
  hardware,
  onOpenSource,
}: MarketAndLandscapeProps) {
  const [timelineProd, setTimelineProd] = useState<'全部' | ProductName>('全部');
  const [fbProd, setFbProd] = useState<'全部' | ProductName>('全部');
  const [fbGroup, setFbGroup] = useState<'全部' | '核心' | '补充'>('核心');
  const [fbSearch, setFbSearch] = useState('');
  const deferredFbSearch = useDeferredValue(fbSearch);

  const filteredTimeline = useMemo(
    () =>
      timelineProd === '全部'
        ? market.product_updates_timeline
        : market.product_updates_timeline.filter((x) => x.product === timelineProd),
    [market.product_updates_timeline, timelineProd]
  );

  const filteredFeedback = useMemo(() => {
    const q = deferredFbSearch.trim().toLowerCase();
    return feedback.records.filter((r) => {
      if (fbGroup !== '全部' && r.sample_group !== fbGroup) return false;
      if (fbProd !== '全部' && r.product !== fbProd) return false;
      if (!q) return true;
      return `${r.id} ${r.group_id} ${r.product} ${r.theme} ${r.summary} ${r.audit_note}`
        .toLowerCase()
        .includes(q);
    });
  }, [feedback.records, fbGroup, fbProd, deferredFbSearch]);

  return (
    <section id="market" className="border-b border-[#E5E0D5] bg-[#F2EFE9]/55 py-12 lg:py-16">
      <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <div className="font-editorial-num text-[13px] font-semibold tracking-wider text-[#C96442]">
            SECTION 03 · MARKET, VOICE OF USER & GLOBAL BENCHMARKS
          </div>
          <h2 className="mt-1 text-[24px] font-bold tracking-tight text-[#191817] sm:text-[28px]">
            行业大盘、用户反馈台账与全球/软硬一体视野
          </h2>
          <p className="mt-2 text-[14.5px] leading-relaxed text-[#57534E]">
            结合 IDC 云会议规模趋势、艾瑞 AI 会议功能调研、55 条公开讨论与工单记录，并横向对照海外标杆范式与 2025–2026 软硬一体录音硬件进展。
          </p>
        </div>

        {/* Row 1: Two Industry Charts */}
        <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="rounded-2xl border border-[#E5E0D5] bg-white p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-[15px] font-semibold text-[#191817]">
                  中国云会议增长，传统硬件视频会议回落（亿元）
                </h3>
                <p className="mt-0.5 text-[12px] text-[#78716C]">
                  2025 年云会议约 24.6 亿元（同比 +11.2%），同期硬件同比 -14.3%
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenSource(market.cloud_vs_hardware_cny_billion[2].source)}
                className="shrink-0 whitespace-nowrap cursor-pointer rounded bg-[#F2EFE9] px-2 py-0.5 font-mono-num text-[11px] text-[#57534E] hover:bg-[#E5E0D5]"
              >
                {market.cloud_vs_hardware_cny_billion[2].source}
              </button>
            </div>
            <div className="mt-4 h-[230px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={market.cloud_vs_hardware_cny_billion} barGap={6}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EFECE4" vertical={false} />
                  <XAxis dataKey="year" tick={{ fill: '#57534E', fontSize: 12 }} />
                  <YAxis tick={{ fill: '#78716C', fontSize: 11.5 }} unit="亿" />
                  <Tooltip
                    formatter={(value: number, name: string) => [`${value} 亿元`, name]}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="cloud" name="云会议市场" fill="#C96442" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="hardware" name="硬件视频会议" fill="#A8A29E" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E5E0D5] bg-white p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-[15px] font-semibold text-[#191817]">
                  视频会议 AI 功能使用率 vs 常用率（N = {market.ai_feature_usage_iresearch_2024.sample_n}）
                </h3>
                <p className="mt-0.5 text-[12px] text-[#78716C]">
                  {market.ai_feature_usage_iresearch_2024.key_insight}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenSource(market.ai_feature_usage_iresearch_2024.source)}
                className="shrink-0 whitespace-nowrap cursor-pointer rounded bg-[#F2EFE9] px-2 py-0.5 font-mono-num text-[11px] text-[#57534E] hover:bg-[#E5E0D5]"
              >
                {market.ai_feature_usage_iresearch_2024.source}
              </button>
            </div>
            <div className="mt-4 h-[230px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={market.ai_feature_usage_iresearch_2024.items}
                  layout="vertical"
                  margin={{ left: 10, right: 16 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#EFECE4" horizontal={false} />
                  <XAxis type="number" domain={[0, 50]} unit="%" tick={{ fill: '#78716C', fontSize: 11.5 }} />
                  <YAxis
                    type="category"
                    dataKey="feature"
                    width={132}
                    tick={{ fill: '#191817', fontSize: 11.5 }}
                  />
                  <Tooltip formatter={(value: number, name: string) => [`${value}%`, name]} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="used_pct" name="使用过" fill="#D1C9BA" radius={[0, 4, 4, 0]} />
                  <Bar dataKey="frequent_pct" name="常用" fill="#0D9488" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Row 2: 1-Year Timeline + Feedback Ledger */}
        <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Timeline */}
          <div className="rounded-2xl border border-[#E5E0D5] bg-white p-5 lg:col-span-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-[15px] font-semibold text-[#191817]">
                <ClockCounterClockwise size={17} className="text-[#C96442]" aria-hidden="true" />
                过去一年产品演进动态（2026.01–11）
              </h3>
              <select
                value={timelineProd}
                onChange={(e) => setTimelineProd(e.target.value as '全部' | ProductName)}
                className="rounded-md border border-[#D1C9BA] bg-[#FAF9F5] px-2 py-1 text-[12px] text-[#191817]"
                aria-label="按产品筛选动态"
              >
                <option value="全部">全部产品</option>
                {PRODUCTS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div className="thin-scroll mt-4 max-h-[420px] space-y-3 overflow-y-auto pr-1">
              {filteredTimeline.map((item, idx) => (
                <div
                  key={`${item.date}-${idx}`}
                  className="relative border-l-2 border-[#E5E0D5] pl-3.5"
                >
                  <span
                    className="absolute top-1.5 -left-[5px] h-2 w-2 rounded-full"
                    style={{ backgroundColor: PRODUCT_META[item.product].color }}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-1 text-[11.5px]">
                    <span className="font-mono-num font-medium text-[#78716C]">{item.date}</span>
                    <span
                      className="font-semibold"
                      style={{ color: PRODUCT_META[item.product].color }}
                    >
                      {PRODUCT_META[item.product].short} · {item.evidence}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[12.5px] leading-relaxed text-[#191817]">
                    {item.event}{' '}
                    <button
                      type="button"
                      onClick={() => onOpenSource(item.source)}
                      className="cursor-pointer font-mono-num text-[11px] text-[#C96442] hover:underline"
                    >
                      [{item.source}]
                    </button>
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Feedback Ledger */}
          <div className="rounded-2xl border border-[#E5E0D5] bg-white p-5 lg:col-span-7">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="flex items-center gap-2 text-[15px] font-semibold text-[#191817]">
                  <ChatCircleText size={17} className="text-[#C96442]" aria-hidden="true" />
                  公开用户反馈与工单台账（{feedback.meta.total_records} 条 · {feedback.meta.core_unique_groups} 组核心同源）
                </h3>
                <p className="mt-0.5 text-[12px] text-[#78716C]">{feedback.meta.caveat}</p>
              </div>
            </div>

            {/* Theme Pills Summary */}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {feedback.theme_stats.slice(0, 6).map((ts) => (
                <span
                  key={ts.theme}
                  className="rounded-md border border-[#E5E0D5] bg-[#FAF9F5] px-2 py-0.5 text-[11.5px] text-[#57534E]"
                >
                  {ts.theme} <strong className="font-mono-num text-[#191817]">{ts.total_groups}组</strong>
                  {ts.neg_or_mix_groups > 0 && (
                    <span className="ml-1 font-mono-num text-[#B45309]">
                      (负/混 {ts.neg_or_mix_groups})
                    </span>
                  )}
                </span>
              ))}
            </div>

            {/* Filters */}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg border border-[#E5E0D5] bg-[#FAF9F5] p-0.5 text-[12px]">
                {(['核心', '补充', '全部'] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setFbGroup(g)}
                    className={`cursor-pointer rounded-md px-2.5 py-1 font-medium ${
                      fbGroup === g ? 'bg-white text-[#191817] shadow-2xs' : 'text-[#57534E]'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
              <select
                value={fbProd}
                onChange={(e) => setFbProd(e.target.value as '全部' | ProductName)}
                className="rounded-lg border border-[#D1C9BA] bg-[#FAF9F5] px-2.5 py-1.5 text-[12px] text-[#191817]"
                aria-label="按产品筛选反馈"
              >
                <option value="全部">全部产品</option>
                {PRODUCTS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              <div className="relative flex-1 min-w-[150px]">
                <MagnifyingGlass
                  size={13}
                  className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-[#78716C]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={fbSearch}
                  onChange={(e) => setFbSearch(e.target.value)}
                  placeholder="搜索编号、GRP 组或关键词..."
                  className="w-full rounded-lg border border-[#D1C9BA] bg-[#FAF9F5] py-1.5 pr-3 pl-8 text-[12px] text-[#191817] placeholder:text-[#78716C] focus:border-[#C96442] focus:outline-none"
                />
              </div>
            </div>

            {/* Table */}
            <div className="thin-scroll mt-3 max-h-[300px] overflow-auto rounded-xl border border-[#EFECE4]">
              <table className="w-full min-w-[580px] border-collapse text-left text-[12px]">
                <thead className="sticky top-0 bg-[#FAF9F5] text-[#57534E]">
                  <tr className="border-b border-[#E5E0D5]">
                    <th className="px-3 py-2 font-semibold">编号/同源组</th>
                    <th className="px-3 py-2 font-semibold">产品/倾向</th>
                    <th className="px-3 py-2 font-semibold">主题与反馈摘要</th>
                    <th className="px-3 py-2 font-semibold">原帖</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE4]">
                  {filteredFeedback.map((r) => (
                    <tr key={r.id} className="align-top hover:bg-[#FAF9F5]">
                      <td className="whitespace-nowrap px-3 py-2 font-mono-num text-[11px]">
                        <div className="font-semibold text-[#191817]">{r.id}</div>
                        <div className="text-[#78716C]">{r.group_id}</div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2">
                        <div className="font-medium text-[#191817]">
                          {PRODUCT_META[r.product]?.short ?? r.product}
                        </div>
                        <span
                          className={`inline-block rounded px-1.5 py-0.5 text-[10.5px] font-medium ${
                            r.sentiment === '正向'
                              ? 'bg-[#ECFAF6] text-[#0F766E]'
                              : r.sentiment === '负向'
                              ? 'bg-[#FEF2F2] text-[#B91C1C]'
                              : r.sentiment === '混合'
                              ? 'bg-[#FEF7E6] text-[#B45309]'
                              : 'bg-[#F2EFE9] text-[#57534E]'
                          }`}
                        >
                          {r.type} · {r.sentiment}
                        </span>
                      </td>
                      <td className="px-3 py-2">
                        <span className="mr-1.5 rounded bg-[#FDF2EE] px-1.5 py-0.5 text-[10.5px] font-semibold text-[#B25232]">
                          {r.theme}
                        </span>
                        <span className="text-[#191817]">{r.summary}</span>
                        <div className="mt-0.5 text-[11px] text-[#78716C]">{r.audit_note}</div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2">
                        <a
                          href={r.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-0.5 font-medium text-[#C96442] hover:underline"
                        >
                          {r.channel}
                          <ArrowSquareOut size={12} aria-hidden="true" />
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Row 3: Overseas Benchmarks + Hardware-Software Integration */}
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Overseas */}
          <div className="rounded-2xl border border-[#E5E0D5] bg-white p-5">
            <h3 className="flex items-center gap-2 text-[16px] font-semibold text-[#191817]">
              <GlobeHemisphereWest size={19} className="text-[#C96442]" aria-hidden="true" />
              海外标杆范式对照（4 条演进路径）
            </h3>
            <p className="mt-1 text-[12.5px] leading-relaxed text-[#57534E]">
              {overseas.insight}
            </p>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {overseas.products.map((op) => (
                <div
                  key={op.name}
                  className="flex flex-col justify-between rounded-xl border border-[#EFECE4] bg-[#FAF9F5] p-3.5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[14px] font-semibold text-[#191817]">{op.name}</span>
                      <button
                        type="button"
                        onClick={() => onOpenSource(op.source)}
                        className="cursor-pointer rounded bg-white px-1.5 py-0.5 font-mono-num text-[10.5px] text-[#57534E] hover:bg-[#E5E0D5]"
                      >
                        {op.source}
                      </button>
                    </div>
                    <div className="mt-0.5 text-[11.5px] font-medium text-[#C96442]">
                      {op.paradigm}
                    </div>
                    <div className="mt-1 font-mono-num text-[11px] text-[#78716C]">
                      {op.pricing}
                    </div>
                    <p className="mt-2 text-[12px] leading-relaxed text-[#57534E]">
                      {op.highlight}
                    </p>
                  </div>
                  <div className="mt-2.5 border-t border-[#E5E0D5] pt-2 text-[11.5px] text-[#191817]">
                    <strong>对国内启示：</strong>
                    {op.lesson_for_cn}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Hardware Ecosystem */}
          <div className="rounded-2xl border border-[#E5E0D5] bg-white p-5">
            <h3 className="flex items-center gap-2 text-[16px] font-semibold text-[#191817]">
              <Cpu size={19} className="text-[#C96442]" aria-hidden="true" />
              软硬一体 AI 录音硬件趋势（破解线下单麦拾音瓶颈）
            </h3>
            <p className="mt-1 text-[12.5px] leading-relaxed text-[#57534E]">
              {hardware.insight}
            </p>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {hardware.products.map((hw) => (
                <div
                  key={hw.name}
                  className="flex flex-col justify-between rounded-xl border border-[#EFECE4] bg-[#FAF9F5] p-3.5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13.5px] font-semibold text-[#191817]">{hw.name}</span>
                      <span className="font-mono-num text-[11.5px] font-semibold text-[#C96442]">
                        {hw.price_cny}
                      </span>
                    </div>
                    <div className="mt-1 text-[11.5px] text-[#78716C]">{hw.form_factor}</div>
                    <div className="mt-1 text-[11.5px] font-medium text-[#0F766E]">
                      附赠：{hw.bundled_quota}
                    </div>
                    <p className="mt-2 text-[12px] leading-relaxed text-[#57534E]">
                      {hw.ecosystem_role}
                    </p>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1 pt-1">
                    {hw.sources.map((sid) => (
                      <button
                        key={sid}
                        type="button"
                        onClick={() => onOpenSource(sid)}
                        className="cursor-pointer rounded bg-white px-1.5 py-0.5 font-mono-num text-[10.5px] text-[#57534E] hover:bg-[#E5E0D5]"
                      >
                        {sid}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
