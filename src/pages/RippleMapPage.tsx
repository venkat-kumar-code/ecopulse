import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Link } from 'react-router-dom';
import { EyeOff, MapPin, Users } from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { ElementalAvatar, getElementMeta, parseElementAvatar } from '../components/ElementalAvatar';
import { SeedlingLoader } from '../components/nature/SeedlingLoader';
import { useAuth } from '../context/AuthContext';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { CommunityItem } from '../types';

interface ContributorPin {
  id: string;
  name: string;
  city: string | null;
  country: string | null;
  avatarUrl: string | null;
  ecoPoints: number;
  latitude: number;
  longitude: number;
  isMe: boolean;
}

const GEOCODE_CACHE_KEY = 'ecopulse-geocode-cache-v1';

function readGeocodeCache(): Record<string, { lat: number; lng: number }> {
  try {
    const raw = localStorage.getItem(GEOCODE_CACHE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeGeocodeCache(cache: Record<string, { lat: number; lng: number }>) {
  try {
    localStorage.setItem(GEOCODE_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // ignore storage quota errors
  }
}

async function geocodeLocation(query: string): Promise<{ lat: number; lng: number } | null> {
  const key = query.trim().toLowerCase();
  if (!key) return null;

  const cache = readGeocodeCache();
  if (cache[key]) return cache[key];

  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query.trim())}`,
      { headers: { Accept: 'application/json' } }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as Array<{ lat?: string; lon?: string }>;
    const first = data[0];
    if (!first?.lat || !first?.lon) return null;
    const lat = Number(first.lat);
    const lng = Number(first.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    const coords = { lat, lng };
    cache[key] = coords;
    writeGeocodeCache(cache);
    return coords;
  } catch {
    return null;
  }
}

export function RippleMapPage() {
  const { user, isDemoMode } = useAuth();
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const hasFittedRef = useRef(false);

  const [communities, setCommunities] = useState<CommunityItem[]>([]);
  const [contributors, setContributors] = useState<ContributorPin[]>([]);
  const [selectedCommunity, setSelectedCommunity] = useState<CommunityItem | null>(null);
  const [selectedContributor, setSelectedContributor] = useState<ContributorPin | null>(null);
  const [loading, setLoading] = useState(true);
  const [locationStatus, setLocationStatus] = useState<'prompting' | 'shared' | 'denied' | 'hidden'>('prompting');
  const [error, setError] = useState('');

  async function loadMapData() {
    setLoading(true);
    setError('');
    try {
      if (!isSupabaseConfigured || !supabase) {
        setCommunities([]);
        setContributors([]);
        return;
      }

      const [commRes, profRes] = await Promise.all([
        supabase
          .from('communities')
          .select('*, community_memberships(user_id)')
          .eq('is_public', true)
          .order('created_at', { ascending: false })
          .limit(200),
        supabase
          .from('profiles')
          .select('id, name, city, country, avatar_url, eco_points, latitude, longitude')
          .not('latitude', 'is', null)
          .not('longitude', 'is', null)
          .limit(250),
      ]);

      if (commRes.error) throw new Error(commRes.error.message);

      // Geocode serially with localStorage caching and max 2 uncached lookups per visit
      // to stay well within OpenStreetMap Nominatim's 1 req/sec policy.
      const cache = readGeocodeCache();
      let liveLookups = 0;
      const mappedCommunities: CommunityItem[] = [];
      for (const r of commRes.data ?? []) {
        const members = Array.isArray(r.community_memberships) ? r.community_memberships : [];
        let lat: number | null =
          r.latitude !== null && r.latitude !== undefined ? Number(r.latitude) : null;
        let lng: number | null =
          r.longitude !== null && r.longitude !== undefined ? Number(r.longitude) : null;

        if (lat === null || lng === null || !Number.isFinite(lat) || !Number.isFinite(lng)) {
          const locationQuery = [r.city, r.region, r.country].filter(Boolean).join(', ');
          if (locationQuery) {
            const cached = cache[locationQuery.trim().toLowerCase()];
            if (cached) {
              lat = cached.lat;
              lng = cached.lng;
            } else if (liveLookups < 2) {
              liveLookups += 1;
              const resolved = await geocodeLocation(locationQuery);
              if (resolved) {
                lat = resolved.lat;
                lng = resolved.lng;
              }
            }
          }
        }

        mappedCommunities.push({
          id: r.id,
          name: r.name,
          slug: r.slug,
          description: r.description ?? '',
          country: r.country ?? null,
          region: r.region ?? null,
          city: r.city ?? null,
          latitude: lat,
          longitude: lng,
          creatorId: r.creator_id ?? null,
          isPublic: Boolean(r.is_public),
          isDemo: false,
          memberCount: members.length,
          activityCount: 0,
          isMember: Boolean(user && members.some((m: { user_id: string }) => m.user_id === user.id)),
          impact: { co2eKgSaved: 0, waterLitresSaved: 0, wasteKgAvoided: 0 },
        });
      }

      const mappedContributors: ContributorPin[] = (profRes.data ?? [])
        .filter((p) => Number.isFinite(Number(p.latitude)) && Number.isFinite(Number(p.longitude)))
        .map((p) => ({
          id: p.id,
          name: p.name || 'EcoPulse Contributor',
          city: p.city ?? null,
          country: p.country ?? null,
          avatarUrl: p.avatar_url ?? null,
          ecoPoints: Number(p.eco_points) || 0,
          latitude: Number(p.latitude),
          longitude: Number(p.longitude),
          isMe: Boolean(user && p.id === user.id),
        }));

      setCommunities(mappedCommunities);
      setContributors(mappedContributors);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load Ripple Map data.');
    } finally {
      setLoading(false);
    }
  }

  // Load communities & contributors on mount
  useEffect(() => {
    void loadMapData();
  }, [user?.id]);

  // Automatically request geolocation permission when opening the Ripple Map
  useEffect(() => {
    if (isDemoMode || !isSupabaseConfigured || !supabase || !user) return;
    if (!navigator.geolocation) {
      setLocationStatus('denied');
      return;
    }

    let cancelled = false;
    setLocationStatus('prompting');

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        if (cancelled) return;
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lng = Number(pos.coords.longitude.toFixed(4));
        setLocationStatus('shared');

        try {
          if (supabase) {
            await supabase
              .from('profiles')
              .update({
                latitude: lat,
                longitude: lng,
                location_updated_at: new Date().toISOString(),
              })
              .eq('id', user.id);
          }
          if (!cancelled) {
            await loadMapData();
          }
        } catch {
          // ignore update errors silently so map still works
        }
      },
      () => {
        if (!cancelled) setLocationStatus('denied');
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );

    return () => {
      cancelled = true;
    };
  }, [user?.id, isDemoMode]);

  async function handleStopSharingLocation() {
    if (!isSupabaseConfigured || !supabase || !user) return;
    try {
      await supabase
        .from('profiles')
        .update({ latitude: null, longitude: null, location_updated_at: null })
        .eq('id', user.id);
      setLocationStatus('hidden');
      setContributors((prev) => prev.filter((c) => c.id !== user.id));
      if (selectedContributor?.id === user.id) setSelectedContributor(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not clear your location.');
    }
  }

  // Initialize Leaflet map
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [20, 15],
      zoom: 2,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Render Dark Green Community Markers + Light Green Contributor Markers
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const layerGroup = L.layerGroup().addTo(map);
    const bounds: [number, number][] = [];

    // 1. Communities — DARK GREEN (#123D30)
    communities.forEach((c) => {
      if (typeof c.latitude !== 'number' || typeof c.longitude !== 'number') return;
      if (!Number.isFinite(c.latitude) || !Number.isFinite(c.longitude)) return;

      bounds.push([c.latitude, c.longitude]);

      const marker = L.circleMarker([c.latitude, c.longitude], {
        radius: 12,
        fillColor: '#123D30',
        color: '#0A241C',
        weight: 2.5,
        opacity: 1,
        fillOpacity: 0.95,
      });

      const locLabel = [c.city, c.region, c.country].filter(Boolean).join(', ') || 'Community location';
      const safeName = c.name.replace(/[<>&]/g, '');
      const safeLoc = locLabel.replace(/[<>&]/g, '');

      marker.bindPopup(
        `<div style="font-family:sans-serif;min-width:170px;">
          <div style="font-size:10px;font-weight:bold;color:#123D30;text-transform:uppercase;">Community</div>
          <strong>${safeName}</strong><br/>
          <span style="color:#68776D;font-size:12px;">${safeLoc}</span><br/>
          <div style="margin-top:4px;font-size:12px;">
            <b>${c.memberCount}</b> ${c.memberCount === 1 ? 'member' : 'members'}
          </div>
        </div>`
      );
      marker.on('click', () => {
        setSelectedContributor(null);
        setSelectedCommunity(c);
      });
      marker.addTo(layerGroup);
    });

    // 2. Individual Contributors — LIGHT GREEN (#65D687)
    contributors.forEach((p) => {
      bounds.push([p.latitude, p.longitude]);

      const marker = L.circleMarker([p.latitude, p.longitude], {
        radius: 9,
        fillColor: '#65D687',
        color: '#25834D',
        weight: 2,
        opacity: 1,
        fillOpacity: 0.9,
      });

      const avatarMeta = getElementMeta(parseElementAvatar(p.avatarUrl));
      const safeName = p.name.replace(/[<>&]/g, '');
      const safeLoc = [p.city, p.country].filter(Boolean).join(', ').replace(/[<>&]/g, '');

      marker.bindPopup(
        `<div style="font-family:sans-serif;min-width:165px;">
          <div style="font-size:10px;font-weight:bold;color:#25834D;text-transform:uppercase;">Contributor${p.isMe ? ' (You)' : ''}</div>
          <div style="display:flex;align-items:center;gap:8px;margin-top:4px;">
            <img src="${avatarMeta.src}" alt="" style="width:28px;height:28px;border-radius:9999px;object-fit:cover;border:2px solid #65D687;" />
            <div>
              <strong>${safeName}</strong><br/>
              <span style="color:#68776D;font-size:11px;">${safeLoc || avatarMeta.label + ' Avatar'}</span>
            </div>
          </div>
          <div style="margin-top:6px;font-size:12px;"><b>${p.ecoPoints.toLocaleString()}</b> EcoPoints</div>
        </div>`
      );
      marker.on('click', () => {
        setSelectedCommunity(null);
        setSelectedContributor(p);
      });
      marker.addTo(layerGroup);
    });

    if (!hasFittedRef.current && bounds.length > 0) {
      hasFittedRef.current = true;
      if (bounds.length === 1) {
        map.setView(bounds[0], 6, { animate: true });
      } else {
        map.fitBounds(bounds, { padding: [48, 48], maxZoom: 10 });
      }
    }

    return () => {
      layerGroup.clearLayers();
    };
  }, [communities, contributors]);

  return (
    <AppLayout>
      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#25834D]">Interactive Ripple Map</span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#123D30]">Communities &amp; Contributors</h1>
            <p className="text-sm text-[#68776D]">
              See where real EcoPulse contributors and communities are making an impact.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {locationStatus === 'shared' && (
              <button
                type="button"
                onClick={handleStopSharingLocation}
                className="px-3.5 py-2 rounded-xl border border-[#D4DFD4] bg-white text-xs font-semibold text-[#5C6E63] hover:bg-[#F7F8F3] inline-flex items-center gap-1.5 min-h-[40px]"
              >
                <EyeOff className="w-3.5 h-3.5" /> Stop Sharing My Location
              </button>
            )}
            <Link
              to="/app/communities"
              className="px-4 py-2.5 rounded-xl bg-[#123D30] text-white text-xs font-bold hover:bg-[#25834D] inline-flex items-center gap-1.5 min-h-[40px]"
            >
              <Users className="w-3.5 h-3.5" /> Communities
            </Link>
          </div>
        </div>

        {/* Clear color legend */}
        <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-[#17251E] bg-white border border-[#E5EAE2] rounded-2xl px-4 py-2.5">
          <span className="inline-flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded-full bg-[#65D687] border-2 border-[#25834D] inline-block" />
            Contributors ({contributors.length})
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded-full bg-[#123D30] border-2 border-[#0A241C] inline-block" />
            Communities ({communities.length})
          </span>
          <span className="text-[11px] font-normal text-[#68776D] ml-auto">
            {locationStatus === 'prompting' && 'Requesting location permission so contributors can see each other...'}
            {locationStatus === 'shared' && 'Your approximate location is shared with contributors.'}
            {locationStatus === 'denied' && 'Location permission denied — showing other shared pins.'}
            {locationStatus === 'hidden' && 'Your location is hidden from the map.'}
          </span>
        </div>

        {error && (
          <div role="alert" className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 rounded-2xl overflow-hidden border border-[#E5EAE2] bg-white shadow-xs relative">
            <div ref={mapContainerRef} className="w-full h-[420px] sm:h-[480px]" />
            {loading && (
              <div className="absolute inset-0 bg-white/75 backdrop-blur-xs grid place-items-center z-[500]">
                <SeedlingLoader label="Loading contributors & communities..." />
              </div>
            )}
          </div>

          <div className="lg:col-span-4 rounded-2xl bg-white border border-[#E5EAE2] p-5 space-y-4">
            {selectedContributor ? (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <ElementalAvatar avatarUrl={selectedContributor.avatarUrl} name={selectedContributor.name} size="md" />
                  <div>
                    <div className="text-[10px] font-bold uppercase text-[#25834D]">Contributor</div>
                    <h2 className="text-base font-bold text-[#123D30]">
                      {selectedContributor.name} {selectedContributor.isMe ? '(You)' : ''}
                    </h2>
                    <p className="text-xs text-[#68776D]">
                      {[selectedContributor.city, selectedContributor.country].filter(Boolean).join(', ') || 'Location shared'}
                    </p>
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#E8F5EC] text-center">
                  <div className="text-xl font-extrabold text-[#123D30]">{selectedContributor.ecoPoints.toLocaleString()}</div>
                  <div className="text-xs text-[#25834D] font-semibold">EcoPoints</div>
                </div>
                <div className="flex gap-2">
                  <Link
                    to={`/app/member/${selectedContributor.id}`}
                    className="flex-1 text-center px-3 py-2 rounded-xl bg-[#25834D] text-white text-xs font-bold hover:bg-[#123D30]"
                  >
                    View Dashboard
                  </Link>
                  <button
                    type="button"
                    onClick={() => setSelectedContributor(null)}
                    className="px-3 py-2 rounded-xl border border-[#D4DFD4] text-xs font-semibold text-[#123D30]"
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : selectedCommunity ? (
              <div className="space-y-3 text-sm">
                <div className="text-[10px] font-bold uppercase text-[#123D30]">Community</div>
                <h2 className="text-base font-bold text-[#123D30] flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#123D30]" />
                  {selectedCommunity.name}
                </h2>
                <p className="text-xs text-[#68776D]">
                  {[selectedCommunity.city, selectedCommunity.region, selectedCommunity.country].filter(Boolean).join(', ') || 'Location not specified'}
                </p>
                <p className="text-[#17251E]">{selectedCommunity.description || 'No description yet.'}</p>
                <div className="p-3 rounded-xl bg-[#F7F8F3]">
                  <div className="text-lg font-extrabold text-[#123D30]">{selectedCommunity.memberCount}</div>
                  <div className="text-xs text-[#68776D]">Members</div>
                </div>
                <div className="flex gap-2">
                  <Link
                    to="/app/communities"
                    className="flex-1 text-center px-3 py-2 rounded-xl bg-[#123D30] text-white text-xs font-bold hover:bg-[#25834D]"
                  >
                    Open Communities
                  </Link>
                  <button
                    type="button"
                    onClick={() => setSelectedCommunity(null)}
                    className="px-3 py-2 rounded-xl border border-[#D4DFD4] text-xs font-semibold text-[#123D30]"
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <h2 className="text-base font-bold text-[#123D30] flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#25834D]" /> On the Ripple Map
                </h2>

                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#25834D] mb-1.5">
                    Contributors ({contributors.length})
                  </div>
                  {contributors.length === 0 ? (
                    <p className="text-xs text-[#68776D]">Allow location access to appear here as the first contributor pin.</p>
                  ) : (
                    <div className="space-y-1.5 max-h-36 overflow-y-auto">
                      {contributors.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setSelectedCommunity(null);
                            setSelectedContributor(p);
                            mapInstanceRef.current?.setView([p.latitude, p.longitude], 9, { animate: true });
                          }}
                          className="w-full flex items-center gap-2.5 p-1.5 rounded-xl hover:bg-[#E8F5EC]/60 text-left"
                        >
                          <ElementalAvatar avatarUrl={p.avatarUrl} name={p.name} size="xs" />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-[#123D30] truncate">
                              {p.name} {p.isMe ? '(You)' : ''}
                            </div>
                          </div>
                          <span className="w-2.5 h-2.5 rounded-full bg-[#65D687] border border-[#25834D] shrink-0" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#123D30] mb-1.5">
                    Communities ({communities.length})
                  </div>
                  {communities.length === 0 ? (
                    <p className="text-xs text-[#68776D]">No communities created yet.</p>
                  ) : (
                    <div className="space-y-1.5 max-h-36 overflow-y-auto">
                      {communities.map((c) => {
                        const hasPin = typeof c.latitude === 'number' && typeof c.longitude === 'number';
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => {
                              setSelectedContributor(null);
                              setSelectedCommunity(c);
                              if (hasPin) {
                                mapInstanceRef.current?.setView([c.latitude!, c.longitude!], 8, { animate: true });
                              }
                            }}
                            className="w-full flex items-center justify-between gap-2 p-2 rounded-xl hover:bg-[#F7F8F3] text-left"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-[#123D30] truncate">{c.name}</div>
                              <div className="text-[11px] text-[#68776D] truncate">
                                {[c.city, c.country].filter(Boolean).join(', ') || 'Needs coordinates'}
                              </div>
                            </div>
                            <span
                              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                                hasPin ? 'bg-[#123D30]' : 'bg-[#D4DFD4]'
                              }`}
                            />
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
