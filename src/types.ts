export type ProductName =
  | '腾讯会议'
  | '飞书妙记'
  | '钉钉 AI 听记'
  | '讯飞听见'
  | '通义听悟';

export interface SourceRecord {
  id: string;
  url: string;
  label: string;
  grade: 'A' | 'B' | 'C' | 'D' | string;
  legacy_ids: string[];
  rounds: string[];
}

export interface MatrixCell {
  product: ProductName;
  status: string;
  detail: string;
  sources: string[];
  previous?: string;
  value: number | 'cost' | null;
  r4_value?: number | 'cost' | null;
  grade?: string;
  primaryOnly?: boolean;
  reason?: string;
  updated_in_consolidation?: boolean;
}

export interface MatrixRow {
  id: number;
  category: string;
  group_idx: number;
  group_name: string;
  name: string;
  weight: number;
  rubric: string;
  tier: 'baseline' | 'differentiator' | 'empirical';
  cells: MatrixCell[];
}

export interface ScenarioItem {
  name: string;
  weights: number[];
  default_hours: number;
  default_input: '直接录音' | '文件导入';
  job: string;
  primary_pick: ProductName;
  alternative_pick: ProductName;
  reason: string;
  switch_if: string;
  verify_checklist: string;
  refs: string[];
}

export interface FeedbackRecord {
  id: string;
  group_id: string;
  legacy_group_id: string;
  sample_group: string;
  product: ProductName;
  date: string;
  type: string;
  sentiment: string;
  theme: string;
  summary: string;
  audit_note: string;
  channel: string;
  location: string;
  url: string;
}

export interface PrototypeCase {
  title: string;
  lines: string[];
  owner: string;
  due: string;
  state: string;
  reason: string;
}

export const PRODUCTS: ProductName[] = [
  '腾讯会议',
  '飞书妙记',
  '钉钉 AI 听记',
  '讯飞听见',
  '通义听悟',
];

export const PRODUCT_META: Record<
  ProductName,
  {
    short: string;
    color: string;
    softBg: string;
    border: string;
    shape: 'circle' | 'square' | 'diamond' | 'triangle' | 'hex';
  }
> = {
  腾讯会议: {
    short: '腾讯会议',
    color: '#2563EB',
    softBg: '#EFF6FF',
    border: '#BFDBFE',
    shape: 'circle',
  },
  飞书妙记: {
    short: '飞书妙记',
    color: '#0D9488',
    softBg: '#F0FDFA',
    border: '#99F6E4',
    shape: 'square',
  },
  '钉钉 AI 听记': {
    short: '钉钉听记',
    color: '#6D28D9',
    softBg: '#F5F3FF',
    border: '#DDD6FE',
    shape: 'diamond',
  },
  讯飞听见: {
    short: '讯飞听见',
    color: '#D97706',
    softBg: '#FFFBEB',
    border: '#FDE68A',
    shape: 'triangle',
  },
  通义听悟: {
    short: '通义听悟',
    color: '#BE185D',
    softBg: '#FDF2F8',
    border: '#FBCFE8',
    shape: 'hex',
  },
};
