import { Mood, Step, STEPS } from './data';
import { Tier } from './realCourse';
import { DateRecord } from './storage';

// 두 사람 기준 한 단계 예상 비용 (기록이 없을 때)
const DEFAULT_COST: Record<Step, number> = { 카페: 12000, 놀거리: 25000, 식사: 40000, 밤: 30000 };
// 싼 곳(저예산 키워드)으로 바꾸면 대략 몇 배가 되는지
const CHEAP_FACTOR: Record<Step, number> = { 카페: 0.7, 놀거리: 0.2, 식사: 0.5, 밤: 0.4 };
// 코스 단계 ↔ 정산 기록 종류
const STEP_CAT: Record<Step, string> = { 카페: '카페', 놀거리: '놀거리', 식사: '식사', 밤: '기타' };

export type BudgetPlan = {
  steps: Step[];
  tiers: Partial<Record<Step, Tier>>;
  est: Record<Step, number>; // 고른 단계별 예상 비용
  total: number;
  over: boolean; // 다 줄여도 예산을 넘는지
  fromHistory: Step[]; // 정산 기록을 참고한 단계
};

// 정산 기록에서 데이트 한 번에 종류별로 평균 얼마 썼는지
export function historyAverages(records: DateRecord[]) {
  const sum: Record<string, number> = {};
  const n: Record<string, number> = {};
  for (const r of records) {
    const per: Record<string, number> = {};
    for (const c of r.costs ?? []) per[c.category] = (per[c.category] ?? 0) + (c.amount || 0);
    for (const [k, v] of Object.entries(per)) {
      if (v <= 0) continue;
      sum[k] = (sum[k] ?? 0) + v;
      n[k] = (n[k] ?? 0) + 1;
    }
  }
  const avg: Record<string, number> = {};
  for (const k of Object.keys(sum)) avg[k] = sum[k] / n[k];
  return avg;
}

export function planBudget(budget: number, records: DateRecord[], mood: Mood | null): BudgetPlan {
  const avg = historyAverages(records);
  const fromHistory = STEPS.filter((s) => avg[STEP_CAT[s]] != null);
  const normal = (s: Step) => Math.round(avg[STEP_CAT[s]] ?? DEFAULT_COST[s]);
  const cost = (s: Step, t: Tier) => Math.round(t === 'cheap' ? normal(s) * CHEAP_FACTOR[s] : normal(s));

  let steps: Step[] = [...STEPS];
  const tiers: Partial<Record<Step, Tier>> = {};
  if (mood === '저예산') for (const s of STEPS) tiers[s] = 'cheap';
  const total = () => steps.reduce((a, s) => a + cost(s, tiers[s] ?? 'normal'), 0);

  // 1) 아끼는 금액이 큰 단계부터 싼 곳으로
  while (total() > budget) {
    const cand = steps.filter((s) => (tiers[s] ?? 'normal') === 'normal').sort((a, b) => cost(b, 'normal') - cost(b, 'cheap') - (cost(a, 'normal') - cost(a, 'cheap')));
    if (!cand.length) break;
    tiers[cand[0]] = 'cheap';
  }
  // 2) 그래도 넘으면 밤 → 놀거리 순서로 빼기 (카페·식사는 남김)
  for (const drop of ['밤', '놀거리'] as Step[]) {
    if (total() <= budget) break;
    steps = steps.filter((s) => s !== drop);
  }

  const est = {} as Record<Step, number>;
  for (const s of steps) est[s] = cost(s, tiers[s] ?? 'normal');
  return { steps, tiers, est, total: total(), over: total() > budget, fromHistory };
}
