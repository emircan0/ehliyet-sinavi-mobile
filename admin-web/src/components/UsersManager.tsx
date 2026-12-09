import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Users,
  Crown,
  Smartphone,
  Activity,
  Search,
  RefreshCw,
  Bell,
  Eye,
  Download,
  Loader2,
  X,
  Check,
  ShieldAlert,
  ChevronLeft,
  ChevronRight,
  Copy,
  Calendar
} from 'lucide-react';
import { supabase, isUsingServiceRole } from '../supabase';

export interface ManagedUser {
  id: string;
  full_name: string;
  email: string;
  created_at: string;
  last_sign_in_at: string | null;
  last_active_at: string | null;
  license_type: string | null;
  exam_date: string | null;
  app_theme: string | null;
  timezone: string | null;
  expo_push_token: string | null;
  notification_enabled: boolean;
  premium_status: string | null;
  is_premium: boolean;
  premium_until: string | null;
  premium_source: string | null;
  premium_note: string | null;
  solved_count: number;
  accuracy: number;
  quiz_count: number;
}

interface UsersManagerProps {
  triggerAlert: (type: 'success' | 'error', message: string) => void;
  onSendNotificationToUser: (userId: string) => void;
  onGoToSettings: () => void;
}

const PAGE_SIZE = 25;
const EXPO_TOKEN_REGEX = /^(ExponentPushToken|ExpoPushToken)\[[^\]]+\]$/;
const isValidExpoToken = (t: string | null | undefined) =>
  typeof t === 'string' && EXPO_TOKEN_REGEX.test(t.trim());

const isManualPremiumActive = (u: ManagedUser, nowMs: number) => {
  if (!u.is_premium) return false;
  if (!u.premium_until) return true;
  const untilMs = Date.parse(u.premium_until);
  return Number.isFinite(untilMs) && untilMs > nowMs;
};

const isAnyPremiumActive = (u: ManagedUser, nowMs: number) =>
  u.premium_status === 'premium' || isManualPremiumActive(u, nowMs);

const formatDateTR = (iso: string | null | undefined) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

const formatDateTimeTR = (iso: string | null | undefined) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const formatRelative = (iso: string | null | undefined) => {
  if (!iso) return 'Hiç';
  const diffMs = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(diffMs) || diffMs < 0) return 'Az önce';
  const mins = Math.floor(diffMs / 60000);
  if (mins < 2) return 'Az önce';
  if (mins < 60) return `${mins} dk önce`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} sa önce`;
  const days = Math.floor(hrs / 24);
  return `${days} gün önce`;
};

export const UsersManager: React.FC<UsersManagerProps> = ({
  triggerAlert,
  onSendNotificationToUser,
  onGoToSettings,
}) => {
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [loading, setLoading] = useState(false);

  // Filters & Pagination
  const [search, setSearch] = useState('');
  const [tierFilter, setTierFilter] = useState<'all' | 'premium' | 'manual_premium' | 'free'>('all');
  const [pushFilter, setPushFilter] = useState<'all' | 'ready' | 'none'>('all');
  const [licenseFilter, setLicenseFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'last_active' | 'newest' | 'solved' | 'accuracy'>('last_active');
  const [page, setPage] = useState(1);

  // Detail & Premium Modals
  const [inspectUser, setInspectUser] = useState<ManagedUser | null>(null);
  const [premiumModalUser, setPremiumModalUser] = useState<ManagedUser | null>(null);
  const [grantMode, setGrantMode] = useState<'7d' | '30d' | '90d' | 'lifetime' | 'custom'>('30d');
  const [customExpiry, setCustomExpiry] = useState<string>('');
  const [grantSource, setGrantSource] = useState<'promo' | 'manual'>('manual');
  const [grantNote, setGrantNote] = useState<string>('');
  const [savingPremium, setSavingPremium] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const fetchAll = async <T,>(table: string, columns: string, orderCol: string): Promise<T[]> => {
        const rows: T[] = [];
        for (let p = 0; p < 100; p += 1) {
          const { data, error } = await supabase
            .from(table)
            .select(columns)
            .order(orderCol, { ascending: true })
            .range(p * 1000, (p + 1) * 1000 - 1);
          if (error) throw error;
          const batch = (data || []) as T[];
          rows.push(...batch);
          if (batch.length < 1000) break;
        }
        return rows;
      };

      const [profiles, answers, results] = await Promise.all([
        fetchAll<any>('profiles', '*', 'id'),
        fetchAll<any>('user_answers', 'user_id, is_correct', 'user_id').catch(() => [] as any[]),
        fetchAll<any>('exam_results', 'user_id', 'user_id').catch(() => [] as any[]),
      ]);

      const authMap: Record<string, { email: string; created_at: string; last_sign_in_at: string | null; full_name?: string }> = {};
      if (isUsingServiceRole) {
        try {
          for (let p = 1; p <= 50; p += 1) {
            const { data, error } = await supabase.auth.admin.listUsers({ page: p, perPage: 1000 });
            if (error) break;
            const list = data?.users || [];
            list.forEach((au: any) => {
              authMap[au.id] = {
                email: au.email || '',
                created_at: au.created_at || '',
                last_sign_in_at: au.last_sign_in_at || null,
                full_name: au.user_metadata?.full_name,
              };
            });
            if (list.length < 1000) break;
          }
        } catch {
          // ignore if auth admin unavailable
        }
      }

      const answerStats: Record<string, { solved: number; correct: number }> = {};
      answers.forEach((a: any) => {
        if (!a.user_id) return;
        if (!answerStats[a.user_id]) answerStats[a.user_id] = { solved: 0, correct: 0 };
        answerStats[a.user_id].solved += 1;
        if (a.is_correct) answerStats[a.user_id].correct += 1;
      });

      const quizCounts: Record<string, number> = {};
      results.forEach((r: any) => {
        if (!r.user_id) return;
        quizCounts[r.user_id] = (quizCounts[r.user_id] || 0) + 1;
      });

      const merged: ManagedUser[] = profiles.map((p: any) => {
        const auth = authMap[p.id];
        const st = answerStats[p.id] || { solved: 0, correct: 0 };
        const accuracy = st.solved > 0 ? Math.round((st.correct / st.solved) * 100) : 0;
        return {
          id: p.id,
          full_name: p.full_name || auth?.full_name || 'İsimsiz Sürücü',
          email: auth?.email || '',
          created_at: auth?.created_at || p.created_at || '',
          last_sign_in_at: auth?.last_sign_in_at || null,
          last_active_at: p.last_active_at || null,
          license_type: p.license_type || null,
          exam_date: p.exam_date || null,
          app_theme: p.app_theme || null,
          timezone: p.timezone || null,
          expo_push_token: p.expo_push_token || null,
          notification_enabled: p.notification_enabled !== false,
          premium_status: p.premium_status || null,
          is_premium: p.is_premium === true,
          premium_until: p.premium_until || null,
          premium_source: p.premium_source || null,
          premium_note: p.premium_note || null,
          solved_count: st.solved,
          accuracy,
          quiz_count: quizCounts[p.id] || 0,
        };
      });

      setUsers(merged);
    } catch (err: any) {
      triggerAlert('error', `Kullanıcılar yüklenemedi: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }, [triggerAlert]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  // Reset page on filter changes
  useEffect(() => {
    setPage(1);
  }, [search, tierFilter, pushFilter, licenseFilter, sortBy]);

  const kpis = useMemo(() => {
    const nowMs = Date.now();
    const dayAgo = nowMs - 24 * 60 * 60 * 1000;
    const weekAgo = nowMs - 7 * 24 * 60 * 60 * 1000;

    let premiumTotal = 0;
    let manualPremium = 0;
    let pushReady = 0;
    let active24h = 0;
    let new7d = 0;

    users.forEach((u) => {
      if (isAnyPremiumActive(u, nowMs)) premiumTotal += 1;
      if (isManualPremiumActive(u, nowMs)) manualPremium += 1;
      if (isValidExpoToken(u.expo_push_token) && u.notification_enabled) pushReady += 1;
      const lastAct = Date.parse(u.last_active_at || u.last_sign_in_at || '');
      if (Number.isFinite(lastAct) && lastAct >= dayAgo) active24h += 1;
      const created = Date.parse(u.created_at || '');
      if (Number.isFinite(created) && created >= weekAgo) new7d += 1;
    });

    return {
      total: users.length,
      new7d,
      premiumTotal,
      manualPremium,
      pushReady,
      pushPct: users.length > 0 ? Math.round((pushReady / users.length) * 100) : 0,
      active24h,
    };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const nowMs = Date.now();
    const q = search.trim().toLowerCase();

    const list = users.filter((u) => {
      if (q) {
        const match =
          u.full_name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.id.toLowerCase().includes(q);
        if (!match) return false;
      }

      if (tierFilter === 'premium' && !isAnyPremiumActive(u, nowMs)) return false;
      if (tierFilter === 'manual_premium' && !isManualPremiumActive(u, nowMs)) return false;
      if (tierFilter === 'free' && isAnyPremiumActive(u, nowMs)) return false;

      const hasPush = isValidExpoToken(u.expo_push_token) && u.notification_enabled;
      if (pushFilter === 'ready' && !hasPush) return false;
      if (pushFilter === 'none' && hasPush) return false;

      if (licenseFilter !== 'all') {
        if ((u.license_type || '').toUpperCase() !== licenseFilter) return false;
      }

      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'newest') {
        return (Date.parse(b.created_at) || 0) - (Date.parse(a.created_at) || 0);
      }
      if (sortBy === 'solved') {
        return b.solved_count - a.solved_count;
      }
      if (sortBy === 'accuracy') {
        if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy;
        return b.solved_count - a.solved_count;
      }
      const ta = Date.parse(a.last_active_at || a.last_sign_in_at || '') || 0;
      const tb = Date.parse(b.last_active_at || b.last_sign_in_at || '') || 0;
      return tb - ta;
    });
  }, [users, search, tierFilter, pushFilter, licenseFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE));
  const paginatedUsers = filteredUsers.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const openPremiumModal = (user: ManagedUser) => {
    setPremiumModalUser(user);
    setGrantSource((user.premium_source === 'promo' ? 'promo' : 'manual'));
    setGrantNote(user.premium_note || '');
    if (user.premium_until) {
      setGrantMode('custom');
      setCustomExpiry(user.premium_until.slice(0, 10));
    } else {
      setGrantMode('30d');
      const d = new Date(Date.now() + 30 * 86400000);
      setCustomExpiry(d.toISOString().slice(0, 10));
    }
  };

  const handleGrantPremium = async () => {
    if (!premiumModalUser) return;
    if (!isUsingServiceRole) {
      triggerAlert('error', 'Premium yetkisi tanımlamak için Service Role Key gereklidir.');
      return;
    }

    let untilIso: string | null = null;
    if (grantMode === '7d') untilIso = new Date(Date.now() + 7 * 86400000).toISOString();
    else if (grantMode === '30d') untilIso = new Date(Date.now() + 30 * 86400000).toISOString();
    else if (grantMode === '90d') untilIso = new Date(Date.now() + 90 * 86400000).toISOString();
    else if (grantMode === 'custom') {
      if (!customExpiry) {
        triggerAlert('error', 'Geçerli bir bitiş tarihi seçin.');
        return;
      }
      untilIso = new Date(`${customExpiry}T23:59:59Z`).toISOString();
    }

    setSavingPremium(true);
    try {
      const payload: Record<string, any> = {
        is_premium: true,
        premium_until: untilIso,
        premium_source: grantSource,
        premium_granted_at: new Date().toISOString(),
        premium_note: grantNote.trim() || null,
        premium_status: 'premium',
      };

      const { error } = await supabase
        .from('profiles')
        .update(payload)
        .eq('id', premiumModalUser.id);

      if (error) {
        // Fallback if optional promo metadata columns haven't been migrated yet
        if (error.message?.includes('column')) {
          const { error: fallbackErr } = await supabase
            .from('profiles')
            .update({ is_premium: true, premium_until: untilIso, premium_status: 'premium' })
            .eq('id', premiumModalUser.id);
          if (fallbackErr) throw fallbackErr;
        } else {
          throw error;
        }
      }

      triggerAlert('success', `${premiumModalUser.full_name} için Premium erişim tanımlandı.`);
      setPremiumModalUser(null);
      await loadUsers();
    } catch (err: any) {
      triggerAlert('error', `Premium tanımlanamadı: ${err.message}`);
    } finally {
      setSavingPremium(false);
    }
  };

  const handleRevokePremium = async () => {
    if (!premiumModalUser) return;
    if (!confirm(`${premiumModalUser.full_name} kullanıcısının manuel/promo Premium yetkisini kaldırmak istiyor musunuz?`)) {
      return;
    }

    setSavingPremium(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          is_premium: false,
          premium_until: null,
          premium_source: 'none',
          premium_note: null,
          premium_status: 'free',
        })
        .eq('id', premiumModalUser.id);

      if (error) {
        if (error.message?.includes('column')) {
          const { error: fallbackErr } = await supabase
            .from('profiles')
            .update({ is_premium: false, premium_until: null, premium_status: 'free' })
            .eq('id', premiumModalUser.id);
          if (fallbackErr) throw fallbackErr;
        } else {
          throw error;
        }
      }

      triggerAlert('success', `${premiumModalUser.full_name} için manuel Premium kaldırıldı.`);
      setPremiumModalUser(null);
      await loadUsers();
    } catch (err: any) {
      triggerAlert('error', `Premium kaldırılamadı: ${err.message}`);
    } finally {
      setSavingPremium(false);
    }
  };

  const handleExportCsv = () => {
    const header = ['ID', 'Ad Soyad', 'E-posta', 'Üyelik', 'Ehliyet', 'Sınav Tarihi', 'Push Hazır', 'Çözülen Soru', 'Doğruluk %', 'Son Aktivite'];
    const nowMs = Date.now();
    const rows = filteredUsers.map((u) => [
      u.id,
      `"${(u.full_name || '').replace(/"/g, '""')}"`,
      u.email || '',
      isAnyPremiumActive(u, nowMs) ? 'Premium' : 'Free',
      u.license_type || '',
      u.exam_date || '',
      isValidExpoToken(u.expo_push_token) && u.notification_enabled ? 'Evet' : 'Hayır',
      u.solved_count,
      u.accuracy,
      u.last_active_at || '',
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ehliyet_kullanicilar_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    triggerAlert('success', `${filteredUsers.length} kullanıcı CSV olarak dışa aktarıldı.`);
  };

  const nowMs = Date.now();

  return (
    <section className="notif-page">
      <div className="notif-header">
        <div>
          <span className="dashboard-eyebrow">
            <Users size={14} /> Kullanıcı & Abonelik Yönetimi
          </span>
          <h2>Kullanıcılar ve Premium Erişim</h2>
          <p>
            Tüm kayıtlı sürücü adaylarını arayın, performanslarını inceleyin, promosyon/manuel
            Premium tanımlayın veya tek tıkla doğrudan bildirim gönderin.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary" onClick={loadUsers} disabled={loading}>
            <RefreshCw size={15} /> Yenile
          </button>
          <button type="button" className="btn btn-primary" onClick={handleExportCsv} disabled={filteredUsers.length === 0}>
            <Download size={15} /> CSV İndir ({filteredUsers.length})
          </button>
        </div>
      </div>

      {!isUsingServiceRole && (
        <div className="analytics-warning">
          <ShieldAlert size={20} style={{ flexShrink: 0 }} />
          <div style={{ flex: 1 }}>
            <strong>Sınırlı Görünüm (Anon Anahtar)</strong>
            <p>E-posta adreslerini görmek ve manuel Premium tanımlamak için Ayarlar'dan Service Role Key girin.</p>
          </div>
          <button type="button" className="btn btn-primary" onClick={onGoToSettings}>
            Ayarlara Git
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <div className="users-kpi-grid">
        <article className="metric-card metric-violet">
          <div className="metric-card-topline">
            <span className="metric-icon"><Users size={19} /></span>
            <span className="badge badge-violet">+{kpis.new7d} (7g)</span>
          </div>
          <p className="metric-label">Toplam Kullanıcı</p>
          <p className="metric-value">{kpis.total.toLocaleString('tr-TR')}</p>
          <p className="metric-detail">Kayıtlı profil sayısı</p>
        </article>

        <article className="metric-card metric-amber">
          <div className="metric-card-topline">
            <span className="metric-icon"><Crown size={19} /></span>
            <span className="badge badge-warning">{kpis.manualPremium} manuel</span>
          </div>
          <p className="metric-label">Premium Üye</p>
          <p className="metric-value">{kpis.premiumTotal.toLocaleString('tr-TR')}</p>
          <p className="metric-detail">Aktif mağaza + promosyon</p>
        </article>

        <article className="metric-card metric-cyan">
          <div className="metric-card-topline">
            <span className="metric-icon"><Smartphone size={19} /></span>
            <span className="badge badge-cyan">%{kpis.pushPct}</span>
          </div>
          <p className="metric-label">Push Ulaşılabilir</p>
          <p className="metric-value">{kpis.pushReady.toLocaleString('tr-TR')}</p>
          <p className="metric-detail">Bildirim açık ve token geçerli</p>
        </article>

        <article className="metric-card metric-green">
          <div className="metric-card-topline">
            <span className="metric-icon"><Activity size={19} /></span>
          </div>
          <p className="metric-label">Son 24 Saat Aktif</p>
          <p className="metric-value">{kpis.active24h.toLocaleString('tr-TR')}</p>
          <p className="metric-detail">Günlük aktif kullanıcı (DAU)</p>
        </article>
      </div>

      {/* Filters Toolbar */}
      <div className="glass-panel users-toolbar">
        <div style={{ position: 'relative', flex: '1 1 260px' }}>
          <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input
            type="text"
            className="form-input"
            style={{ width: '100%', paddingLeft: '2.35rem' }}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Ad soyad, e-posta veya kullanıcı ID ara..."
          />
        </div>

        <select className="form-select" value={tierFilter} onChange={(e) => setTierFilter(e.target.value as any)}>
          <option value="all">Tüm Üyelikler</option>
          <option value="premium">Tüm Premium</option>
          <option value="manual_premium">Manuel / Promo Premium</option>
          <option value="free">Ücretsiz (Free)</option>
        </select>

        <select className="form-select" value={pushFilter} onChange={(e) => setPushFilter(e.target.value as any)}>
          <option value="all">Push: Tümü</option>
          <option value="ready">Push Hazır</option>
          <option value="none">Push Yok / Kapalı</option>
        </select>

        <select className="form-select" value={licenseFilter} onChange={(e) => setLicenseFilter(e.target.value)}>
          <option value="all">Ehliyet: Tümü</option>
          <option value="B">B Sınıfı</option>
          <option value="A">A Sınıfı</option>
          <option value="C">C/D Sınıfı</option>
        </select>

        <select className="form-select" value={sortBy} onChange={(e) => setSortBy(e.target.value as any)}>
          <option value="last_active">Sırala: Son Aktivite</option>
          <option value="newest">Sırala: En Yeni Kayıt</option>
          <option value="solved">Sırala: En Çok Çözen</option>
          <option value="accuracy">Sırala: En Yüksek Başarı</option>
        </select>
      </div>

      {/* Table */}
      <div className="glass-panel users-table-card">
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
            <Loader2 className="spinner" />
          </div>
        ) : (
          <div className="table-scroll">
            <table className="analytics-table">
              <thead>
                <tr>
                  <th>Kullanıcı</th>
                  <th>Üyelik</th>
                  <th>Hedef / Sınav</th>
                  <th>Push</th>
                  <th className="align-center">Çözülen / Başarı</th>
                  <th>Son Aktivite</th>
                  <th style={{ textAlign: 'right' }}>İşlemler</th>
                </tr>
              </thead>
              <tbody>
                {paginatedUsers.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                      Filtrelere uygun kullanıcı bulunamadı.
                    </td>
                  </tr>
                ) : (
                  paginatedUsers.map((u) => {
                    const manualActive = isManualPremiumActive(u, nowMs);
                    const anyPrem = isAnyPremiumActive(u, nowMs);
                    const pushReady = isValidExpoToken(u.expo_push_token) && u.notification_enabled;

                    return (
                      <tr key={u.id}>
                        <td>
                          <div className="user-cell">
                            <span className="user-avatar">
                              {(u.full_name || '?').slice(0, 1).toUpperCase()}
                            </span>
                            <div>
                              <strong>{u.full_name}</strong>
                              <small>{u.email || u.id.slice(0, 14) + '...'}</small>
                            </div>
                          </div>
                        </td>
                        <td>
                          {manualActive ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.18rem', alignItems: 'flex-start' }}>
                              <span className="badge badge-warning">
                                <Crown size={11} style={{ marginRight: 4 }} />
                                {u.premium_source === 'promo' ? 'Promo' : 'Manuel'} Pro
                              </span>
                              <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                                {u.premium_until ? `Bitiş: ${formatDateTR(u.premium_until)}` : 'Süresiz'}
                              </span>
                            </div>
                          ) : anyPrem ? (
                            <span className="badge badge-success">
                              <Crown size={11} style={{ marginRight: 4 }} /> Mağaza Pro
                            </span>
                          ) : (
                            <span className="badge badge-violet" style={{ background: 'rgba(255,255,255,0.05)', color: 'var(--text-muted)', borderColor: 'var(--border-primary)' }}>
                              Ücretsiz
                            </span>
                          )}
                        </td>
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.12rem' }}>
                            <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                              {u.license_type ? `${u.license_type} Sınıfı` : 'Belirtilmedi'}
                            </span>
                            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                              {u.exam_date ? `Sınav: ${formatDateTR(u.exam_date)}` : 'Sınav tarihi yok'}
                            </span>
                          </div>
                        </td>
                        <td>
                          {pushReady ? (
                            <span className="badge badge-success">Hazır</span>
                          ) : !u.notification_enabled ? (
                            <span className="badge badge-danger">Kapalı</span>
                          ) : (
                            <span className="badge badge-warning">Token Yok</span>
                          )}
                        </td>
                        <td className="align-center">
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.45rem' }}>
                            <strong style={{ color: 'var(--text-primary)' }}>{u.solved_count.toLocaleString('tr-TR')}</strong>
                            {u.solved_count > 0 && (
                              <span className={`badge ${u.accuracy >= 70 ? 'badge-success' : u.accuracy >= 45 ? 'badge-warning' : 'badge-danger'}`}>
                                %{u.accuracy}
                              </span>
                            )}
                          </div>
                        </td>
                        <td>
                          <span title={formatDateTimeTR(u.last_active_at || u.last_sign_in_at)}>
                            {formatRelative(u.last_active_at || u.last_sign_in_at)}
                          </span>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
                            <button
                              type="button"
                              className="btn btn-secondary"
                              style={{ padding: '0.4rem 0.55rem', color: 'var(--color-warning)' }}
                              title="Premium Erişim Yönet"
                              onClick={() => openPremiumModal(u)}
                            >
                              <Crown size={14} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary"
                              style={{ padding: '0.4rem 0.55rem', color: 'var(--color-secondary)' }}
                              title="Bu Kullanıcıya Bildirim Gönder"
                              onClick={() => onSendNotificationToUser(u.id)}
                            >
                              <Bell size={14} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary"
                              style={{ padding: '0.4rem 0.55rem' }}
                              title="Kullanıcı Detayı"
                              onClick={() => setInspectUser(u)}
                            >
                              <Eye size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      {filteredUsers.length > PAGE_SIZE && (
        <div className="pagination-bar">
          <span>
            Toplam <strong>{filteredUsers.length.toLocaleString('tr-TR')}</strong> kullanıcıdan{' '}
            <strong>{(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filteredUsers.length)}</strong> arası gösteriliyor
          </span>
          <div className="pagination-controls">
            <button
              type="button"
              className="btn btn-secondary"
              style={{ padding: '0.4rem 0.7rem' }}
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft size={15} /> Önceki
            </button>
            <span style={{ padding: '0 0.5rem', fontWeight: 600 }}>
              {page} / {totalPages}
            </span>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ padding: '0.4rem 0.7rem' }}
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Sonraki <ChevronRight size={15} />
            </button>
          </div>
        </div>
      )}

      {/* User Detail Modal */}
      {inspectUser && (
        <div className="modal-overlay" onClick={() => setInspectUser(null)}>
          <div className="modal-content" style={{ maxWidth: '540px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <span className="user-avatar" style={{ width: 40, height: 40, fontSize: '1rem' }}>
                  {inspectUser.full_name.slice(0, 1).toUpperCase()}
                </span>
                <div>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>{inspectUser.full_name}</h3>
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{inspectUser.email || 'E-posta yok'}</p>
                </div>
              </div>
              <button type="button" onClick={() => setInspectUser(null)}><X size={18} /></button>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem', fontSize: '0.86rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.6rem 0.8rem', borderRadius: 8, background: 'rgba(0,0,0,0.22)' }}>
                <span style={{ color: 'var(--text-muted)' }}>Kullanıcı ID</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <code style={{ fontSize: '0.76rem' }}>{inspectUser.id}</code>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(inspectUser.id);
                      triggerAlert('success', 'Kullanıcı ID kopyalandı.');
                    }}
                  >
                    <Copy size={13} color="var(--text-secondary)" />
                  </button>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
                <div style={{ padding: '0.7rem', borderRadius: 8, background: 'rgba(0,0,0,0.18)', border: '1px solid var(--border-primary)' }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Çözülen Soru / Doğruluk</div>
                  <strong style={{ fontSize: '1.05rem' }}>{inspectUser.solved_count} · %{inspectUser.accuracy}</strong>
                </div>
                <div style={{ padding: '0.7rem', borderRadius: 8, background: 'rgba(0,0,0,0.18)', border: '1px solid var(--border-primary)' }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Tamamlanan Sınav</div>
                  <strong style={{ fontSize: '1.05rem' }}>{inspectUser.quiz_count}</strong>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border-primary)', paddingTop: '0.6rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Kayıt Tarihi:</span>
                <strong>{formatDateTimeTR(inspectUser.created_at)}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Son Aktivite:</span>
                <strong>{formatDateTimeTR(inspectUser.last_active_at || inspectUser.last_sign_in_at)}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Ehliyet / Sınav Tarihi:</span>
                <strong>{inspectUser.license_type || '—'} / {formatDateTR(inspectUser.exam_date)}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Tema / Saat Dilimi:</span>
                <strong>{inspectUser.app_theme || '—'} · {inspectUser.timezone || '—'}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Push Token:</span>
                <strong style={{ color: isValidExpoToken(inspectUser.expo_push_token) ? 'var(--color-success)' : 'var(--text-muted)' }}>
                  {isValidExpoToken(inspectUser.expo_push_token) ? 'Geçerli Token Mevcut' : 'Kayıtlı Token Yok'}
                </strong>
              </div>
              {inspectUser.premium_note && (
                <div style={{ padding: '0.65rem 0.85rem', borderRadius: 8, background: 'rgba(245, 158, 11, 0.1)', border: '1px solid rgba(245, 158, 11, 0.25)', fontSize: '0.82rem' }}>
                  <strong>Premium Notu:</strong> {inspectUser.premium_note}
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  const id = inspectUser.id;
                  setInspectUser(null);
                  onSendNotificationToUser(id);
                }}
              >
                <Bell size={14} /> Bildirim Gönder
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  const target = inspectUser;
                  setInspectUser(null);
                  openPremiumModal(target);
                }}
              >
                <Crown size={14} /> Premium Yönet
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Premium Grant / Revoke Modal */}
      {premiumModalUser && (
        <div className="modal-overlay" onClick={() => setPremiumModalUser(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Crown size={18} color="var(--color-warning)" /> Premium Erişim Yönetimi
              </h3>
              <button type="button" onClick={() => setPremiumModalUser(null)}><X size={18} /></button>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ padding: '0.8rem 1rem', borderRadius: 10, background: 'rgba(0,0,0,0.22)', border: '1px solid var(--border-primary)' }}>
                <div style={{ fontWeight: 700 }}>{premiumModalUser.full_name}</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{premiumModalUser.email || premiumModalUser.id}</div>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Süre Seçimi</label>
                <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                  {[
                    { key: '7d', label: '7 Gün' },
                    { key: '30d', label: '30 Gün' },
                    { key: '90d', label: '90 Gün' },
                    { key: 'lifetime', label: 'Süresiz' },
                    { key: 'custom', label: 'Özel Tarih' },
                  ].map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      className={`notif-quick-time-btn ${grantMode === opt.key ? 'range-button-active' : ''}`}
                      onClick={() => setGrantMode(opt.key as any)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {grantMode === 'custom' && (
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <Calendar size={14} /> Bitiş Tarihi
                  </label>
                  <input
                    type="date"
                    className="form-input"
                    value={customExpiry}
                    onChange={(e) => setCustomExpiry(e.target.value)}
                  />
                </div>
              )}

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Kaynak</label>
                <select className="form-select" value={grantSource} onChange={(e) => setGrantSource(e.target.value as any)}>
                  <option value="manual">Manuel Tanımlama</option>
                  <option value="promo">Promosyon / Hediye</option>
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Yönetici Notu (İsteğe Bağlı)</label>
                <input
                  type="text"
                  className="form-input"
                  value={grantNote}
                  onChange={(e) => setGrantNote(e.target.value)}
                  placeholder="Örn: Destek telafisi / Influencer hediyesi"
                />
              </div>
            </div>
            <div className="modal-footer" style={{ justifyContent: 'space-between' }}>
              {premiumModalUser.is_premium ? (
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ color: 'var(--color-danger)' }}
                  disabled={savingPremium}
                  onClick={handleRevokePremium}
                >
                  Premium'u Kaldır
                </button>
              ) : (
                <span />
              )}
              <div style={{ display: 'flex', gap: '0.6rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setPremiumModalUser(null)}>
                  İptal
                </button>
                <button type="button" className="btn btn-primary" disabled={savingPremium} onClick={handleGrantPremium}>
                  {savingPremium ? <Loader2 size={15} className="spinner" style={{ width: 15, height: 15, borderWidth: 2 }} /> : <Check size={15} />}
                  Premium Tanımla
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
