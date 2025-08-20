import { supabase } from './supabaseClient';

export type CarbonRow = {
  id?: string;
  user_id?: string | null;
  travel_co2: number;
  electricity_co2: number;
  food_co2: number;
  total_co2: number;
  created_at?: string;
};

const LS_KEY = 'carbon_data';

function lsRead(): CarbonRow[] {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}
function lsWrite(rows: CarbonRow[]) {
  try { localStorage.setItem(LS_KEY, JSON.stringify(rows)); } catch {}
}

export async function saveCarbonData(row: CarbonRow) {
  // Try Supabase insert
  try {
    const { data: { session } } = await supabase.auth.getSession();
    const userId = session?.user?.id || null;
    const payload = { ...row, user_id: userId };
    const { error } = await supabase.from('carbon_data').insert(payload);
    if (!error) return { ok: true, via: 'supabase' as const };
  } catch {}
  // Fallback: localStorage
  const list = lsRead();
  list.push({ ...row, created_at: new Date().toISOString() });
  lsWrite(list);
  return { ok: true, via: 'local' as const };
}

export async function fetchHistory(limit = 50): Promise<CarbonRow[]> {
  // Try Supabase for current user
  try {
    const { data: { session } } = await supabase.auth.getSession();
    const userId = session?.user?.id;
    if (userId) {
      const { data, error } = await supabase
        .from('carbon_data')
        .select('id, user_id, travel_co2, electricity_co2, food_co2, total_co2, created_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(limit);
      if (!error && data) return data as unknown as CarbonRow[];
    }
  } catch {}
  // Fallback local
  const list = lsRead().sort((a,b)=> (b.created_at||'').localeCompare(a.created_at||''));
  return list.slice(0, limit);
}

export function aggregateMonthly(rows: CarbonRow[]): { month: string; total: number }[] {
  const by: Record<string, number> = {};
  for (const r of rows) {
    const d = r.created_at ? new Date(r.created_at) : new Date();
    const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
    by[key] = (by[key] || 0) + (r.total_co2 || 0);
  }
  return Object.entries(by)
    .map(([month,total])=>({ month, total: Number(total.toFixed(2)) }))
    .sort((a,b)=> a.month.localeCompare(b.month));
}