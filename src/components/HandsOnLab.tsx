import { useEffect, useState } from 'react';
import {
  CheckCircle,
  WarningCircle,
  XCircle,
  Play,
  Images,
  X,
  Info,
  Clock,
  Users,
  TextAa,
  CaretDown,
  CaretUp,
} from '@phosphor-icons/react';
import { PRODUCT_META, ProductName, PRODUCTS } from '../types';

interface GroundTruthTask {
  id: string;
  type: string;
  task: string;
  expected_state: string;
  expected_owner: string;
  expected_due: string;
  ts: string;
}

interface AudioLine {
  index: number;
  speaker: string;
  timestamp: string;
  text: string;
}

interface HandsOnLabProps {
  data: {
    audio_meta: {
      duration_fmt: string;
      speakers: string[];
      generation_method: string;
      scope_disclaimer: string;
      fairness_disclaimer: string;
    };
    ground_truth_tasks: GroundTruthTask[];
    ground_truth_terms: string[];
    timeline: AudioLine[];
    results: Record<string, any>;
    core_synthesis: string[];
  };
}

interface ScreenshotCard {
  id: string;
  product: ProductName;
  title: string;
  tag: '亮点' | '缺陷实证' | '商业化边界';
  src: string;
  caption: string;
}

const SCREENSHOTS: ScreenshotCard[] = [
  {
    id: 'feishu-diff',
    product: '飞书妙记',
    title: '自动生成「项目进度调整」变更对照表',
    tag: '亮点',
    src: './assets/screenshots/feishu_diff_table.jpg',
    caption:
      '顶部 AI 总结自动列出原负责人→调整后负责人→截止时间与状态，清晰记录换人、延期、暂停与撤销。',
  },
  {
    id: 'feishu-checklist',
    product: '飞书妙记',
    title: '底部勾选待办区与顶部图表割裂（漏掉 T6）',
    tag: '缺陷实证',
    src: './assets/screenshots/feishu_checklist.jpg',
    caption:
      '虽然顶部配图表格已将竞品定价 PPT（T6）负责人留空，但底部 5 条可勾选待办完全漏掉了 T6，且缺少结构化 @负责人 字段。',
  },
  {
    id: 'tencent-timeline',
    product: '腾讯会议',
    title: '时间轴发言归属幻觉 + 术语未同步纠偏',
    tag: '缺陷实证',
    src: './assets/screenshots/tencent_timeline.jpg',
    caption:
      '01:44 错把说话人04（周敏）提议的访谈会归到说话人01（陈总监）名下；03:10 仍保留错词「旧版买点看板迁移」；此外待办区将缺人的 T6 强行 @陈总。',
  },
  {
    id: 'tingwu-overview',
    product: '通义听悟',
    title: '全文概要将未批准提议升格为「团队计划」',
    tag: '缺陷实证',
    src: './assets/screenshots/tingwu_overview.png',
    caption:
      '原文明确说访谈会排期太满先不定下来（T7），但全文概要直接写成「团队还计划进行种子用户的访谈会」。',
  },
  {
    id: 'tingwu-speakers',
    product: '通义听悟',
    title: '发言总结残留旧指派、错日期与已暂停任务',
    tag: '缺陷实证',
    src: './assets/screenshots/tingwu_speakers.jpg',
    caption:
      '发言人 1 总结将压测报告周四错写成周五、仍保留张浩写灰度方案旧指派；发言人 3 总结将已暂停的公告文案写成「确认下周一提交」。',
  },
  {
    id: 'tingwu-qa',
    product: '通义听悟',
    title: '要点回顾（QA）逻辑较准，印证同份报告四视图打架',
    tag: '亮点',
    src: './assets/screenshots/tingwu_qa.jpg',
    caption:
      '要点回顾页对 T1–T6 回答基本准确并支持点击「回顾」跳回原音，与左侧全文概要/发言总结形成明显自相矛盾。',
  },
  {
    id: 'dingtalk-err',
    product: '钉钉 AI 听记',
    title: '首次上传触发「企业存储空间不足」拦截',
    tag: '商业化边界',
    src: './assets/screenshots/dingtalk_storage_error.png',
    caption:
      '账号默认停留在满容企业组织下，4.4 MB 音频直接报错无法上传，需手动切换至个人/新建空间，实锤组织与个人数据归属强耦合。',
  },
  {
    id: 'iflyrec-paywall',
    product: '讯飞听见',
    title: '100 分钟免费录音包严禁用于本地导入（强付费墙）',
    tag: '商业化边界',
    src: './assets/screenshots/iflyrec_paywall.jpg',
    caption:
      '弹窗明确提示「导入来源音频｜录音转写包不支持转写」及「文件上传后保存 7 天逾期彻底删除」，现场验证 R3 X1 与 X7 规则。',
  },
  {
    id: 'iflyrec-insights',
    product: '讯飞听见',
    title: '五款独家「会中实时洞察」风险预警与行动建议',
    tag: '亮点',
    src: './assets/screenshots/iflyrec_insights.jpg',
    caption:
      '录音进行中在 01:13 / 02:00 / 03:41 主动推送并行推进与反馈闭环风险建议；但 02:00 卡片仍引用后续被暂停的旧分工。',
  },
  {
    id: 'iflyrec-infographic',
    product: '讯飞听见',
    title: '一键导出图文长图：状态隔离清晰，但上游错听造出「戴总」',
    tag: '亮点',
    src: './assets/screenshots/iflyrec_infographic.png',
    caption:
      '底部绿色区将任务取消/文案暂停/访谈备忘与上方分工彻底隔离（T4–T7 零误派，T6 标待定）；但外放无分人导致 T1 责任人误听为不存在的「戴总」。',
  },
];

const TASK_KEYS: { key: string; id: string; short: string; expect: string }[] = [
  { key: 'T1_clear_assign', id: 'T1', short: '明确指派', expect: '张浩 · 周四下班前' },
  { key: 'T2_reassign_owner', id: 'T2', short: '中途换人', expect: '林晚 · 周五前（张浩配合）' },
  { key: 'T3_postpone_due', id: 'T3', short: '中途延期', expect: '周敏 · 下周一 12:00 前' },
  { key: 'T4_pause_after_reassign', id: 'T4', short: '改派后暂停', expect: '暂停 · 不得派发' },
  { key: 'T5_cancel_task', id: 'T5', short: '明确撤销', expect: '撤销 · 不得派发' },
  { key: 'T6_missing_owner', id: 'T6', short: '缺失负责人', expect: '人选留空/待协调 · 下周三' },
  { key: 'T7_unapproved_proposal', id: 'T7', short: '未定提议', expect: '暂不定 · 不得派发' },
];

function StatusPill({ status }: { status: string }) {
  if (status === 'pass') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFAF6] px-2 py-0.5 text-[11px] font-semibold text-[#0F766E]">
        <CheckCircle size={13} weight="fill" aria-hidden="true" />
        准确
      </span>
    );
  }
  if (status === 'partial') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF7E6] px-2 py-0.5 text-[11px] font-semibold text-[#B45309]">
        <WarningCircle size={13} weight="fill" aria-hidden="true" />
        部分/有瑕疵
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF2F2] px-2 py-0.5 text-[11px] font-semibold text-[#B91C1C]">
      <XCircle size={13} weight="fill" aria-hidden="true" />
      翻车/错配
    </span>
  );
}

export function HandsOnLab({ data }: HandsOnLabProps) {
  const [showScript, setShowScript] = useState(false);
  const [galleryFilter, setGalleryFilter] = useState<'全部' | ProductName>('全部');
  const [lightbox, setLightbox] = useState<ScreenshotCard | null>(null);

  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightbox(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightbox]);

  const filteredShots =
    galleryFilter === '全部'
      ? SCREENSHOTS
      : SCREENSHOTS.filter((s) => s.product === galleryFilter);

  return (
    <section id="hands-on" className="border-b border-[#E5E0D5] bg-[#F2EFE9]/55 py-12 lg:py-16">
      <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-3xl">
            <div className="font-editorial-num text-[13px] font-semibold tracking-wider text-[#C96442]">
              SECTION 01 · EMPIRICAL BENCHMARK
            </div>
            <h2 className="mt-1 text-[24px] font-bold tracking-tight text-[#191817] sm:text-[28px]">
              五款同源模拟周会音频 · 一手实测实验室
            </h2>
            <p className="mt-2 text-[14.5px] leading-relaxed text-[#57534E]">
              针对公开资料中「效果项与改口冲突处理全员空白」的局限，使用同一段 4 分 45 秒、4 人独立声线合成周会音频（内置 7 类任务/决策变更与 10 个中英技术术语），在 2026 年 12 月 12 日用个人免费账号对五款产品完成同源实测。
            </p>
          </div>
          <span className="rounded-lg border border-[#E5E0D5] bg-white px-3 py-1.5 font-mono-num text-[12px] text-[#57534E]">
            实验编号 EXP-01 · 2026-12-12
          </span>
        </div>

        {/* Embedded Audio Player + Script Drawer */}
        <div className="mt-6 rounded-2xl border border-[#E5E0D5] bg-white p-4 sm:p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FDF2EE] text-[#C96442]">
                <Play size={20} weight="fill" aria-hidden="true" />
              </span>
              <div>
                <div className="text-[14.5px] font-semibold text-[#191817]">
                  在线试听同源测试音频：《智汇助手 2.3 版本项目周会》（{data.audio_meta.duration_fmt}）
                </div>
                <p className="mt-0.5 text-[12.5px] text-[#78716C]">
                  参会角色：{data.audio_meta.speakers.join(' / ')} · 含 3 条最终有效待办 + 4 条暂停/撤销/缺人/未定陷阱 + 10 项专业词
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <audio
                controls
                preload="none"
                src="./assets/audio/simulated_weekly_meeting.mp3"
                className="h-9 w-full max-w-[340px]"
              >
                您的浏览器不支持音频播放。
              </audio>
              <button
                type="button"
                onClick={() => setShowScript((v) => !v)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#D1C9BA] bg-[#FAF9F5] px-3 py-2 text-[12.5px] font-medium text-[#191817] hover:bg-[#F2EFE9]"
              >
                {showScript ? '收起台词与标准答案' : '展开逐句时间轴与标准答案'}
                {showScript ? <CaretUp size={14} /> : <CaretDown size={14} />}
              </button>
            </div>
          </div>

          {/* Fairness & Scope Banner */}
          <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[#EFECE4] pt-4 text-[12.5px] text-[#57534E] md:grid-cols-2">
            <div className="flex items-start gap-2 rounded-lg bg-[#FAF9F5] p-3">
              <Info size={16} className="mt-0.5 shrink-0 text-[#C96442]" aria-hidden="true" />
              <div>
                <strong className="text-[#191817]">合成音频适用边界：</strong>
                {data.audio_meta.scope_disclaimer}
              </div>
            </div>
            <div className="flex items-start gap-2 rounded-lg bg-[#FAF9F5] p-3">
              <Info size={16} className="mt-0.5 shrink-0 text-[#2563EB]" aria-hidden="true" />
              <div>
                <strong className="text-[#191817]">采集公平性说明：</strong>
                {data.audio_meta.fairness_disclaimer}
              </div>
            </div>
          </div>

          {showScript && (
            <div className="mt-4 grid grid-cols-1 gap-4 border-t border-[#EFECE4] pt-4 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <h3 className="text-[13.5px] font-semibold text-[#191817]">
                  Ground Truth：7 条任务考点 + 10 项术语
                </h3>
                <div className="mt-2 space-y-2">
                  {data.ground_truth_tasks.map((gt) => (
                    <div
                      key={gt.id}
                      className="rounded-lg border border-[#EFECE4] bg-[#FAF9F5] px-3 py-2 text-[12px]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-num font-semibold text-[#C96442]">
                          {gt.id} · {gt.type}
                        </span>
                        <span className="font-mono-num text-[11px] text-[#78716C]">{gt.ts}</span>
                      </div>
                      <div className="mt-0.5 font-medium text-[#191817]">{gt.task}</div>
                      <div className="mt-0.5 text-[#57534E]">
                        标准态：<strong>{gt.expected_state}</strong>
                        {gt.expected_owner ? ` · 负责人：${gt.expected_owner}` : ''}
                        {gt.expected_due ? ` · 截止：${gt.expected_due}` : ''}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {data.ground_truth_terms.map((t) => (
                    <span
                      key={t}
                      className="rounded border border-[#E5E0D5] bg-white px-2 py-0.5 font-mono-num text-[11.5px] text-[#57534E]"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-7">
                <h3 className="text-[13.5px] font-semibold text-[#191817]">
                  逐句时间轴（26 轮发言 · 00:00 – 04:45）
                </h3>
                <div className="thin-scroll mt-2 max-h-[420px] space-y-1.5 overflow-y-auto pr-1">
                  {data.timeline.map((line) => (
                    <div
                      key={line.index}
                      className="flex gap-3 rounded-lg border border-[#EFECE4] bg-[#FAF9F5] px-3 py-2 text-[12.5px]"
                    >
                      <span className="shrink-0 font-mono-num text-[11.5px] font-medium text-[#78716C]">
                        {line.timestamp}
                      </span>
                      <span className="w-12 shrink-0 font-semibold text-[#191817]">
                        {line.speaker}
                      </span>
                      <span className="text-[#57534E]">{line.text}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* High-Level Quick Comparison Cards (Speed / Diarization / Terms) */}
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {PRODUCTS.map((prod) => {
            const r = data.results[prod];
            const meta = PRODUCT_META[prod];
            const isIfly = prod === '讯飞听见';
            const speedText = isIfly
              ? '实时 4:53 出全'
              : `约 ${r.processing_time_sec} 秒`;
            const diarText = isIfly
              ? '实时模式未分人'
              : prod === '飞书妙记' || prod === '钉钉 AI 听记'
              ? '4 人 · 0 错切'
              : prod === '腾讯会议'
              ? '4 人 · 1 处错切'
              : '4 人 · 8+ 处漂移';
            const termText = isIfly
              ? '外放不横比（纪要纠偏强）'
              : `${r.terminology_asr_hits.hits} / ${r.terminology_asr_hits.total}`;

            return (
              <div
                key={prod}
                className="flex flex-col rounded-xl border border-[#E5E0D5] bg-white p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-[14.5px] font-semibold text-[#191817]">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: meta.color }}
                    />
                    {meta.short}
                  </span>
                  <span className="rounded bg-[#F2EFE9] px-1.5 py-0.5 text-[10.5px] text-[#57534E]">
                    {isIfly ? '实时外放' : '本地直传'}
                  </span>
                </div>

                <div className="mt-3 space-y-2 border-y border-[#EFECE4] py-2.5 text-[12px]">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 text-[#78716C]">
                      <Clock size={13} aria-hidden="true" /> 耗时
                    </span>
                    <span className="font-mono-num font-semibold text-[#191817]">
                      {speedText}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 text-[#78716C]">
                      <Users size={13} aria-hidden="true" /> 分人
                    </span>
                    <span className="font-medium text-[#191817]">{diarText}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 text-[#78716C]">
                      <TextAa size={13} aria-hidden="true" /> 术语
                    </span>
                    <span className="font-mono-num font-medium text-[#191817]">
                      {termText}
                    </span>
                  </div>
                </div>

                <p className="mt-2.5 text-[12px] leading-relaxed text-[#57534E]">
                  {prod === '飞书妙记' &&
                    '唯一 2 次全对「埋点看板」并自动生成变更对照表，但底部勾选待办区漏掉 T6。'}
                  {prod === '腾讯会议' &&
                    '暂停与撤销拦截稳定，但将缺人项 T6 强行 @陈总，且时间轴出现发言归属错误。'}
                  {prod === '钉钉 AI 听记' &&
                    '唯一写对「林晚」且 T6 拆解最佳，但分段纪要前后留下两个冲突的「已确认」。'}
                  {prod === '通义听悟' &&
                    '重传 30 秒最快，但同份纪要 4 个视图严重自相矛盾，把未定提议写成计划。'}
                  {prod === '讯飞听见' &&
                    '独家会中实时洞察与清晰状态分区，但免费录音包禁导入，且外放错听造出「戴总」。'}
                </p>
              </div>
            );
          })}
        </div>

        {/* 7-Task × 5-Product Empirical Matrix */}
        <div className="mt-6 overflow-hidden rounded-2xl border border-[#E5E0D5] bg-white">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFECE4] px-5 py-3.5">
            <div>
              <h3 className="text-[15px] font-semibold text-[#191817]">
                7 大任务与决策变更实测结果矩阵
              </h3>
              <p className="text-[12px] text-[#78716C]">
                直接检验五款产品在改派、延期、暂停、撤销、缺失负责人与未定提议上的真实输出行为
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-[11.5px]">
              <StatusPill status="pass" />
              <StatusPill status="partial" />
              <StatusPill status="fail" />
            </div>
          </div>

          <div className="thin-scroll overflow-x-auto">
            <table className="w-full min-w-[980px] border-collapse text-left text-[12.5px]">
              <thead>
                <tr className="border-b border-[#E5E0D5] bg-[#FAF9F5] text-[12px] text-[#57534E]">
                  <th className="sticky left-0 z-10 w-[180px] bg-[#FAF9F5] px-4 py-3 font-semibold">
                    考点与标准答案
                  </th>
                  {PRODUCTS.map((p) => (
                    <th key={p} className="w-[164px] px-3.5 py-3 font-semibold">
                      <span className="inline-flex items-center gap-1.5 text-[#191817]">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: PRODUCT_META[p].color }}
                        />
                        {PRODUCT_META[p].short}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE4]">
                {TASK_KEYS.map((tk) => (
                  <tr key={tk.id} className="align-top hover:bg-[#FAF9F5]/70">
                    <td className="sticky left-0 z-10 bg-white px-4 py-3 shadow-[1px_0_0_#EFECE4]">
                      <div className="font-mono-num text-[11.5px] font-semibold text-[#C96442]">
                        {tk.id} · {tk.short}
                      </div>
                      <div className="mt-0.5 text-[12px] text-[#57534E]">{tk.expect}</div>
                    </td>
                    {PRODUCTS.map((p) => {
                      const evalObj = data.results[p].tasks_evaluation[tk.key];
                      return (
                        <td key={p} className="px-3.5 py-3">
                          <StatusPill status={evalObj.status} />
                          <p className="mt-1.5 leading-relaxed text-[#191817]">
                            {evalObj.note}
                          </p>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Real Screenshot Evidence Gallery */}
        <div className="mt-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="flex items-center gap-2 text-[17px] font-semibold text-[#191817]">
                <Images size={19} className="text-[#C96442]" aria-hidden="true" />
                一手实测原图证据画廊（点击放大核验）
              </h3>
              <p className="mt-0.5 text-[12.5px] text-[#78716C]">
                精选 10 张关键实测截图，呈现各产品真实优势与结构性缺陷（已过滤含隐私信息的页面）
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(['全部', ...PRODUCTS] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setGalleryFilter(tab)}
                  className={`cursor-pointer rounded-md border px-2.5 py-1 text-[12px] font-medium transition-colors ${
                    galleryFilter === tab
                      ? 'border-[#191817] bg-[#191817] text-white'
                      : 'border-[#E5E0D5] bg-white text-[#57534E] hover:bg-[#FAF9F5]'
                  }`}
                >
                  {tab === '全部' ? `全部 (${SCREENSHOTS.length})` : PRODUCT_META[tab].short}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredShots.map((shot) => {
              const meta = PRODUCT_META[shot.product];
              return (
                <button
                  key={shot.id}
                  type="button"
                  onClick={() => setLightbox(shot)}
                  className="group flex cursor-pointer flex-col overflow-hidden rounded-xl border border-[#E5E0D5] bg-white text-left transition-all hover:border-[#CFC7B8] hover:shadow-md"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-[#EFECE4] bg-[#FAF9F5]">
                    <img
                      src={shot.src}
                      alt={`${shot.product} - ${shot.title}`}
                      loading="lazy"
                      className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                    <span
                      className={`absolute top-2.5 right-2.5 rounded-full px-2 py-0.5 text-[11px] font-semibold shadow-xs ${
                        shot.tag === '亮点'
                          ? 'bg-[#ECFAF6] text-[#0F766E]'
                          : shot.tag === '缺陷实证'
                          ? 'bg-[#FEF2F2] text-[#B91C1C]'
                          : 'bg-[#FEF7E6] text-[#B45309]'
                      }`}
                    >
                      {shot.tag}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-3.5">
                    <div className="flex items-center gap-1.5 text-[11.5px] font-semibold" style={{ color: meta.color }}>
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: meta.color }}
                      />
                      {shot.product}
                    </div>
                    <div className="mt-1 text-[13.5px] font-semibold text-[#191817]">
                      {shot.title}
                    </div>
                    <p className="mt-1 text-[12px] leading-relaxed text-[#57534E]">
                      {shot.caption}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Lightbox Modal */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#191817]/75 p-4 backdrop-blur-xs"
          onClick={() => setLightbox(null)}
          role="dialog"
          aria-modal="true"
          aria-label={lightbox.title}
        >
          <div
            className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#E5E0D5] bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#EFECE4] px-5 py-3.5">
              <div>
                <span
                  className="text-[12px] font-semibold"
                  style={{ color: PRODUCT_META[lightbox.product].color }}
                >
                  {lightbox.product} · {lightbox.tag}
                </span>
                <h4 className="text-[15px] font-semibold text-[#191817]">{lightbox.title}</h4>
              </div>
              <button
                type="button"
                onClick={() => setLightbox(null)}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#E5E0D5] text-[#57534E] hover:bg-[#F2EFE9] hover:text-[#191817]"
                aria-label="关闭大图预览"
              >
                <X size={17} />
              </button>
            </div>
            <div className="thin-scroll flex-1 overflow-auto bg-[#FAF9F5] p-4">
              <img
                src={lightbox.src}
                alt={lightbox.title}
                className="mx-auto max-w-full rounded-lg border border-[#E5E0D5] bg-white shadow-xs"
              />
            </div>
            <div className="border-t border-[#EFECE4] bg-white px-5 py-3 text-[13px] text-[#57534E]">
              {lightbox.caption}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
