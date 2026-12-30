import { useEffect, useState } from 'react';
import { AlertCircle, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { LogActivityModal } from '../components/LogActivityModal';
import { SeedlingLoader } from '../components/nature/SeedlingLoader';
import { WaterRippleButton } from '../components/nature/WaterRippleButton';
import { useAuth } from '../context/AuthContext';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { api, getApiErrorMessage } from '../services/api';
import type { ActivityItem } from '../types';

export function ActivitiesPage() {
  const { user, isDemoMode } = useAuth();
  const [items, setItems] = useState<ActivityItem[]>([]);
  const [category, setCategory] = useState('all');
  const [range, setRange] = useState<'all' | 'today' | 'week' | 'month'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  async function loadActivities() {
    if (isDemoMode) {
      try {
        const raw = JSON.parse(localStorage.getItem('ecopulse-demo-activities') || '[]');
        const rows = Array.isArray(raw) ? raw : [];
        const mapped: ActivityItem[] = rows.map((r: {
          id: string;
          title: string;
          category: string;
          quantity: number;
          unit: string;
          co2eKgSaved?: number;
          waterLitresSaved?: number;
          performedAt: string;
        }) => ({
          id: r.id,
          title: r.title,
          description: '',
          category: r.category,
          quantity: Number(r.quantity),
          unit: r.unit,
          baseline: 'Demo estimate',
          isPublic: false,
          isDemo: true,
          performedAt: r.performedAt,
          impactRecord: {
            id: `ir-${r.id}`,
            inputQuantity: Number(r.quantity),
            unit: r.unit,
            factorValue: 0,
            factorUnit: 'kg CO2e/unit',
            co2eKgSaved: Number(r.co2eKgSaved ?? 0),
            waterLitresSaved: Number(r.waterLitresSaved ?? 0),
            wasteKgAvoided: 0,
            kwhSaved: 0,
            factorSource: 'EcoPulse demo estimate',
            factorVersion: 'demo',
            assumptions: 'Stored in local browser demo storage',
            isEstimate: true,
          },
          sdgLinks: [],
        }));
        setItems(mapped);
      } catch {
        setItems([]);
      }
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');
    try {
      if (isSupabaseConfigured && supabase && user) {
        let query = supabase
          .from('activities')
          .select('*')
          .eq('user_id', user.id)
          .order('performed_at', { ascending: false });

        if (category !== 'all') {
          query = query.eq('category', category);
        }
        if (range !== 'all') {
          const now = new Date();
          const since =
            range === 'today'
              ? new Date(now.getFullYear(), now.getMonth(), now.getDate())
              : range === 'week'
              ? new Date(Date.now() - 7 * 86400000)
              : new Date(Date.now() - 30 * 86400000);
          query = query.gte('performed_at', since.toISOString());
        }

        const { data, error: loadErr } = await query;
        if (loadErr) throw new Error(loadErr.message);

        const mapped: ActivityItem[] = (data ?? []).map((r) => ({
          id: r.id,
          title: r.title,
          description: r.description ?? '',
          category: r.category,
          quantity: Number(r.quantity),
          unit: r.unit,
          baseline: 'Factor-based estimate',
          isPublic: Boolean(r.is_public),
          isDemo: false,
          performedAt: r.performed_at,
          impactRecord: {
            id: `ir-${r.id}`,
            inputQuantity: Number(r.quantity),
            unit: r.unit,
            factorValue: Number(r.quantity) ? Number(r.co2e_kg_estimate ?? 0) / Number(r.quantity) : 0,
            factorUnit: 'kg CO2e/unit',
            co2eKgSaved: Number(r.co2e_kg_estimate ?? 0),
            waterLitresSaved: Number(r.water_litres_saved ?? 0),
            wasteKgAvoided: Number(r.waste_kg_avoided ?? 0),
            kwhSaved: 0,
            factorSource: 'EcoPulse factor engine',
            factorVersion: '2024.1',
            assumptions: 'Calculated estimate from published factors',
            isEstimate: true,
          },
          sdgLinks: Array.isArray(r.sdg_numbers) ? r.sdg_numbers.map((n: number) => ({ sdgNumber: n })) : [],
        }));
        setItems(mapped);
        return;
      }

      const res = await api.get<{ items: ActivityItem[] }>(`/activities?page=1&limit=50&category=${category}`);
      setItems(res.data.items);
    } catch (err) {
      setError(err instanceof Error && isSupabaseConfigured ? err.message : getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadActivities();
  }, [category, range, isDemoMode, user?.id]);

  async function handleDelete(id: string) {
    if (isDemoMode) {
      const next = items.filter((a) => a.id !== id);
      setItems(next);
      return;
    }
    try {
      if (isSupabaseConfigured && supabase && user) {
        const { error: delErr } = await supabase
          .from('activities')
          .delete()
          .eq('id', id)
          .eq('user_id', user.id);
        if (delErr) throw new Error(delErr.message);
      } else {
        await api.delete(`/activities/${id}`);
      }
      void loadActivities();
    } catch (err) {
      setError(err instanceof Error && isSupabaseConfigured ? err.message : getApiErrorMessage(err));
    }
  }

  return (
    <AppLayout onQuickLog={() => setModalOpen(true)}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#163D2B]">Activity History</h1>
            <p className="text-sm text-[#5C6E63]">Newest completed actions first with transparent impact estimates.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={range}
              onChange={(e) => setRange(e.target.value as typeof range)}
              aria-label="Filter by time period"
              className="eco-input !w-auto text-xs font-semibold"
            >
              <option value="all">All time</option>
              <option value="today">Today</option>
              <option value="week">This week</option>
              <option value="month">This month</option>
            </select>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label="Filter by category"
              className="eco-input !w-auto text-xs font-semibold"
            >
              <option value="all">All categories</option>
              <option value="transport">Transport</option>
              <option value="water">Water</option>
              <option value="waste">Waste</option>
              <option value="energy">Energy</option>
              <option value="food">Food</option>
              <option value="nature">Nature</option>
            </select>
            <WaterRippleButton
              type="button"
              variant="primary"
              onClick={() => setModalOpen(true)}
              className="px-4 py-2.5 rounded-xl text-xs font-bold min-h-[44px]"
            >
              <Plus className="w-4 h-4" /> Log Activity
            </WaterRippleButton>
          </div>
        </div>

        {error && (
          <div role="alert" className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800 flex items-center justify-between gap-3">
            <span className="flex items-center gap-2"><AlertCircle className="w-4 h-4 shrink-0" /> {error}</span>
            <button type="button" onClick={() => void loadActivities()} className="inline-flex items-center gap-1 text-xs font-bold underline">
              <RefreshCw className="w-3.5 h-3.5" /> Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="rounded-3xl bg-white border border-[#DCE8D5] p-8">
            <SeedlingLoader label="Loading your activity history..." />
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-3xl bg-white border border-[#DCE8D5] p-10 text-center space-y-3">
            <h2 className="text-lg font-bold text-[#163D2B]">No completed activities yet</h2>
            <p className="text-sm text-[#5C6E63]">
              Completed sustainable activities will appear here automatically with their environmental estimates.
            </p>
          </div>
        ) : (
          <div className="rounded-3xl bg-white border border-[#DCE8D5] divide-y divide-[#EEF1EC] overflow-hidden">
            {items.map((a) => (
              <div key={a.id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F7F5EA]/60 transition-colors">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-sm text-[#163D2B]">{a.title}</span>
                    <span className="px-2 py-0.5 rounded-full bg-[#DCE8D5] text-[#163D2B] text-[10px] font-bold uppercase">
                      {a.category}
                    </span>
                    {a.sdgLinks && a.sdgLinks.length > 0 && (
                      <span className="text-[10px] font-bold text-[#245A3B]">
                        SDG {a.sdgLinks.map((s) => s.sdgNumber).join(', ')}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-[#5C6E63]">
                    {a.quantity} {a.unit} · {new Date(a.performedAt).toLocaleString()}
                  </div>
                  {a.impactRecord && (
                    <div className="text-[11px] text-[#5C6E63]">
                      Est. {a.impactRecord.co2eKgSaved} kg CO₂e · {a.impactRecord.waterLitresSaved} L water · {a.impactRecord.wasteKgAvoided} kg waste
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => void handleDelete(a.id)}
                  aria-label={`Delete ${a.title}`}
                  className="self-start sm:self-center p-2 rounded-xl text-[#5C6E63] hover:bg-red-50 hover:text-red-700 min-w-[40px] min-h-[40px] grid place-items-center"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
      <LogActivityModal open={modalOpen} onClose={() => setModalOpen(false)} onLogged={() => void loadActivities()} />
    </AppLayout>
  );
}
