import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Award,
  Check,
  Crown,
  Download,
  Loader2,
  Mail,
  MapPin,
  Plus,
  Search,
  Settings2,
  Sparkles,
  Trash2,
  Trees,
  UserMinus,
  Users,
  X,
} from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { NatureAtmosphere } from '../components/nature/NatureAtmosphere';
import { OrganicCard } from '../components/nature/OrganicCard';
import { SeedlingLoader } from '../components/nature/SeedlingLoader';
import { WaterRippleButton } from '../components/nature/WaterRippleButton';
import { useAuth } from '../context/AuthContext';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { api, getApiErrorMessage } from '../services/api';
import type { CommunityItem } from '../types';

interface WeeklyReportData {
  id: string;
  title: string;
  summary: string;
  highlights: string[];
  disclaimer?: string;
}

interface MemberRow {
  userId: string;
  role: string;
  name: string;
  email: string;
  city: string | null;
  country: string | null;
}

interface InvitationRow {
  id: string;
  communityId: string;
  communityName?: string;
  inviteeEmail: string;
  status: string;
  createdAt: string;
}

function parseCoord(raw: string, min: number, max: number, label: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < min || num > max) {
    throw new Error(`${label} must be a number between ${min} and ${max}.`);
  }
  return num;
}

export function CommunitiesPage() {
  const { user, isDemoMode } = useAuth();
  const [communities, setCommunities] = useState<CommunityItem[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [showCreate, setShowCreate] = useState(false);

  // Create form
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [country, setCountry] = useState('');
  const [region, setRegion] = useState('');
  const [city, setCity] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [creating, setCreating] = useState(false);

  // Incoming invitations for current user
  const [myInvites, setMyInvites] = useState<InvitationRow[]>([]);

  // Owner/admin management drawer state
  const [managingId, setManagingId] = useState<string | null>(null);
  const [manageLoading, setManageLoading] = useState(false);
  const [manageMembers, setManageMembers] = useState<MemberRow[]>([]);
  const [manageInvites, setManageInvites] = useState<InvitationRow[]>([]);
  const [inviteEmail, setInviteEmail] = useState('');
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editRegion, setEditRegion] = useState('');
  const [editCountry, setEditCountry] = useState('');
  const [editLat, setEditLat] = useState('');
  const [editLng, setEditLng] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Selected community report
  const [report, setReport] = useState<WeeklyReportData | null>(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportLoadingId, setReportLoadingId] = useState<string | null>(null);
  const [reportLoadingName, setReportLoadingName] = useState<string>('');
  const reportRef = useRef<HTMLDivElement | null>(null);

  async function loadCommunities() {
    setLoading(true);
    setError('');
    try {
      if (isSupabaseConfigured && supabase) {
        let query = supabase
          .from('communities')
          .select('*, community_memberships(user_id)')
          .eq('is_public', true)
          .order('created_at', { ascending: false });

        if (search.trim()) {
          query = query.ilike('name', `%${search.trim()}%`);
        }

        const { data: rows, error: loadErr } = await query;
        if (loadErr) throw new Error(loadErr.message);

        // Use server-side Postgres RPC aggregation to avoid 1,000-row truncation & reduce payload
        const impactByCommunity = new Map<
          string,
          { count: number; co2: number; water: number; waste: number }
        >();
        const { data: rpcStats } = await supabase.rpc('get_community_impact_stats');
        for (const s of (rpcStats ?? []) as Array<{
          community_id: string;
          action_count: number;
          co2e_kg: number;
          water_litres: number;
          waste_kg: number;
        }>) {
          impactByCommunity.set(s.community_id, {
            count: Number(s.action_count) || 0,
            co2: Number(s.co2e_kg) || 0,
            water: Number(s.water_litres) || 0,
            waste: Number(s.waste_kg) || 0,
          });
        }

        const mapped: CommunityItem[] = (rows ?? []).map((row) => {
          const members = Array.isArray(row.community_memberships) ? row.community_memberships : [];
          const st = impactByCommunity.get(row.id) ?? { count: 0, co2: 0, water: 0, waste: 0 };

          return {
            id: row.id,
            name: row.name,
            slug: row.slug,
            description: row.description ?? '',
            country: row.country ?? null,
            region: row.region ?? null,
            city: row.city ?? null,
            latitude: row.latitude !== null && row.latitude !== undefined ? Number(row.latitude) : null,
            longitude: row.longitude !== null && row.longitude !== undefined ? Number(row.longitude) : null,
            creatorId: row.creator_id ?? null,
            isPublic: Boolean(row.is_public),
            isDemo: false,
            memberCount: members.length,
            activityCount: st.count,
            isMember: Boolean(user && members.some((m: { user_id: string }) => m.user_id === user.id)),
            impact: {
              co2eKgSaved: Number(st.co2.toFixed(1)),
              waterLitresSaved: Math.round(st.water),
              wasteKgAvoided: Number(st.waste.toFixed(1)),
            },
          };
        });
        setCommunities(mapped);
        return;
      }

      const res = await api.get<CommunityItem[]>(`/communities?q=${encodeURIComponent(search)}`);
      setCommunities(res.data);
    } catch (err) {
      setError(err instanceof Error && isSupabaseConfigured ? err.message : getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function loadMyInvitations() {
    if (!isSupabaseConfigured || !supabase || !user?.email) {
      setMyInvites([]);
      return;
    }
    try {
      const { data: invs, error: invErr } = await supabase
        .from('community_invitations')
        .select('id, community_id, invitee_email, status, created_at')
        .eq('invitee_email', user.email.toLowerCase())
        .eq('status', 'pending')
        .order('created_at', { ascending: false });
      if (invErr || !invs || invs.length === 0) {
        setMyInvites([]);
        return;
      }
      const communityIds = Array.from(new Set(invs.map((i) => i.community_id)));
      const { data: comms } = await supabase
        .from('communities')
        .select('id, name')
        .in('id', communityIds);
      const nameMap = new Map((comms ?? []).map((c) => [c.id, c.name]));
      setMyInvites(
        invs.map((i) => ({
          id: i.id,
          communityId: i.community_id,
          communityName: nameMap.get(i.community_id) ?? 'EcoPulse Community',
          inviteeEmail: i.invitee_email,
          status: i.status,
          createdAt: i.created_at,
        }))
      );
    } catch {
      setMyInvites([]);
    }
  }

  useEffect(() => {
    const t = setTimeout(() => void loadCommunities(), 250);
    return () => clearTimeout(t);
  }, [search, user?.id]);

  useEffect(() => {
    void loadMyInvitations();
  }, [user?.id, user?.email]);

  async function openManage(c: CommunityItem) {
    if (managingId === c.id) {
      setManagingId(null);
      return;
    }
    setManagingId(c.id);
    setEditName(c.name);
    setEditDescription(c.description);
    setEditCity(c.city ?? '');
    setEditRegion(c.region ?? '');
    setEditCountry(c.country ?? '');
    setEditLat(c.latitude !== null && c.latitude !== undefined ? String(c.latitude) : '');
    setEditLng(c.longitude !== null && c.longitude !== undefined ? String(c.longitude) : '');
    setInviteEmail('');
    setNotice('');
    setError('');

    if (!isSupabaseConfigured || !supabase) return;
    setManageLoading(true);
    try {
      const [{ data: memRows, error: memErr }, { data: invRows }] = await Promise.all([
        supabase
          .from('community_memberships')
          .select('user_id, role')
          .eq('community_id', c.id),
        supabase
          .from('community_invitations')
          .select('id, community_id, invitee_email, status, created_at')
          .eq('community_id', c.id)
          .eq('status', 'pending')
          .order('created_at', { ascending: false }),
      ]);
      if (memErr) throw new Error(memErr.message);

      const userIds = (memRows ?? []).map((m) => m.user_id);
      let profileMap = new Map<string, { name: string; email: string; city: string | null; country: string | null }>();
      if (userIds.length > 0) {
        const { data: profs } = await supabase
          .from('profiles')
          .select('id, name, email, city, country')
          .in('id', userIds);
        profileMap = new Map(
          (profs ?? []).map((p) => [
            p.id,
            {
              name: p.name || 'EcoPulse Member',
              email: p.email || '',
              city: p.city ?? null,
              country: p.country ?? null,
            },
          ])
        );
      }

      setManageMembers(
        (memRows ?? []).map((m) => {
          const p = profileMap.get(m.user_id);
          return {
            userId: m.user_id,
            role: m.role || 'member',
            name: p?.name ?? 'Member',
            email: p?.email ?? '',
            city: p?.city ?? null,
            country: p?.country ?? null,
          };
        })
      );
      setManageInvites(
        (invRows ?? []).map((i) => ({
          id: i.id,
          communityId: i.community_id,
          inviteeEmail: i.invitee_email,
          status: i.status,
          createdAt: i.created_at,
        }))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load community management details.');
    } finally {
      setManageLoading(false);
    }
  }

  async function handleSaveEdit(e: React.FormEvent, c: CommunityItem) {
    e.preventDefault();
    if (!isSupabaseConfigured || !supabase) return;
    setSavingEdit(true);
    setError('');
    setNotice('');
    try {
      const lat = parseCoord(editLat, -90, 90, 'Latitude');
      const lng = parseCoord(editLng, -180, 180, 'Longitude');
      if ((lat === null) !== (lng === null)) {
        throw new Error('Provide both latitude and longitude, or leave both blank.');
      }

      const { error: updErr } = await supabase
        .from('communities')
        .update({
          name: editName.trim(),
          description: editDescription.trim(),
          city: editCity.trim() || null,
          region: editRegion.trim() || null,
          country: editCountry.trim() || null,
          latitude: lat,
          longitude: lng,
        })
        .eq('id', c.id);
      if (updErr) throw new Error(updErr.message);

      setNotice('Community details updated.');
      await loadCommunities();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update community.');
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleRemoveMember(c: CommunityItem, member: MemberRow) {
    if (!isSupabaseConfigured || !supabase) return;
    if (member.userId === c.creatorId) return;
    const confirmed = window.confirm(`Remove ${member.name} from ${c.name}?`);
    if (!confirmed) return;

    setError('');
    setNotice('');
    try {
      const { error: delErr } = await supabase
        .from('community_memberships')
        .delete()
        .eq('community_id', c.id)
        .eq('user_id', member.userId);
      if (delErr) throw new Error(delErr.message);

      setManageMembers((prev) => prev.filter((m) => m.userId !== member.userId));
      setNotice(`${member.name} was removed from the community.`);
      await loadCommunities();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove member.');
    }
  }

  async function handleSendInvite(e: React.FormEvent, c: CommunityItem) {
    e.preventDefault();
    if (!isSupabaseConfigured || !supabase || !user) return;
    const email = inviteEmail.trim().toLowerCase();
    if (!email || !email.includes('@')) {
      setError('Enter a valid email address to invite.');
      return;
    }

    setError('');
    setNotice('');
    try {
      const { data: inserted, error: invErr } = await supabase
        .from('community_invitations')
        .insert({
          community_id: c.id,
          inviter_id: user.id,
          invitee_email: email,
          status: 'pending',
        })
        .select('id, community_id, invitee_email, status, created_at')
        .single();

      if (invErr) {
        if (invErr.code === '23505') {
          throw new Error('An invitation has already been sent to that email for this community.');
        }
        throw new Error(invErr.message);
      }

      if (inserted) {
        setManageInvites((prev) => [
          {
            id: inserted.id,
            communityId: inserted.community_id,
            inviteeEmail: inserted.invitee_email,
            status: inserted.status,
            createdAt: inserted.created_at,
          },
          ...prev,
        ]);
      }
      setInviteEmail('');
      setNotice(`Invitation sent to ${email}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send invitation.');
    }
  }

  async function handleCancelInvite(inviteId: string) {
    if (!isSupabaseConfigured || !supabase) return;
    setError('');
    try {
      const { error: updErr } = await supabase
        .from('community_invitations')
        .update({ status: 'cancelled' })
        .eq('id', inviteId);
      if (updErr) throw new Error(updErr.message);
      setManageInvites((prev) => prev.filter((i) => i.id !== inviteId));
      setNotice('Invitation cancelled.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not cancel invitation.');
    }
  }

  async function handleRespondInvite(inv: InvitationRow, accept: boolean) {
    if (!isSupabaseConfigured || !supabase || !user) return;
    setError('');
    setNotice('');
    try {
      if (accept) {
        const { error: joinErr } = await supabase.from('community_memberships').insert({
          community_id: inv.communityId,
          user_id: user.id,
          role: 'member',
        });
        if (joinErr && joinErr.code !== '23505') throw new Error(joinErr.message);
      }
      const { error: updErr } = await supabase
        .from('community_invitations')
        .update({ status: accept ? 'accepted' : 'declined' })
        .eq('id', inv.id);
      if (updErr) throw new Error(updErr.message);

      setMyInvites((prev) => prev.filter((i) => i.id !== inv.id));
      setNotice(accept ? `Joined ${inv.communityName ?? 'community'}!` : 'Invitation declined.');
      if (accept) await loadCommunities();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not respond to invitation.');
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (isDemoMode) {
      setError('Sign in with a real account to create a community.');
      return;
    }
    if (creating) return;
    setCreating(true);
    setError('');
    setNotice('');
    try {
      const lat = parseCoord(latitude, -90, 90, 'Latitude');
      const lng = parseCoord(longitude, -180, 180, 'Longitude');
      if ((lat === null) !== (lng === null)) {
        throw new Error('Provide both latitude and longitude so your community appears on the Ripple Map, or leave both blank.');
      }

      if (isSupabaseConfigured && supabase && user) {
        const baseSlug = name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')
          .slice(0, 48);
        const slug = `${baseSlug || 'community'}-${Math.random().toString(36).slice(2, 6)}`;

        const { data: created, error: createErr } = await supabase
          .from('communities')
          .insert({
            name: name.trim(),
            slug,
            description: description.trim(),
            country: country.trim() || null,
            region: region.trim() || null,
            city: city.trim() || null,
            latitude: lat,
            longitude: lng,
            is_public: true,
            creator_id: user.id,
          })
          .select('id')
          .single();

        if (createErr) throw new Error(createErr.message);

        if (created?.id) {
          const { error: memErr } = await supabase.from('community_memberships').insert({
            community_id: created.id,
            user_id: user.id,
            role: 'admin',
          });
          if (memErr && memErr.code !== '23505') throw new Error(memErr.message);
        }

        setName('');
        setDescription('');
        setCountry('');
        setRegion('');
        setCity('');
        setLatitude('');
        setLongitude('');
        setShowCreate(false);
        setNotice(
          lat !== null && lng !== null
            ? 'Community created and pinned on the Ripple Map!'
            : 'Community created! Add coordinates under Manage anytime to show it on the Ripple Map.'
        );
        await loadCommunities();
        return;
      }

      await api.post('/communities', {
        name,
        description,
        country: country || undefined,
        city: city || undefined,
      });
      setName('');
      setDescription('');
      setShowCreate(false);
      await loadCommunities();
    } catch (err) {
      setError(err instanceof Error && isSupabaseConfigured ? err.message : getApiErrorMessage(err));
    } finally {
      setCreating(false);
    }
  }

  async function toggleMembership(c: CommunityItem) {
    if (isDemoMode) {
      setError('Sign in with a real account to join or leave communities.');
      return;
    }
    const isOwner = Boolean(user && c.creatorId === user.id);
    if (c.isMember && isOwner) {
      setNotice('As the owner of this community, use Manage to update details or members.');
      return;
    }
    setError('');
    setNotice('');
    try {
      if (isSupabaseConfigured && supabase && user) {
        if (c.isMember) {
          const { error: leaveErr } = await supabase
            .from('community_memberships')
            .delete()
            .eq('community_id', c.id)
            .eq('user_id', user.id);
          if (leaveErr) throw new Error(leaveErr.message);
          setNotice(`You left ${c.name}.`);
        } else {
          const { error: joinErr } = await supabase.from('community_memberships').insert({
            community_id: c.id,
            user_id: user.id,
            role: 'member',
          });
          if (joinErr) {
            if (joinErr.code === '23505') {
              setNotice(`You are already a member of ${c.name}.`);
              await loadCommunities();
              return;
            }
            throw new Error(joinErr.message);
          }
          setNotice(`Welcome to ${c.name}!`);
        }
        await loadCommunities();
        return;
      }

      if (c.isMember) {
        await api.delete(`/communities/${c.id}/leave`);
      } else {
        await api.post(`/communities/${c.id}/join`);
      }
      await loadCommunities();
    } catch (err) {
      setError(err instanceof Error && isSupabaseConfigured ? err.message : getApiErrorMessage(err));
    }
  }

  async function generateReport(communityId: string) {
    if (isDemoMode) {
      setError('Sign in with a real account and GEMINI_API_KEY configured to generate AI community reports.');
      return;
    }
    const target = communities.find((item) => item.id === communityId);
    setReportLoading(true);
    setReportLoadingId(communityId);
    setReportLoadingName(target?.name || 'Community');
    setReport(null);
    setError('');
    setTimeout(() => {
      reportRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 50);
    try {
      if (isSupabaseConfigured && supabase && target) {
        const locationText = [target.city, target.region, target.country].filter(Boolean).join(', ') || 'Global';
        const statsSummary = `Community: ${target.name} (${locationText}). Members: ${target.memberCount}. Total logged actions: ${target.activityCount}. Est. CO2e avoided: ${target.impact.co2eKgSaved} kg. Est. water saved: ${target.impact.waterLitresSaved} L. Est. waste avoided: ${target.impact.wasteKgAvoided} kg.`;
        const { data, error: fnErr } = await supabase.functions.invoke<{
          reply?: string;
          suggestedAction?: string;
          relatedSdgs?: number[];
          error?: string;
        }>('ai-eco-coach', {
          body: {
            message: `Write a short encouraging weekly impact report for this community with one concrete next-week goal based strictly on these stats.`,
            recentActivities: statsSummary,
          },
        });

        if (fnErr) {
          let detailed = fnErr.message;
          try {
            const ctx = (fnErr as unknown as { context?: Response }).context;
            if (ctx && typeof ctx.json === 'function') {
              const errJson = (await ctx.json()) as { error?: string };
              if (errJson?.error) detailed = errJson.error;
            }
          } catch {
            // keep default error
          }
          throw new Error(detailed);
        }
        if (data?.error) throw new Error(data.error);

        const highlights = [
          `${target.memberCount} ${target.memberCount === 1 ? 'member' : 'members'} contributing (${locationText})`,
          `${target.activityCount} logged sustainable ${target.activityCount === 1 ? 'action' : 'actions'}`,
          `${target.impact.co2eKgSaved} kg est. CO₂e avoided · ${target.impact.waterLitresSaved} L water saved · ${target.impact.wasteKgAvoided} kg waste avoided`,
        ];
        if (data?.suggestedAction) {
          highlights.push(`Next goal: ${data.suggestedAction}`);
        }
        if (Array.isArray(data?.relatedSdgs) && data.relatedSdgs.length > 0) {
          highlights.push(`Related UN SDGs: ${data.relatedSdgs.map((n) => `SDG ${n}`).join(', ')}`);
        }

        setReport({
          id: `${target.id}-${Date.now()}`,
          title: `${target.name} — AI Impact Report`,
          summary: data?.reply || 'Your community is building steady sustainability momentum together.',
          highlights,
          disclaimer: 'Environmental savings figures are factor-based estimates calculated from member-logged activities.',
        });
        return;
      }

      const res = await api.post<WeeklyReportData>('/ai/community-report', { communityId });
      setReport(res.data);
    } catch (err) {
      setError(err instanceof Error && isSupabaseConfigured ? err.message : getApiErrorMessage(err));
    } finally {
      setReportLoading(false);
      setReportLoadingId(null);
      setReportLoadingName('');
    }
  }

  function downloadImpactCard(c: CommunityItem) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="420" viewBox="0 0 800 420">
      <rect width="800" height="420" rx="24" fill="#123D30"/>
      <text x="48" y="64" fill="#A4E5B6" font-family="sans-serif" font-size="16" font-weight="bold">ECOPULSE COMMUNITY IMPACT CARD</text>
      <text x="48" y="114" fill="#FFFFFF" font-family="sans-serif" font-size="34" font-weight="bold">${c.name.replace(/[<>&]/g, '')}</text>
      <text x="48" y="150" fill="#D5E6DC" font-family="sans-serif" font-size="18">${[c.city, c.country].filter(Boolean).join(', ') || 'Global Community'}</text>
      <rect x="48" y="190" width="215" height="120" rx="16" fill="#1D5B47"/>
      <text x="68" y="235" fill="#A4E5B6" font-family="sans-serif" font-size="14">MEMBERS</text>
      <text x="68" y="280" fill="#FFFFFF" font-family="sans-serif" font-size="32" font-weight="bold">${c.memberCount}</text>
      <rect x="292" y="190" width="215" height="120" rx="16" fill="#1D5B47"/>
      <text x="312" y="235" fill="#A4E5B6" font-family="sans-serif" font-size="14">ACTIVITIES</text>
      <text x="312" y="280" fill="#FFFFFF" font-family="sans-serif" font-size="32" font-weight="bold">${c.activityCount}</text>
      <rect x="536" y="190" width="215" height="120" rx="16" fill="#1D5B47"/>
      <text x="556" y="235" fill="#A4E5B6" font-family="sans-serif" font-size="14">EST. CO2 AVOIDED</text>
      <text x="556" y="280" fill="#FFFFFF" font-family="sans-serif" font-size="32" font-weight="bold">${c.impact.co2eKgSaved} kg</text>
      <text x="48" y="372" fill="#B3CCB9" font-family="sans-serif" font-size="13">Small Actions. Massive Impact. *Environmental savings are factor-based estimates.</text>
    </svg>`;
    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${c.slug}-impact-card.svg`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const totalCommunityCo2 = communities.reduce((s, c) => s + c.impact.co2eKgSaved, 0).toFixed(1);
  const totalCommunityActions = communities.reduce((s, c) => s + c.activityCount, 0);

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Living Forest Community Hero */}
        <section className="relative overflow-hidden rounded-3xl text-[#F7F5EA] p-6 sm:p-8 shadow-sm">
          <NatureAtmosphere variant="forest" />
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-[#B9D9A8]/30 text-[#B9D9A8] text-[11px] font-bold uppercase tracking-wider">
                <Trees className="w-3.5 h-3.5" /> Forest Ecosystem · Collective Ripple
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold">Communities & Ripple Effect</h1>
              <p className="text-xs sm:text-sm text-[#DCE8D5] leading-relaxed">
                Community membership is optional — join a local group to amplify your ripple or start your own sustainability circle.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="px-4 py-2.5 rounded-2xl bg-white/10 border border-white/15 text-center">
                <div className="text-lg font-extrabold text-white">{totalCommunityActions.toLocaleString()}</div>
                <div className="text-[11px] text-[#B9D9A8]">Collective Actions</div>
              </div>
              <div className="px-4 py-2.5 rounded-2xl bg-white/10 border border-white/15 text-center">
                <div className="text-lg font-extrabold text-[#B9D9A8]">{totalCommunityCo2} kg</div>
                <div className="text-[11px] text-[#DCE8D5]">Est. CO₂e Avoided</div>
              </div>
              <WaterRippleButton
                type="button"
                variant="secondary"
                onClick={() => setShowCreate((s) => !s)}
                className="px-4 py-3 rounded-2xl text-xs font-bold min-h-[44px]"
              >
                <Plus className="w-4 h-4" /> Create Community
              </WaterRippleButton>
            </div>
          </div>
        </section>

        {error && (
          <div role="alert" className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {notice && (
          <div className="p-3.5 rounded-xl bg-[#E8F5EC] border border-[#CFE5D5] text-xs text-[#123D30] flex items-center gap-2">
            <Check className="w-4 h-4 text-[#25834D] shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        {myInvites.length > 0 && (
          <div className="rounded-2xl bg-[#F7F8F3] border border-[#B9D9A8] p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[#123D30]">
              <Mail className="w-4 h-4 text-[#25834D]" /> Pending Community Invitations
            </div>
            <div className="space-y-2">
              {myInvites.map((inv) => (
                <div key={inv.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white border border-[#DCE8D5] px-4 py-3">
                  <span className="text-xs font-semibold text-[#123D30]">
                    You were invited to join <strong>{inv.communityName}</strong>
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleRespondInvite(inv, true)}
                      className="px-3 py-1.5 rounded-lg bg-[#25834D] text-white text-xs font-bold hover:bg-[#123D30]"
                    >
                      Accept
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRespondInvite(inv, false)}
                      className="px-3 py-1.5 rounded-lg border border-[#D4DFD4] text-xs font-semibold text-[#5C6E63] hover:bg-[#F7F8F3]"
                    >
                      Decline
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {showCreate && (
          <form onSubmit={handleCreate} className="rounded-2xl bg-white border border-[#E5EAE2] p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#123D30]">Start a New Community</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Community name" required className="rounded-xl border border-[#D4DFD4] px-3.5 py-2.5 text-sm min-h-[44px]" />
              <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="City (optional)" className="rounded-xl border border-[#D4DFD4] px-3.5 py-2.5 text-sm min-h-[44px]" />
              <input value={region} onChange={(e) => setRegion(e.target.value)} placeholder="State / Region (optional)" className="rounded-xl border border-[#D4DFD4] px-3.5 py-2.5 text-sm min-h-[44px]" />
              <input value={country} onChange={(e) => setCountry(e.target.value)} placeholder="Country (optional)" className="rounded-xl border border-[#D4DFD4] px-3.5 py-2.5 text-sm min-h-[44px]" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="number"
                step="any"
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                placeholder="Latitude for Ripple Map (e.g. 17.6868, optional)"
                className="rounded-xl border border-[#D4DFD4] px-3.5 py-2.5 text-sm min-h-[44px]"
              />
              <input
                type="number"
                step="any"
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                placeholder="Longitude for Ripple Map (e.g. 83.2185, optional)"
                className="rounded-xl border border-[#D4DFD4] px-3.5 py-2.5 text-sm min-h-[44px]"
              />
            </div>
            <p className="text-[11px] text-[#68776D]">
              Tip: Add city-level latitude &amp; longitude so your community appears on the Ripple Map. Never enter private home addresses.
            </p>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe your community's focus..." rows={2} className="w-full rounded-xl border border-[#D4DFD4] px-3.5 py-2.5 text-sm" />
            <div className="flex gap-2">
              <button type="submit" disabled={creating} className="px-5 py-2.5 rounded-xl bg-[#123D30] text-white text-xs font-bold min-h-[44px] disabled:opacity-60">
                {creating ? 'Creating...' : 'Create'}
              </button>
              <button type="button" onClick={() => setShowCreate(false)} className="px-5 py-2.5 rounded-xl border border-[#D4DFD4] text-xs font-semibold min-h-[44px]">Cancel</button>
            </div>
          </form>
        )}

        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-[#68776D] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search communities by name, city, or country..."
            className="w-full rounded-xl border border-[#D4DFD4] bg-white pl-10 pr-4 py-2.5 text-sm min-h-[44px]"
          />
        </div>

        <div ref={reportRef}>
          {reportLoading ? (
            <div
              role="status"
              aria-live="polite"
              className="rounded-2xl bg-[#123D30] text-white p-6 space-y-4 border border-[#25834D]/60 shadow-sm"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-bold text-[#A4E5B6]">
                  <Sparkles className="w-4 h-4 animate-pulse" />
                  <span>GENERATING AI WEEKLY IMPACT REPORT...</span>
                </div>
                <Loader2 className="w-5 h-5 text-[#A4E5B6] animate-spin shrink-0" />
              </div>
              <p className="text-sm text-[#D5E6DC]">
                Analyzing collective actions and sustainability impact for <strong>{reportLoadingName}</strong> with Gemini AI.
              </p>
              <div className="space-y-2 pt-1">
                <div className="h-3.5 w-3/4 rounded-full bg-white/15 animate-pulse" />
                <div className="h-3 w-full rounded-full bg-white/10 animate-pulse" />
                <div className="h-3 w-5/6 rounded-full bg-white/10 animate-pulse" />
              </div>
            </div>
          ) : report ? (
            <div className="rounded-2xl bg-[#123D30] text-white p-6 space-y-3 relative">
              <button
                type="button"
                onClick={() => setReport(null)}
                aria-label="Close report"
                className="absolute top-4 right-4 p-1.5 rounded-lg text-[#B3CCB9] hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-2 text-xs font-bold text-[#A4E5B6]">
                <Sparkles className="w-4 h-4" /> AI WEEKLY IMPACT REPORT
              </div>
              <h2 className="text-xl font-extrabold pr-8">{report.title}</h2>
              <p className="text-sm text-[#D5E6DC] leading-relaxed">{report.summary}</p>
              {Array.isArray(report.highlights) && (
                <ul className="list-disc pl-5 text-xs text-[#A4E5B6] space-y-1">
                  {report.highlights.map((h) => <li key={h}>{h}</li>)}
                </ul>
              )}
              {report.disclaimer && <p className="text-[11px] text-[#B3CCB9]">{report.disclaimer}</p>}
            </div>
          ) : null}
        </div>

        {loading ? (
          <div className="rounded-3xl bg-white border border-[#DCE8D5] p-8">
            <SeedlingLoader label="Loading forest communities..." />
          </div>
        ) : communities.length === 0 ? (
          <div className="rounded-3xl bg-white border border-[#DCE8D5] p-10 text-center text-sm text-[#5C6E63]">
            No matching public communities found.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {communities.map((c) => {
              const isOwner = Boolean(user && c.creatorId === user.id);
              const isManaging = managingId === c.id;

              return (
                <OrganicCard key={c.id} className={`p-6 flex flex-col justify-between space-y-4 ${isManaging ? 'md:col-span-2' : ''}`}>
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="text-lg font-bold text-[#123D30]">{c.name}</h2>
                      <div className="flex items-center gap-1.5">
                        {isOwner && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#E8F5EC] border border-[#B9D9A8] text-[#123D30]">
                            <Crown className="w-3 h-3 text-[#25834D]" /> Owner
                          </span>
                        )}
                        {c.isDemo && (
                          <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#F7F8F3] border border-[#E5EAE2] text-[#68776D]">Sample</span>
                        )}
                      </div>
                    </div>
                    {(c.city || c.country) && (
                      <p className="text-xs text-[#68776D] inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#25834D]" /> {[c.city, c.region, c.country].filter(Boolean).join(', ')}
                        {c.latitude !== null && c.longitude !== null && (
                          <span className="ml-1 text-[10px] px-1.5 py-0.5 rounded bg-[#E8F5EC] text-[#25834D] font-semibold">Pinned</span>
                        )}
                      </p>
                    )}
                    <p className="text-sm text-[#68776D]">{c.description}</p>
                  </div>

                  <div className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-[#F7F8F3] text-center">
                    <div>
                      <div className="text-sm font-extrabold text-[#123D30]">{c.memberCount}</div>
                      <div className="text-[11px] text-[#68776D]">Members</div>
                    </div>
                    <div>
                      <div className="text-sm font-extrabold text-[#123D30]">{c.activityCount}</div>
                      <div className="text-[11px] text-[#68776D]">Actions</div>
                    </div>
                    <div>
                      <div className="text-sm font-extrabold text-[#25834D]">{c.impact.co2eKgSaved} kg</div>
                      <div className="text-[11px] text-[#68776D]">Est. CO₂e</div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => toggleMembership(c)}
                      className={`px-4 py-2 rounded-xl text-xs font-bold min-h-[40px] inline-flex items-center gap-1.5 ${
                        c.isMember
                          ? 'bg-[#E8F5EC] text-[#123D30] border border-[#CFE5D5]'
                          : 'bg-[#123D30] text-white hover:bg-[#25834D]'
                      }`}
                    >
                      <Users className="w-3.5 h-3.5" />
                      {c.isMember ? (isOwner ? 'Owner · Member' : 'Already a Member · Leave') : 'Join Community'}
                    </button>
                    {isOwner && isSupabaseConfigured && (
                      <button
                        type="button"
                        onClick={() => openManage(c)}
                        className={`px-3.5 py-2 rounded-xl border text-xs font-bold min-h-[40px] inline-flex items-center gap-1.5 ${
                          isManaging
                            ? 'bg-[#123D30] text-white border-[#123D30]'
                            : 'border-[#25834D] text-[#123D30] hover:bg-[#E8F5EC]'
                        }`}
                      >
                        <Settings2 className="w-3.5 h-3.5" /> {isManaging ? 'Close Manage' : 'Manage'}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={reportLoading}
                      onClick={() => generateReport(c.id)}
                      className={`px-3.5 py-2 rounded-xl border text-xs font-semibold min-h-[40px] inline-flex items-center gap-1.5 transition-colors disabled:opacity-70 ${
                        reportLoadingId === c.id
                          ? 'bg-[#123D30] text-white border-[#123D30]'
                          : 'border-[#D4DFD4] text-[#123D30] hover:bg-[#F7F8F3]'
                      }`}
                    >
                      {reportLoadingId === c.id ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 text-[#A4E5B6] animate-spin" /> Generating...
                        </>
                      ) : (
                        <>
                          <Award className="w-3.5 h-3.5 text-[#25834D]" /> AI Report
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadImpactCard(c)}
                      className="px-3.5 py-2 rounded-xl border border-[#D4DFD4] text-xs font-semibold text-[#123D30] hover:bg-[#F7F8F3] min-h-[40px] inline-flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" /> Impact Card
                    </button>
                  </div>

                  {isManaging && isOwner && (
                    <div className="mt-2 pt-4 border-t border-[#DCE8D5] space-y-5">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-extrabold text-[#123D30] inline-flex items-center gap-1.5">
                          <Crown className="w-4 h-4 text-[#25834D]" /> Manage Community (Owner Controls)
                        </h3>
                        <button
                          type="button"
                          onClick={() => setManagingId(null)}
                          className="p-1.5 rounded-lg text-[#68776D] hover:bg-[#F7F8F3]"
                          aria-label="Close management panel"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      {manageLoading ? (
                        <SeedlingLoader label="Loading members and invitations..." />
                      ) : (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                          {/* Edit community details & coordinates */}
                          <form onSubmit={(e) => handleSaveEdit(e, c)} className="rounded-2xl bg-[#F7F8F3] border border-[#DCE8D5] p-4 space-y-3">
                            <div className="text-xs font-bold text-[#123D30]">Edit Details &amp; Ripple Map Location</div>
                            <input
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              placeholder="Community name"
                              required
                              className="w-full rounded-xl border border-[#D4DFD4] bg-white px-3 py-2 text-xs min-h-[40px]"
                            />
                            <textarea
                              value={editDescription}
                              onChange={(e) => setEditDescription(e.target.value)}
                              placeholder="Description"
                              rows={2}
                              className="w-full rounded-xl border border-[#D4DFD4] bg-white px-3 py-2 text-xs"
                            />
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                              <input value={editCity} onChange={(e) => setEditCity(e.target.value)} placeholder="City" className="rounded-xl border border-[#D4DFD4] bg-white px-3 py-2 text-xs min-h-[40px]" />
                              <input value={editRegion} onChange={(e) => setEditRegion(e.target.value)} placeholder="State / Region" className="rounded-xl border border-[#D4DFD4] bg-white px-3 py-2 text-xs min-h-[40px]" />
                              <input value={editCountry} onChange={(e) => setEditCountry(e.target.value)} placeholder="Country" className="rounded-xl border border-[#D4DFD4] bg-white px-3 py-2 text-xs min-h-[40px]" />
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <input type="number" step="any" value={editLat} onChange={(e) => setEditLat(e.target.value)} placeholder="Latitude" className="rounded-xl border border-[#D4DFD4] bg-white px-3 py-2 text-xs min-h-[40px]" />
                              <input type="number" step="any" value={editLng} onChange={(e) => setEditLng(e.target.value)} placeholder="Longitude" className="rounded-xl border border-[#D4DFD4] bg-white px-3 py-2 text-xs min-h-[40px]" />
                            </div>
                            <button
                              type="submit"
                              disabled={savingEdit}
                              className="px-4 py-2 rounded-xl bg-[#25834D] text-white text-xs font-bold hover:bg-[#123D30] disabled:opacity-60 min-h-[40px]"
                            >
                              {savingEdit ? 'Saving...' : 'Save Changes'}
                            </button>
                          </form>

                          {/* Members & invitations */}
                          <div className="space-y-4">
                            <div className="rounded-2xl bg-[#F7F8F3] border border-[#DCE8D5] p-4 space-y-2.5">
                              <div className="text-xs font-bold text-[#123D30]">Members ({manageMembers.length})</div>
                              {manageMembers.length === 0 ? (
                                <p className="text-xs text-[#68776D]">No members found.</p>
                              ) : (
                                <ul className="space-y-2 max-h-48 overflow-y-auto pr-1">
                                  {manageMembers.map((m) => {
                                    const memberIsOwner = m.userId === c.creatorId;
                                    return (
                                      <li key={m.userId} className="flex items-center justify-between gap-2 bg-white border border-[#DCE8D5] rounded-xl px-3 py-2">
                                        <div className="min-w-0">
                                          <div className="text-xs font-bold text-[#123D30] truncate flex items-center gap-1.5">
                                            {m.name}
                                            {memberIsOwner && (
                                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#E8F5EC] text-[#25834D] font-bold">Owner</span>
                                            )}
                                          </div>
                                          <div className="text-[11px] text-[#68776D] truncate">{m.email || [m.city, m.country].filter(Boolean).join(', ')}</div>
                                        </div>
                                        {!memberIsOwner && (
                                          <button
                                            type="button"
                                            onClick={() => handleRemoveMember(c, m)}
                                            className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-red-700 hover:bg-red-50 border border-red-200 inline-flex items-center gap-1 shrink-0"
                                          >
                                            <UserMinus className="w-3 h-3" /> Remove
                                          </button>
                                        )}
                                      </li>
                                    );
                                  })}
                                </ul>
                              )}
                            </div>

                            <div className="rounded-2xl bg-[#F7F8F3] border border-[#DCE8D5] p-4 space-y-2.5">
                              <div className="text-xs font-bold text-[#123D30]">Invite Member by Email</div>
                              <form onSubmit={(e) => handleSendInvite(e, c)} className="flex gap-2">
                                <input
                                  type="email"
                                  value={inviteEmail}
                                  onChange={(e) => setInviteEmail(e.target.value)}
                                  placeholder="friend@example.com"
                                  required
                                  className="flex-1 rounded-xl border border-[#D4DFD4] bg-white px-3 py-2 text-xs min-h-[40px]"
                                />
                                <button
                                  type="submit"
                                  className="px-3.5 py-2 rounded-xl bg-[#123D30] text-white text-xs font-bold hover:bg-[#25834D] inline-flex items-center gap-1.5 min-h-[40px]"
                                >
                                  <Mail className="w-3.5 h-3.5" /> Invite
                                </button>
                              </form>

                              {manageInvites.length > 0 && (
                                <div className="pt-2 space-y-1.5">
                                  <div className="text-[11px] font-semibold text-[#5C6E63]">Pending Invitations</div>
                                  {manageInvites.map((inv) => (
                                    <div key={inv.id} className="flex items-center justify-between gap-2 bg-white border border-[#DCE8D5] rounded-lg px-3 py-1.5 text-xs">
                                      <span className="truncate text-[#123D30]">{inv.inviteeEmail}</span>
                                      <button
                                        type="button"
                                        onClick={() => handleCancelInvite(inv.id)}
                                        className="text-[11px] font-semibold text-red-600 hover:underline inline-flex items-center gap-1 shrink-0"
                                      >
                                        <Trash2 className="w-3 h-3" /> Cancel
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </OrganicCard>
              );
            })}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
