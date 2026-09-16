import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSubscriptionStore } from './useSubscriptionStore';
import { analytics } from '../services/analytics';

/**
 * Türkiye (Europe/Istanbul) saat dilimine göre YYYY-MM-DD formatında tarih döner.
 * Cihaz saati veya UTC farkından etkilenmez.
 */
export function getTurkeyDateString(date: Date = new Date()): string {
    try {
        const formatter = new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Europe/Istanbul',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        });
        return formatter.format(date); // Format: YYYY-MM-DD
    } catch {
        // Fallback: UTC+3 manuel hesaplama
        const utc = date.getTime() + date.getTimezoneOffset() * 60000;
        const trDate = new Date(utc + 3600000 * 3);
        const y = trDate.getFullYear();
        const m = String(trDate.getMonth() + 1).padStart(2, '0');
        const d = String(trDate.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    }
}

/**
 * Türkiye saatine göre dünün tarihini döner.
 */
export function getTurkeyYesterdayString(): string {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return getTurkeyDateString(d);
}

interface StreakState {
    streakCount: number;
    bestStreak: number;
    lastCompletedDate: string | null;
    lastRewardDate: string | null;
    
    // Yardımcı hesaplamalar
    isCompletedToday: () => boolean;
    checkStreakIntegrity: () => void;
    completeDailyChallenge: () => { awarded: boolean; streakCount: number };
}

export const useStreakStore = create<StreakState>()(
    persist(
        (set, get) => ({
            streakCount: 0,
            bestStreak: 0,
            lastCompletedDate: null,
            lastRewardDate: null,

            isCompletedToday: () => {
                const today = getTurkeyDateString();
                return get().lastCompletedDate === today;
            },

            /**
             * Uygulama açılışında dünün kaçırılıp kaçırılmadığını kontrol eder.
             * Dün kaçırıldıysa seriyi sıfırlar ama kullanıcıyı cezalandırmaz.
             */
            checkStreakIntegrity: () => {
                const { lastCompletedDate, streakCount } = get();
                if (!lastCompletedDate || streakCount === 0) return;

                const today = getTurkeyDateString();
                const yesterday = getTurkeyYesterdayString();

                // Eğer son tamamlanma tarihi bugün veya dün değilse, seri kırılmıştır
                if (lastCompletedDate !== today && lastCompletedDate !== yesterday) {
                    set({ streakCount: 0 });
                }
            },

            /**
             * Günlük görevi tamamlar.
             * KESİNLİKLE IDEMPOTENT'TİR: Aynı gün 100 kere çağrılsa dahi
             * streak ve +1 kredi ödülü sadece 1 kez artırılır.
             */
            completeDailyChallenge: () => {
                const today = getTurkeyDateString();
                const yesterday = getTurkeyYesterdayString();
                const { lastCompletedDate, lastRewardDate, streakCount, bestStreak } = get();

                // 1. Zaten bugün tamamlanmış mı? Mükerrer işlem engeli
                if (lastCompletedDate === today) {
                    return { awarded: false, streakCount };
                }

                // 2. Yeni seri hesaplama
                let newStreak = 1;
                if (lastCompletedDate === yesterday) {
                    newStreak = streakCount + 1;
                }

                const newBest = Math.max(bestStreak, newStreak);

                // 3. Kredi ödülü sadece o gün ilk kezse verilir
                let creditAwarded = false;
                if (lastRewardDate !== today) {
                    useSubscriptionStore.getState().addCredits(1);
                    creditAwarded = true;
                    analytics.trackEvent({
                        eventName: 'daily_challenge_reward_claimed',
                        metadata: { streak: newStreak, credits_awarded: 1, date: today }
                    });
                }

                set({
                    streakCount: newStreak,
                    bestStreak: newBest,
                    lastCompletedDate: today,
                    lastRewardDate: today,
                });

                analytics.trackEvent({
                    eventName: 'daily_challenge_completed',
                    metadata: { streak: newStreak, is_new_streak: newStreak === 1, date: today }
                });

                return { awarded: creditAwarded, streakCount: newStreak };
            },
        }),
        {
            name: 'ehliyet_streak_storage',
            storage: createJSONStorage(() => AsyncStorage),
        }
    )
);
