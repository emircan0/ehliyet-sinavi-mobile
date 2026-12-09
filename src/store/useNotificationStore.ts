import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
    fetchServerNotifications,
    markServerNotificationAsRead,
    markServerCampaignAsRead,
    markAllServerNotificationsAsRead,
    clearServerNotifications,
    ServerNotificationRow,
} from '../api/notifications';

export type NotificationType = 'success' | 'warning' | 'info' | 'system';

export interface AppNotification {
    id: string;
    serverId?: string;
    campaignId?: string;
    title: string;
    message: string;
    time: string;
    createdAt?: string;
    type: NotificationType;
    isRead: boolean;
    source?: 'server' | 'local';
    data?: Record<string, unknown>;
}

interface NotificationState {
    notifications: AppNotification[];
    isSyncing: boolean;
    addNotification: (notif: Omit<AppNotification, 'id' | 'isRead' | 'time'> & { isRead?: boolean }) => void;
    syncFromServer: (userId: string) => Promise<void>;
    upsertServerNotification: (row: ServerNotificationRow) => void;
    markAsRead: (id: string) => void;
    markCampaignAsRead: (userId: string, campaignId: string) => void;
    markAllAsRead: (userId?: string) => void;
    clearAll: (userId?: string) => void;
}

export function formatNotificationTime(createdAt?: string, fallback?: string): string {
    if (!createdAt) return fallback || 'Bugün';
    const date = new Date(createdAt);
    if (Number.isNaN(date.getTime())) return fallback || 'Bugün';

    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return 'Az önce';
    if (diffMins < 60) return `${diffMins} dk önce`;

    const isSameDay =
        date.getDate() === now.getDate() &&
        date.getMonth() === now.getMonth() &&
        date.getFullYear() === now.getFullYear();

    const hhmm = date.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
    if (isSameDay) return `Bugün ${hhmm}`;

    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const isYesterday =
        date.getDate() === yesterday.getDate() &&
        date.getMonth() === yesterday.getMonth() &&
        date.getFullYear() === yesterday.getFullYear();

    if (isYesterday) return `Dün ${hhmm}`;

    return date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }) + ` ${hhmm}`;
}

const mapServerRow = (row: ServerNotificationRow): AppNotification => ({
    id: `srv-${row.id}`,
    serverId: row.id,
    campaignId: row.campaign_id || undefined,
    title: row.title,
    message: row.message,
    time: formatNotificationTime(row.created_at),
    createdAt: row.created_at,
    type: row.type || 'info',
    isRead: row.is_read,
    source: 'server',
    data: row.data || undefined,
});

const sortNotificationsDesc = (items: AppNotification[]): AppNotification[] => {
    return [...items].sort((a, b) => {
        const ta = a.createdAt ? Date.parse(a.createdAt) : 0;
        const tb = b.createdAt ? Date.parse(b.createdAt) : 0;
        return tb - ta;
    });
};

const DEFAULT_NOTIFICATIONS: AppNotification[] = [
    {
        id: 'welcome-notif-1',
        title: 'Ehliyet Sınavı Uygulamasına Hoş Geldin! 🎉',
        message: 'Sınava en iyi şekilde hazırlanman için her gün güncel sorular ve hatırlatmalar seni bekliyor.',
        time: 'Bugün',
        type: 'system',
        isRead: false,
        source: 'local',
    },
    {
        id: 'welcome-notif-2',
        title: 'Günlük Pratik Yapmayı Unutma 🚦',
        message: 'Günde 10 soru çözerek sınava hazırlık sürecini hızlandırabilirsin.',
        time: 'Bugün',
        type: 'info',
        isRead: false,
        source: 'local',
    }
];

export const useNotificationStore = create<NotificationState>()(
    persist(
        (set, get) => ({
            notifications: DEFAULT_NOTIFICATIONS,
            isSyncing: false,

            addNotification: (notif) => set((state) => {
                const campaignId =
                    notif.campaignId ||
                    (typeof notif.data?.campaign_id === 'string' ? notif.data.campaign_id : undefined);

                // Aynı campaignId varsa mevcut kaydı güncelle/koru (çift kayıt önleme)
                if (campaignId) {
                    const existingIndex = state.notifications.findIndex(
                        (n) => n.campaignId === campaignId
                    );
                    if (existingIndex !== -1) {
                        if (notif.isRead && !state.notifications[existingIndex].isRead) {
                            const updated = [...state.notifications];
                            updated[existingIndex] = { ...updated[existingIndex], isRead: true };
                            return { notifications: updated };
                        }
                        return state;
                    }
                }

                // Aynı başlık ve mesajdaki bildirimin tekrar eklenmesini önle (spama karşı)
                const exists = state.notifications.some(
                    (n) => n.title === notif.title && n.message === notif.message
                );
                if (exists) return state;

                const nowIso = notif.createdAt || new Date().toISOString();
                return {
                    notifications: [
                        {
                            ...notif,
                            campaignId,
                            id: `notif-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
                            isRead: notif.isRead ?? false,
                            createdAt: nowIso,
                            source: notif.source || 'local',
                            time: new Date(nowIso).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
                        },
                        ...state.notifications,
                    ].slice(0, 100),
                };
            }),

            syncFromServer: async (userId: string) => {
                if (!userId) return;
                set({ isSyncing: true });
                try {
                    const serverRows = await fetchServerNotifications(userId, 50);
                    const serverItems = serverRows.map(mapServerRow);

                    set((state) => {
                        const serverCampaignIds = new Set(
                            serverItems.map((s) => s.campaignId).filter(Boolean) as string[]
                        );
                        const serverTitleKeys = new Set(
                            serverItems.map((s) => `${s.title}::${s.message}`)
                        );

                        // Yerel bildirimleri koru, ancak sunucudan gelenlerle çakışan (aynı campaignId veya push kopyası) yerel kopyaları temizle
                        const keptLocal = state.notifications.filter((n) => {
                            if (n.source === 'server' || n.serverId) return false;
                            if (n.campaignId && serverCampaignIds.has(n.campaignId)) return false;
                            if (serverTitleKeys.has(`${n.title}::${n.message}`)) return false;
                            return true;
                        });

                        return {
                            notifications: sortNotificationsDesc([...serverItems, ...keptLocal]).slice(0, 100),
                        };
                    });
                } finally {
                    set({ isSyncing: false });
                }
            },

            upsertServerNotification: (row: ServerNotificationRow) => set((state) => {
                const incoming = mapServerRow(row);
                const filtered = state.notifications.filter((n) => {
                    if (n.serverId === incoming.serverId) return false;
                    if (incoming.campaignId && n.campaignId === incoming.campaignId) return false;
                    if (n.title === incoming.title && n.message === incoming.message) return false;
                    return true;
                });
                return {
                    notifications: sortNotificationsDesc([incoming, ...filtered]).slice(0, 100),
                };
            }),

            markAsRead: (id) => {
                const target = get().notifications.find((n) => n.id === id);
                set((state) => ({
                    notifications: state.notifications.map((n) =>
                        n.id === id ? { ...n, isRead: true } : n
                    ),
                }));
                if (target?.serverId) {
                    markServerNotificationAsRead(target.serverId);
                }
            },

            markCampaignAsRead: (userId, campaignId) => {
                if (!campaignId) return;
                set((state) => ({
                    notifications: state.notifications.map((n) =>
                        n.campaignId === campaignId ? { ...n, isRead: true } : n
                    ),
                }));
                if (userId) {
                    markServerCampaignAsRead(userId, campaignId);
                }
            },

            markAllAsRead: (userId?: string) => {
                set((state) => ({
                    notifications: state.notifications.map((n) => ({ ...n, isRead: true })),
                }));
                if (userId) {
                    markAllServerNotificationsAsRead(userId);
                }
            },

            clearAll: (userId?: string) => {
                set({ notifications: [] });
                if (userId) {
                    clearServerNotifications(userId);
                }
            },
        }),
        {
            name: 'notification-storage',
            storage: createJSONStorage(() => AsyncStorage),
            partialize: (state) => ({ notifications: state.notifications }),
        }
    )
);
