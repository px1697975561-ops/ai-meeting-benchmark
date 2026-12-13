import { MatrixRow, ProductName, PRODUCTS } from '../types';

export interface CostEstimate {
  product: ProductName;
  cny: number | null;
  conditionalZero?: boolean;
  plan: string;
  note: string;
  ruleTag: string;
}

export function estimateMonthlyCost(
  meetings: number,
  minutesPerMeeting: number,
  isImport: boolean,
  assumeTingwuGift: boolean
): CostEstimate[] {
  const totalMin = meetings * minutesPerMeeting;
  const pts = Math.round(totalMin * 0.5);
  const daysNeeded = Math.ceil(totalMin / 600);

  return [
    {
      product: '腾讯会议',
      cny: totalMin <= 300 && meetings <= 2 ? 0 : 69,
      plan: totalMin <= 300 && meetings <= 2 ? '个人免费版' : '免费号 + AI Pro 1x',
      note:
        totalMin <= 300 && meetings <= 2
          ? '满足免费 300 分钟逐字稿与 2 次纪要上限'
          : '标准逐字稿与基础文字纪要不限量（不含会议主持时长升级）',
      ruleTag: 'T1 · T2',
    },
    {
      product: '飞书妙记',
      cny: totalMin <= 2000 ? 69 : totalMin <= 4000 ? 138 : null,
      plan:
        totalMin <= 2000
          ? '个人 AI 会员 (1000点)'
          : totalMin <= 4000
          ? 'Plus 两倍档 (2000点)'
          : '超两倍档，需更高企业额度',
      note: `需 ${pts} 点（按 0.5 点/分钟估算，未计入其他 AI 功能共享消耗）`,
      ruleTag: 'F1 · F3',
    },
    {
      product: '钉钉 AI 听记',
      cny:
        totalMin <= 300 && meetings <= 5
          ? 0
          : totalMin <= 3000 && meetings <= 50
          ? 59
          : 119,
      plan:
        totalMin <= 300 && meetings <= 5
          ? '标准免费会员'
          : totalMin <= 3000 && meetings <= 50
          ? '高级会员（App Store 连包 ¥49）'
          : '旗舰会员',
      note: '按每场保守预留 1 篇图文纪要核算（标准 300分/5篇，高级 3000分/50篇）',
      ruleTag: 'D1 · D2',
    },
    {
      product: '讯飞听见',
      cny: isImport
        ? totalMin <= 6000
          ? 88
          : null
        : totalMin <= 3000
        ? 18
        : totalMin <= 6000
        ? 88
        : null,
      plan: isImport
        ? totalMin <= 6000
          ? '畅享包（支持文件导入）'
          : '超 6000 分钟需另购时长卡'
        : totalMin <= 3000
        ? '录音转写包（仅限直接录音）'
        : totalMin <= 6000
        ? '畅享包'
        : '超 6000 分钟需另购时长卡',
      note: isImport
        ? '本次实测已验证：录音包严禁用于本地导入，必须升级畅享包'
        : '直接录制 3000 分钟内仅 ¥18/月；超出升级 ¥88 畅享包',
      ruleTag: 'X1 · EXP-01',
    },
    {
      product: '通义听悟',
      cny: daysNeeded <= 30 ? (assumeTingwuGift ? 0 : null) : null,
      conditionalZero: daysNeeded <= 30,
      plan:
        daysNeeded <= 30
          ? `个人网页版（需登录 ${daysNeeded} 天）`
          : '超出 30 天登录领时长上限',
      note:
        daysNeeded <= 30
          ? '依赖每日登录领 10 小时活动持续有效且可累计；不套用阿里云 API 单价'
          : '个人端无公开固定超额单价，待核实',
      ruleTag: 'Y2 · J10',
    },
  ];
}

export interface ScoringParams {
  rawWeights: number[]; // length 6
  meetings: number;
  minutesPerMeeting: number;
  isImport: boolean;
  anchor: number; // zero-score monthly cost line e.g. 150
  strictPrimaryOnly: boolean;
  assumeTingwuGift: boolean;
  partialScore?: number; // default 5, can be 3 or 7 for sensitivity
}

export interface ProductScoreResult {
  product: ProductName;
  low: number;
  high: number;
  coveredWeightPct: number;
  commonScore: number | null;
  monthlyCost: number | null;
  conditionalZero?: boolean;
  dimCoverage: number[]; // length 6, 0-100%
  dimIntervals: { low: number; high: number }[];
}

export interface ScoringSummary {
  normalizedWeights: number[]; // sums to 1
  results: ProductScoreResult[];
  commonIndicators: { id: number; name: string; groupName: string; effWeightPct: number }[];
  commonCoveragePct: number;
  leaders: ProductName[];
  topGaps: { id: number; name: string; missingMassPct: number }[];
}

export function computeScoring(
  matrix: MatrixRow[],
  params: ScoringParams
): ScoringSummary {
  const sumW = params.rawWeights.reduce((a, b) => a + b, 0) || 1;
  const normW = params.rawWeights.map((w) => w / sumW);
  const partialVal = params.partialScore ?? 5;

  const costEstimates = estimateMonthlyCost(
    params.meetings,
    params.minutesPerMeeting,
    params.isImport,
    params.assumeTingwuGift
  );

  // Resolve effective cell score for each row x 5 products
  const resolvedValues: (number | null)[][] = matrix.map((row) =>
    row.cells.map((cell, pIdx) => {
      if (cell.value === null || cell.value === undefined) return null;
      if (params.strictPrimaryOnly && !cell.primaryOnly) return null;

      if (row.id === 27 || cell.value === 'cost') {
        const est = costEstimates[pIdx];
        if (est.cny === null) return null;
        return Math.max(0, 10 * (1 - est.cny / params.anchor));
      }

      if (typeof cell.value === 'number') {
        if (cell.value === 5) return partialVal;
        return cell.value;
      }
      return null;
    })
  );

  // Common indicators: all 5 products have non-null score AND dimension weight > 0
  const commonIndices: number[] = [];
  let commonMass = 0;
  matrix.forEach((row, rIdx) => {
    const dimW = normW[row.group_idx];
    if (dimW <= 0) return;
    if (resolvedValues[rIdx].every((v) => v !== null)) {
      commonIndices.push(rIdx);
      commonMass += dimW * (row.weight / 100);
    }
  });

  const commonIndicators = commonIndices.map((rIdx) => {
    const row = matrix[rIdx];
    const mass = normW[row.group_idx] * (row.weight / 100);
    return {
      id: row.id,
      name: row.name,
      groupName: row.group_name,
      effWeightPct: commonMass > 0 ? (mass / commonMass) * 100 : 0,
    };
  });

  const results: ProductScoreResult[] = PRODUCTS.map((product, pIdx) => {
    let low = 0;
    let covered = 0;
    let commonWeighted = 0;

    const dimCov = [0, 0, 0, 0, 0, 0];
    const dimLow = [0, 0, 0, 0, 0, 0];

    matrix.forEach((row, rIdx) => {
      const g = row.group_idx;
      const indFrac = row.weight / 100;
      const globalW = normW[g] * indFrac;
      const val = resolvedValues[rIdx][pIdx];

      if (val !== null) {
        low += globalW * val;
        covered += globalW;
        dimCov[g] += indFrac;
        dimLow[g] += indFrac * val;
      }
    });

    commonIndices.forEach((rIdx) => {
      const row = matrix[rIdx];
      const mass = normW[row.group_idx] * (row.weight / 100);
      const val = resolvedValues[rIdx][pIdx] ?? 0;
      commonWeighted += mass * val;
    });

    const high = low + (1 - covered) * 10;
    const commonScore = commonMass > 0 ? commonWeighted / commonMass : null;

    return {
      product,
      low,
      high,
      coveredWeightPct: covered * 100,
      commonScore,
      monthlyCost: costEstimates[pIdx].cny,
      conditionalZero: costEstimates[pIdx].conditionalZero,
      dimCoverage: dimCov.map((c) => Math.round(c * 100)),
      dimIntervals: dimLow.map((dl, g) => ({
        low: dl,
        high: dl + (1 - dimCov[g]) * 10,
      })),
    };
  });

  // Leaders on commonScore (within 1e-8 tie tolerance)
  const validCommon = results.filter((r) => r.commonScore !== null);
  let leaders: ProductName[] = [];
  if (validCommon.length > 0) {
    const maxScore = Math.max(...validCommon.map((r) => r.commonScore as number));
    leaders = validCommon
      .filter((r) => Math.abs((r.commonScore as number) - maxScore) < 1e-6)
      .map((r) => r.product);
  }

  // Top missing evidence gaps by weighted impact
  const topGaps = matrix
    .map((row, rIdx) => {
      const missingCount = resolvedValues[rIdx].filter((v) => v === null).length;
      const massPct = normW[row.group_idx] * row.weight * (missingCount / 5);
      return { id: row.id, name: row.name, missingMassPct: massPct };
    })
    .filter((g) => g.missingMassPct > 0.01)
    .sort((a, b) => b.missingMassPct - a.missingMassPct)
    .slice(0, 4);

  return {
    normalizedWeights: normW,
    results,
    commonIndicators,
    commonCoveragePct: commonMass * 100,
    leaders,
    topGaps,
  };
}

export interface SensitivityReport {
  perturbationsTotal: number;
  perturbationsUnchanged: number;
  strictCommonCount: number;
  strictLeaders: ProductName[];
  partial3Leaders: ProductName[];
  partial7Leaders: ProductName[];
  withGiftLeaders: ProductName[];
  looChangedCount: number;
  looTotal: number;
  looChangedNames: string[];
}

export function runSensitivity(
  matrix: MatrixRow[],
  params: ScoringParams,
  base: ScoringSummary
): SensitivityReport {
  const baseKey = base.leaders.join('|');
  let total = 0;
  let unchanged = 0;

  params.rawWeights.forEach((w, idx) => {
    if (w <= 0) return;
    for (const factor of [0.8, 1.2]) {
      total++;
      const nextW = [...params.rawWeights];
      nextW[idx] = w * factor;
      const res = computeScoring(matrix, { ...params, rawWeights: nextW });
      if (res.leaders.join('|') === baseKey) unchanged++;
    }
  });

  const strictRes = computeScoring(matrix, { ...params, strictPrimaryOnly: true });
  const p3Res = computeScoring(matrix, { ...params, partialScore: 3 });
  const p7Res = computeScoring(matrix, { ...params, partialScore: 7 });
  const giftRes = computeScoring(matrix, { ...params, assumeTingwuGift: true });

  // Leave-one-out over common indicators
  const looChangedNames: string[] = [];
  if (base.commonIndicators.length >= 2) {
    for (const ci of base.commonIndicators) {
      const subMatrix = matrix.filter((r) => r.id !== ci.id);
      const res = computeScoring(subMatrix, params);
      if (res.leaders.join('|') !== baseKey) {
        looChangedNames.push(ci.name);
      }
    }
  }

  return {
    perturbationsTotal: total,
    perturbationsUnchanged: unchanged,
    strictCommonCount: strictRes.commonIndicators.length,
    strictLeaders: strictRes.leaders,
    partial3Leaders: p3Res.leaders,
    partial7Leaders: p7Res.leaders,
    withGiftLeaders: giftRes.leaders,
    looChangedCount: looChangedNames.length,
    looTotal: base.commonIndicators.length,
    looChangedNames,
  };
}
