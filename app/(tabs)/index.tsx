import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StatusBar, RefreshControl, Modal, Alert, TextInput } from 'react-native';
import { useRouter, router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
    Play, Car, Heart, ShieldAlert, GraduationCap,
    Bell, ChevronRight, Sparkles, Zap,
    X, CheckCircle2, Award, Clock, Info, Timer, Crown,
    BrainCircuit, XCircle, Star, BookOpen, TrendingUp, Trophy, Target
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { ScreenLayout } from '../../src/components/ScreenLayout';
import { LeaderboardWidget } from '../../src/components/LeaderboardWidget';
import { fetchHomeDashboardData } from '../../src/api/queries';
import { useSubscriptionStore } from '../../src/store/useSubscriptionStore';
import { useStreakStore } from '../../src/store/useStreakStore';
import { useAuth } from '../../src/hooks/useAuth';
import { usePremiumAccess } from '../../src/hooks/usePremiumAccess';
import { useNotificationStore, NotificationType, formatNotificationTime } from '../../src/store/useNotificationStore';
import { useThemeMode } from '../../src/hooks/useThemeMode';
import { adService } from '../../src/services/adService';
import { purchaseService } from '../../src/services/purchaseService';
import { analytics } from '../../src/services/analytics';
import { supabase } from '../../src/api/supabase';
import { containsProfanity } from '../../src/utils/profanityFilter';



// İkon ve Renk Eşleştirici
const getNotificationUI = (type: NotificationType) => {
    switch (type) {
        case 'success': return { icon: Award, color: '#10b981', bg: 'bg-emerald-50' };
        case 'warning': return { icon: Clock, color: '#f59e0b', bg: 'bg-amber-50' };
        case 'info': return { icon: Info, color: '#3b82f6', bg: 'bg-blue-50' };
        case 'system': return { icon: Sparkles, color: '#8b5cf6', bg: 'bg-violet-50' };
        default: return { icon: Bell, color: '#64748b', bg: 'bg-slate-50' };
    }
};

import { SafeAreaView } from 'react-native-safe-area-context';

export default function Home() {
    // Global router object is context-free
    // const router = useRouter(); // <-- Bu satırı devredışı bıraktık
    const { user } = useAuth();
    const isPremium = useSubscriptionStore(state => state.isPremium);
    const credits = useSubscriptionStore(state => state.credits);
    const addCredits = useSubscriptionStore(state => state.addCredits);
    const checkSub = useSubscriptionStore(state => state.checkSubscriptionStatus);
    const { checkAccess } = usePremiumAccess();

    // ABONELİK KONTROLÜ
    useEffect(() => {
        checkSub();
    }, []);

    // Store Bağlantısı
    const { notifications, isSyncing: isSyncingNotifications, syncFromServer, markAsRead, markAllAsRead } = useNotificationStore();
    const unreadCount = notifications.filter(n => !n.isRead).length;

    // Günlük Seri (Streak) Bağlantısı
    const streakCount = useStreakStore(state => state.streakCount);
    const bestStreak = useStreakStore(state => state.bestStreak);
    const isDailyCompleted = useStreakStore(state => state.isCompletedToday());

    useEffect(() => {
        useStreakStore.getState().checkStreakIntegrity();
        analytics.trackEvent({
            eventName: 'daily_challenge_viewed',
            metadata: { streak: streakCount, completed_today: isDailyCompleted }
        });
    }, []);

    const [isLoading, setIsLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [timeLeft, setTimeLeft] = useState<{ hours: number, minutes: number, seconds: number } | null>(null);
    const [showNotifications, setShowNotifications] = useState(false);
    const [userName, setUserName] = useState('Yükleniyor...');
    const [questionCounts, setQuestionCounts] = useState({ trafik: 0, ilkyardim: 0, motor: 0, adap: 0 });

    // Isim Toplama Modalı State'leri
    const [showNamePrompt, setShowNamePrompt] = useState(false);
    const [newName, setNewName] = useState('');
    const [isSavingName, setIsSavingName] = useState(false);

    // PREMIUM PROMOSYON ZAMANLAYICISI (Her gün gece yarısına geri sayım)
    useEffect(() => {
        if (isPremium) return;

        let interval: ReturnType<typeof setInterval> | null = null;
        let isMounted = true;

        const updateTimer = () => {
            if (!isMounted) return;
            const now = new Date();
            const endOfDay = new Date();
            endOfDay.setHours(23, 59, 59, 999);
            const diff = endOfDay.getTime() - now.getTime();

            const hours = Math.floor(diff / (1000 * 60 * 60));
            const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((diff % (1000 * 60)) / 1000);

            setTimeLeft({ hours, minutes, seconds });
        };

        updateTimer();
        interval = setInterval(updateTimer, 1000);

        return () => {
            isMounted = false;
            if (interval) clearInterval(interval);
        };
    }, [isPremium]);

    const performDataLoad = async (forceRefresh = false) => {
        try {
            const data = await fetchHomeDashboardData(forceRefresh);
            return data;
        } catch (error) {
            console.error("Dashboard verisi çekilirken hata:", error);
            return { fullName: "Kullanıcı", counts: { trafik: 0, ilkyardim: 0, motor: 0, adap: 0 } };
        }
    };

    useEffect(() => {
        let isMounted = true;
        const initList = async () => {
            const data = await performDataLoad();
            if (isMounted) {
                setUserName(data.fullName);
                setQuestionCounts(data.counts);
                setIsLoading(false);

                // Eğer isimsiz ise veya uygunsuz bir ismi varsa isim sorma ekranını çıkar
                const nameCheck = data.fullName ? data.fullName.trim() : '';
                const placeholderNames = ['İsimsiz Sürücü', 'Sürücü Adayı', 'Misafir Sürücü', 'Misafir', 'Sürücü'];
                const isGuest = await AsyncStorage.getItem('is_guest') === 'true';
                
                if (!isGuest && (!nameCheck || placeholderNames.includes(nameCheck) || containsProfanity(nameCheck))) {
                    setShowNamePrompt(true);
                }
            }
        };
        initList();
        return () => { isMounted = false; };
    }, [user]);

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        const data = await performDataLoad(true);
        setUserName(data.fullName);
        setQuestionCounts(data.counts);
        setRefreshing(false);
    }, []);

    const categories = [
        { id: 'trafik', name: 'Trafik ve Çevre', icon: Car, color: '#2563eb', bg: 'bg-blue-50' },
        { id: 'ilkyardim', name: 'İlk Yardım', icon: Heart, color: '#ef4444', bg: 'bg-red-50' },
        { id: 'motor', name: 'Araç Tekniği', icon: ShieldAlert, color: '#f59e0b', bg: 'bg-amber-50' },
        { id: 'adap', name: 'Trafik Adabı', icon: GraduationCap, color: '#8b5cf6', bg: 'bg-violet-50' },
    ];

    const triggerRandomAd = () => {
        const adShown = adService.showRewarded(() => {
            // Kullanıcıya 3 kredi verelim
            addCredits(3);
            Alert.alert("Tebrikler!", "3 Kredi kazandınız.");
        });
        
        if (!adShown) {
            Alert.alert("Bilgi", "Video reklam henüz yüklenmedi, lütfen birkaç saniye sonra tekrar deneyin.");
        }
    };

    const handleGeneralExam = async () => {
        if (isPremium) {
            router.push('/quiz/general' as any);
            return;
        }

        // Eğer yarıda kalmış bir genel deneme varsa doğrudan devam ettir
        try {
            const savedStateStr = await AsyncStorage.getItem('@quiz_state_general');
            if (savedStateStr) {
                const parsed = JSON.parse(savedStateStr);
                if (parsed?.questions && parsed.questions.length > 0) {
                    router.push({ pathname: '/quiz/[id]', params: { id: 'general', accessGranted: 'true' } });
                    return;
                }
            }
        } catch (e) {
            console.error("Yarıda kalan sınav kontrolü hatası:", e);
        }

        checkAccess({
            onSuccess: () => {
                router.push({ pathname: '/quiz/[id]', params: { id: 'general', accessGranted: 'true' } });
            },
            featureName: 'Genel Deneme',
            onAdRequired: triggerRandomAd,
            creditCost: 3
        });
    };

    const handleMistakes = () => {
        checkAccess({
            onSuccess: () => {
                router.push('/quiz/mistakes' as any);
            },
            featureName: 'Hatalarım',
            onAdRequired: triggerRandomAd,
            creditCost: 2
        });
    };

    const handleFavorites = () => {
        checkAccess({
            onSuccess: () => {
                router.push('/quiz/favorites' as any);
            },
            featureName: 'Favori Sorular',
            onAdRequired: triggerRandomAd,
            creditCost: 2
        });
    };

    const handleNotes = () => {
        checkAccess({
            onSuccess: () => {
                router.push('/notes' as any);
            },
            featureName: 'Sınav Notları',
            onAdRequired: triggerRandomAd,
            creditCost: 20
        });
    };

    const handleSaveName = async () => {
        const trimmed = newName.trim();
        if (!trimmed || trimmed.length < 2) {
            Alert.alert('Hata', 'Lütfen geçerli bir isim giriniz.');
            return;
        }

        if (containsProfanity(trimmed)) {
            Alert.alert('Uyarı', 'Lütfen geçerli ve uygun bir isim giriniz.');
            return;
        }

        setIsSavingName(true);
        try {
            // Update auth profile
            await supabase.auth.updateUser({
                data: { full_name: trimmed }
            });
            // Update profiles table
            const { data: { user } } = await supabase.auth.getUser();
            if (user) {
                await supabase.from('profiles').update({ full_name: trimmed }).eq('id', user.id);
            }
            setUserName(trimmed);
            setShowNamePrompt(false);
            Alert.alert('Teşekkürler!', 'Profil adınız başarıyla güncellendi.');
        } catch (error) {
            console.error('İsim kaydedilirken hata:', error);
            Alert.alert('Hata', 'İsminiz kaydedilemedi, lütfen tekrar deneyin.');
        } finally {
            setIsSavingName(false);
        }
    };

    const { isDarkMode, colorScheme } = useThemeMode();

    if (isLoading) return <HomeSkeleton />;

    return (
        <SafeAreaView className="flex-1 bg-base" edges={['top']}>
            <StatusBar barStyle={isDarkMode ? "light-content" : "dark-content"} />

            {/* --- HEADER --- */}
            <View className="px-6 py-2 flex-row justify-between items-center z-10 mt-2">
                <View className="flex-1 pr-4">
                    <Text className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">
                        Hoş Geldin
                    </Text>
                    <Text className="text-[26px] font-bold text-slate-800 dark:text-white leading-tight" numberOfLines={1}>
                        {(userName || 'Sürücü').split(' ')[0]}
                    </Text>
                </View>

                {/* STREAK & BİLDİRİM ZİL BUTONU */}
                <View className="flex-row items-center gap-x-2">
                    {/* STREAK (ALEV) ROZETİ */}
                    <TouchableOpacity
                        activeOpacity={0.7}
                        onPress={() => {
                            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                            Alert.alert(
                                streakCount > 0 ? `🔥 ${streakCount} Günlük Seri!` : '🔥 Günlük Seri',
                                streakCount > 0
                                    ? `Tebrikler! ${streakCount} gündür aralıksız pratik yapıyorsun.\n\nEn iyi rekorun: ${bestStreak} gün.`
                                    : 'Her gün 5 soru çözerek serini başlatabilir ve her gün +1 bedava kredi kazanabilirsin!',
                                [{ text: 'Harika!' }]
                            );
                        }}
                        className={`flex-row items-center px-3 py-2 rounded-full border shadow-sm ${
                            streakCount > 0
                                ? 'bg-orange-50 dark:bg-orange-950/40 border-orange-200 dark:border-orange-800/50 shadow-orange-500/10'
                                : 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800 shadow-slate-200/50 dark:shadow-none'
                        }`}
                    >
                        <Text className="text-base mr-1">{streakCount > 0 ? '🔥' : '⚡'}</Text>
                        <Text className={`text-[13px] font-bold ${
                            streakCount > 0 ? 'text-orange-600 dark:text-orange-400' : 'text-slate-600 dark:text-slate-400'
                        }`}>
                            {streakCount > 0 ? `${streakCount} Gün` : 'Seri'}
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        onPress={() => {
                            setShowNotifications(true);
                            if (user?.id) {
                                syncFromServer(user.id);
                            }
                        }}
                        className="w-11 h-11 bg-white dark:bg-slate-900 rounded-full items-center justify-center border border-slate-100 dark:border-slate-800 shadow-sm shadow-slate-200/50 dark:shadow-none active:opacity-70"
                    >
                        <Bell size={20} color={isDarkMode ? "#94a3b8" : "#64748b"} />
                        {unreadCount > 0 && (
                            <View className="absolute top-2.5 right-2.5 w-3 h-3 bg-red-500 rounded-full border-2 border-white dark:border-slate-900" />
                        )}
                    </TouchableOpacity>
                </View>
            </View>

            <ScrollView
                className="flex-1 mt-4"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 120 }}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            >
                {/* --- YENİ CÜZDAN / KREDİ KARTI --- */}
                {!isPremium && (
                    <View className="px-6 mb-6 mt-1">
                        <View className="bg-white dark:bg-slate-900 rounded-[20px] p-4 border border-slate-100 dark:border-slate-800/60 shadow-sm shadow-slate-200/50 dark:shadow-none">
                            <View className="flex-row justify-between items-center mb-3">
                                <View className="flex-row items-center flex-1 mr-2">
                                    <View className="w-10 h-10 bg-amber-50 dark:bg-amber-500/10 rounded-[14px] items-center justify-center mr-3 border border-amber-100/50 dark:border-amber-500/20">
                                        <Zap size={20} color="#f59e0b" fill="#f59e0b" />
                                    </View>
                                    <View className="flex-1">
                                        <Text className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1" numberOfLines={1}>Mevcut Kredin</Text>
                                        <Text className="text-[17px] font-bold text-slate-800 dark:text-white leading-none" numberOfLines={1}>{credits} Kredi</Text>
                                    </View>
                                </View>
                                <TouchableOpacity
                                    onPress={triggerRandomAd}
                                    activeOpacity={0.7}
                                    className="bg-emerald-500 dark:bg-emerald-600 px-3.5 py-2.5 rounded-xl flex-row items-center justify-center shadow-sm shadow-emerald-500/30 dark:shadow-none"
                                >
                                    <Play size={12} color="#ffffff" fill="#ffffff" className="mr-1.5" />
                                    <Text className="text-white font-bold text-[12px] tracking-wide mr-1.5">Kazan</Text>
                                    <View className="bg-white/25 rounded-md px-1.5 py-0.5">
                                        <Text className="text-white font-bold text-[10px] tracking-tight">+3</Text>
                                    </View>
                                </TouchableOpacity>
                            </View>
                            
                            <View className="bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl flex-row items-center mt-1">
                                <View style={{ marginRight: 10 }}>
                                    <Info size={15} color={isDarkMode ? "#94a3b8" : "#64748b"} />
                                </View>
                                <Text className="text-[12px] flex-1 font-medium text-slate-500 dark:text-slate-400 leading-snug">
                                    Reklam izleyerek +3 kredi kazanıp kilitli özellikleri açabilirsin.
                                </Text>
                            </View>
                        </View>
                    </View>
                )}
                {/* --- PREMIUM KAMPANYA --- */}
                {!isPremium && timeLeft && (
                    <View className="px-6 mb-6">
                        <TouchableOpacity
                            onPress={() => purchaseService.presentPaywall().then((success: boolean) => {
                                if (success) checkSub();
                            })}
                            activeOpacity={0.9}
                            className="bg-rose-600 dark:bg-rose-900 rounded-[24px] p-5 flex-row items-center relative overflow-hidden shadow-lg shadow-rose-600/30 border border-rose-500/50 dark:border-rose-800"
                        >
                            <View className="flex-1 pr-4 z-10">
                                <View className="flex-row items-center bg-white/20 dark:bg-rose-950/40 self-start px-2 py-1 rounded-lg mb-2 border border-white/20 dark:border-rose-800/50">
                                    <Timer size={12} color="#ffffff" className="mr-1.5" />
                                    <Text className="text-white text-[10px] font-bold uppercase tracking-wider">
                                        SON FIRSAT: {timeLeft.hours.toString().padStart(2, '0')}:{timeLeft.minutes.toString().padStart(2, '0')}:{timeLeft.seconds.toString().padStart(2, '0')}
                                    </Text>
                                </View>
                                <Text className="text-white font-bold text-[19px] leading-6 mb-1">
                                    Zamlardan Etkilenmeyin
                                </Text>
                                <Text className="text-rose-100/90 text-[12px] font-medium leading-4">
                                    Premium'a geçerek sınırsız erişim hakkını indirimli fiyattan yakalayın!
                                </Text>
                            </View>
                            <View className="w-12 h-12 bg-white/20 rounded-[16px] items-center justify-center z-10 border border-white/20 backdrop-blur-sm">
                                <Crown size={24} color="#ffffff" />
                            </View>

                            {/* Arka plan efektleri */}
                            <View className="absolute -right-6 -bottom-6 w-32 h-32 bg-rose-500/30 blur-2xl rounded-full" />
                            <View className="absolute right-12 -top-12 w-24 h-24 bg-rose-400/20 blur-2xl rounded-full" />
                        </TouchableOpacity>
                    </View>
                )}

                {/* --- GÜNÜN GÖREVİ (STREAK & DAILY CHALLENGE) --- */}
                <View className="px-6 mb-4">
                    <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={() => {
                            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                            if (isDailyCompleted) {
                                Alert.alert(
                                    "Bugünkü Görev Tamamlandı! 🎉",
                                    `Bugünün 5 sorusunu tamamlayarak serini korudun (${streakCount} Gün).\n\nYarın Türkiye saatiyle 00:00'dan sonra yeni sorularla serini uzatabilirsin!`,
                                    [{ text: "Tamam" }]
                                );
                            } else {
                                router.push({ pathname: '/quiz/[id]', params: { id: 'daily' } });
                            }
                        }}
                        className={`rounded-[26px] p-5 relative overflow-hidden border shadow-md ${
                            isDailyCompleted
                                ? 'bg-emerald-500/10 dark:bg-emerald-950/25 border-emerald-500/30'
                                : 'bg-orange-500/10 dark:bg-orange-950/30 border-orange-500/30 shadow-orange-500/10'
                        }`}
                    >
                        <View className="relative z-10">
                            <View className="flex-row items-center justify-between mb-2">
                                <View className={`flex-row items-center px-2.5 py-1 rounded-lg border ${
                                    isDailyCompleted
                                        ? 'bg-emerald-500/20 border-emerald-500/30'
                                        : 'bg-orange-500/20 border-orange-500/30'
                                }`}>
                                    <Text className="text-base mr-1.5">{isDailyCompleted ? '🎉' : '🔥'}</Text>
                                    <Text className={`text-[11px] font-bold uppercase tracking-wider ${
                                        isDailyCompleted ? 'text-emerald-700 dark:text-emerald-300' : 'text-orange-700 dark:text-orange-300'
                                    }`}>
                                        {isDailyCompleted ? 'GÜNLÜK GÖREV TAMAMLANDI' : 'GÜNÜN GÖREVİ'}
                                    </Text>
                                </View>

                                {!isDailyCompleted && (
                                    <View className="bg-amber-500/20 px-2 py-0.5 rounded-md border border-amber-500/30">
                                        <Text className="text-amber-700 dark:text-amber-300 font-bold text-[10px]">🎁 +1 Kredi</Text>
                                    </View>
                                )}
                            </View>

                            <Text className="text-slate-800 dark:text-white text-[18px] font-bold mb-1">
                                {isDailyCompleted
                                    ? `Serin Korundu: ${streakCount} Günlük Seri! 🔥`
                                    : streakCount === 0
                                        ? '5 Soruyla Yeni Serini Başlat 🔥'
                                        : `${streakCount} Günlük Serini Koru 🔥`
                                }
                            </Text>

                            <Text className="text-slate-500 dark:text-slate-400 text-[12px] font-normal leading-4 mb-4 pr-6">
                                {isDailyCompleted
                                    ? 'Harikasın! Bugünkü görevini başarıyla tamamladın. Yarın yeni sorularla serini devam ettir.'
                                    : '5 Soru • ~2 Dakika • Günün mini testini çözerek serini koru ve +1 Kredi kazan.'
                                }
                            </Text>

                            <View className={`self-start px-4 py-2.5 rounded-xl flex-row items-center shadow-sm ${
                                isDailyCompleted
                                    ? 'bg-emerald-600 dark:bg-emerald-700'
                                    : 'bg-orange-500 dark:bg-orange-600'
                            }`}>
                                <Text className="text-white font-semibold text-[13px] mr-2">
                                    {isDailyCompleted ? 'Bugün Tamamlandı ✓' : 'Hemen Çöz (~2 dk)'}
                                </Text>
                                <ChevronRight size={15} color="#ffffff" />
                            </View>
                        </View>
                    </TouchableOpacity>
                </View>

                {/* --- ANA AKSİYONLAR (%70 Tercih Edilen İkili: Hızlı Pratik & Hata Tekrarı) --- */}
                <View className="px-6 mb-4 flex-row gap-3">
                    {/* 1. Hızlı Pratik */}
                    <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => router.push('/quiz/quick' as any)}
                        className="flex-1 bg-blue-600 dark:bg-slate-900 rounded-[24px] p-4 relative overflow-hidden shadow-lg shadow-blue-600/20 border border-blue-500/50 dark:border-slate-800 justify-between min-h-[160px]"
                    >
                        <View className="absolute right-[-10] bottom-[-15] opacity-10">
                            <Zap size={95} color="#ffffff" />
                        </View>
                        <View className="bg-white/20 dark:bg-blue-500/20 self-start px-2 py-0.5 rounded-md border border-white/20">
                            <Text className="text-white dark:text-blue-300 text-[10px] font-bold tracking-wider uppercase">⚡ Hızlı Test</Text>
                        </View>
                        <View>
                            <Text className="text-white text-[19px] font-bold leading-tight mb-0.5">10 Soru</Text>
                            <Text className="text-blue-100/80 dark:text-slate-400 text-[11px] leading-tight mb-2.5">Pratik yap, hazır kal</Text>
                            <View className="flex-row items-center">
                                <Text className="text-white font-semibold text-[12px] mr-1">Başla</Text>
                                <ChevronRight size={13} color="#ffffff" />
                            </View>
                        </View>
                    </TouchableOpacity>

                    {/* 2. Hata Tekrarı */}
                    <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={handleMistakes}
                        className="flex-1 bg-rose-500 dark:bg-slate-900 rounded-[24px] p-4 relative overflow-hidden shadow-lg shadow-rose-500/20 border border-rose-400/50 dark:border-slate-800 justify-between min-h-[160px]"
                    >
                        <View className="absolute right-[-10] bottom-[-15] opacity-10">
                            <Target size={95} color="#ffffff" />
                        </View>
                        <View className="bg-white/20 dark:bg-rose-500/20 self-start px-2 py-0.5 rounded-md border border-white/20">
                            <Text className="text-white dark:text-rose-300 text-[10px] font-bold tracking-wider uppercase">🎯 Hata Tekrarı</Text>
                        </View>
                        <View>
                            <Text className="text-white text-[19px] font-bold leading-tight mb-0.5">Yanlışlarım</Text>
                            <Text className="text-rose-100/80 dark:text-slate-400 text-[11px] leading-tight mb-2.5">Hatalarını pekiştir</Text>
                            <View className="flex-row items-center">
                                <Text className="text-white font-semibold text-[12px] mr-1">Temizle</Text>
                                <ChevronRight size={13} color="#ffffff" />
                            </View>
                        </View>
                    </TouchableOpacity>
                </View>

                {/* 2. SECONDARY CARD: Genel Deneme */}
                <View className="px-6 mb-6">
                    <TouchableOpacity
                        activeOpacity={0.7}
                        onPress={handleGeneralExam}
                        className="bg-white dark:bg-slate-900 rounded-[24px] p-5 relative overflow-hidden border border-slate-100 dark:border-slate-800 shadow-sm shadow-slate-200/40 dark:shadow-none"
                    >
                        <View className="absolute -right-4 -bottom-4 opacity-5 dark:opacity-[0.03]">
                            <Trophy size={100} color={isDarkMode ? "#ffffff" : "#000000"} />
                        </View>

                        <View className="flex-row items-center justify-between z-10">
                            <View className="flex-1 pr-4">
                                <View className="flex-row items-center mb-2">
                                    <View className="w-2 h-2 bg-rose-500 rounded-full mr-2" />
                                    <Text className="text-slate-400 dark:text-slate-500 font-semibold text-[10px] uppercase tracking-wider">Sınav Provası</Text>
                                </View>
                                <Text className="text-slate-800 dark:text-white font-bold text-[17px] mb-0.5">Genel Deneme Modu</Text>
                                <Text className="text-slate-500 dark:text-slate-400 text-[12px] font-normal">Güncel sınav konularına yönelik 50 soru.</Text>
                            </View>
                            <View className="w-12 h-12 bg-slate-50 dark:bg-slate-800 rounded-2xl items-center justify-center border border-slate-100 dark:border-slate-700/50 shadow-sm">
                                <ChevronRight size={20} color={isDarkMode ? "#cbd5e1" : "#64748b"} />
                            </View>
                        </View>
                    </TouchableOpacity>
                </View>

                {/* --- HIZLI KISAYOLLAR --- */}
                <View className="px-6 mb-8">
                    <Text className="text-[16px] font-bold text-slate-800 dark:text-white mb-3">Kısayollar</Text>
                    <View className="flex-row justify-between">
                        {/* 1. İstatistik */}
                        <TouchableOpacity 
                            onPress={() => router.push('/statistics' as any)}
                            activeOpacity={0.6}
                            className="bg-white dark:bg-slate-900 items-center justify-center py-4 rounded-[20px] border border-slate-100 dark:border-slate-800 flex-1 mr-2 shadow-sm shadow-slate-200/30 dark:shadow-none"
                        >
                            <View className="w-10 h-10 bg-indigo-50 dark:bg-indigo-500/10 rounded-2xl items-center justify-center mb-2">
                                <TrendingUp size={20} color="#6366f1" />
                            </View>
                            <Text className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">İstatistik</Text>
                        </TouchableOpacity>

                        {/* 2. Hatalarım */}
                        <TouchableOpacity 
                            onPress={handleMistakes}
                            activeOpacity={0.6}
                            className="bg-white dark:bg-slate-900 items-center justify-center py-4 rounded-[20px] border border-slate-100 dark:border-slate-800 flex-1 mr-2 shadow-sm shadow-slate-200/30 dark:shadow-none"
                        >
                            <View className="w-10 h-10 bg-rose-50 dark:bg-rose-500/10 rounded-2xl items-center justify-center mb-2">
                                <XCircle size={20} color="#f43f5e" />
                            </View>
                            <Text className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">Hatalarım</Text>
                        </TouchableOpacity>

                        {/* 3. Favoriler */}
                        <TouchableOpacity 
                            onPress={handleFavorites}
                            activeOpacity={0.6}
                            className="bg-white dark:bg-slate-900 items-center justify-center py-4 rounded-[20px] border border-slate-100 dark:border-slate-800 flex-1 mr-2 shadow-sm shadow-slate-200/30 dark:shadow-none"
                        >
                            <View className="w-10 h-10 bg-amber-50 dark:bg-amber-500/10 rounded-2xl items-center justify-center mb-2">
                                <Star size={20} color="#f59e0b" />
                            </View>
                            <Text className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">Favoriler</Text>
                        </TouchableOpacity>

                        {/* 4. Notlar */}
                        <TouchableOpacity 
                            onPress={handleNotes}
                            activeOpacity={0.6}
                            className="bg-white dark:bg-slate-900 items-center justify-center py-4 rounded-[20px] border border-slate-100 dark:border-slate-800 flex-1 shadow-sm shadow-slate-200/30 dark:shadow-none"
                        >
                            <View className="w-10 h-10 bg-emerald-50 dark:bg-emerald-500/10 rounded-2xl items-center justify-center mb-2">
                                <BookOpen size={20} color="#10b981" />
                            </View>
                            <Text className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">Notlar</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                {/* --- LİDERLİK TABLOSU ÖZETİ --- */}
                <LeaderboardWidget />

                {/* --- AI HOCA PROMOSYON --- */}
                <View className="px-6 mb-8">
                    <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => router.push('/ai-tutor' as any)}
                        className="bg-indigo-600 dark:bg-indigo-900/60 rounded-[24px] p-5 relative overflow-hidden flex-row items-center border border-indigo-500/30 dark:border-indigo-500/20 shadow-lg shadow-indigo-600/20"
                    >
                        <View className="absolute right-[-20] top-[-20] opacity-10">
                            <BrainCircuit size={140} color="#ffffff" />
                        </View>
                        
                        <View className="w-14 h-14 bg-white/20 rounded-[18px] items-center justify-center mr-4 border border-white/20 backdrop-blur-sm">
                            <BrainCircuit size={28} color="#ffffff" />
                        </View>
                        <View className="flex-1">
                            <Text className="text-white text-[15px] font-bold mb-1">Anlamadığın soru mu var?</Text>
                            <Text className="text-indigo-100/80 text-[12px] font-normal leading-4">Yapay zeka asistanınla hemen çalış.</Text>
                        </View>
                        <View className="w-8 h-8 bg-white/10 rounded-full items-center justify-center border border-white/20">
                            <ChevronRight size={16} color="#ffffff" />
                        </View>
                    </TouchableOpacity>
                </View>

                {/* 4. KONU BAZLI TESTLER */}
                <View className="px-6">
                    <View className="flex-row items-center justify-between mb-4">
                        <Text className="text-[17px] font-bold text-slate-800 dark:text-white">Kategoriler</Text>
                    </View>
                    <View className="flex-row flex-wrap justify-between gap-y-4">
                        {categories.map((cat) => (
                            <TouchableOpacity
                                key={cat.id}
                                activeOpacity={0.6}
                                className="w-[48%] bg-white dark:bg-slate-900 p-4 rounded-[24px] border border-slate-100 dark:border-slate-800 shadow-sm shadow-slate-200/30 dark:shadow-none flex-col"
                                onPress={() => router.push(`/quiz/${cat.id}` as any)}
                            >
                                <View className="flex-row justify-between items-start mb-5">
                                    <View className={`w-11 h-11 rounded-2xl ${cat.bg} dark:bg-opacity-10 items-center justify-center`}>
                                        <cat.icon size={22} color={cat.color} />
                                    </View>
                                    <View className="w-6 h-6 bg-slate-50 dark:bg-slate-800 rounded-full items-center justify-center mt-1">
                                        <ChevronRight size={12} color={isDarkMode ? "#64748b" : "#94a3b8"} />
                                    </View>
                                </View>
                                <Text className="font-semibold text-slate-800 dark:text-slate-100 text-[13.5px] leading-5">{cat.name}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>
                <View className="h-6" />
            </ScrollView>

            {/* --- BİLDİRİM MERKEZİ MODALI --- */}
            <Modal visible={showNotifications} animationType="fade" transparent>
                <View className="flex-1 justify-end bg-black/60">
                    <View className="bg-background-light dark:bg-background-dark rounded-t-[32px] h-[85%] shadow-2xl overflow-hidden">

                        {/* Modal Header */}
                        <View className="px-6 py-5 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 flex-row justify-between items-center">
                            <View>
                                <Text className="text-lg font-bold text-slate-800 dark:text-slate-100">Bildirimler</Text>
                                {unreadCount > 0 && (
                                    <Text className="text-blue-600 dark:text-blue-400 text-xs font-bold mt-0.5">{unreadCount} okuma bekleyen</Text>
                                )}
                            </View>
                            <View className="flex-row gap-3">
                                {unreadCount > 0 && (
                                    <TouchableOpacity
                                        onPress={() => markAllAsRead(user?.id)}
                                        className="bg-slate-50 dark:bg-slate-800 px-3 py-2 rounded-xl border border-slate-100 dark:border-slate-700 items-center justify-center flex-row"
                                    >
                                        <CheckCircle2 size={16} color={isDarkMode ? "#94a3b8" : "#64748b"} className="mr-1" />
                                        <Text className="text-slate-500 dark:text-slate-400 text-xs font-bold">Tümünü Oku</Text>
                                    </TouchableOpacity>
                                )}
                                <TouchableOpacity
                                    onPress={() => setShowNotifications(false)}
                                    className="w-10 h-10 bg-slate-100 dark:bg-slate-800 rounded-full items-center justify-center"
                                >
                                    <X size={20} color={isDarkMode ? "#94a3b8" : "#64748b"} />
                                </TouchableOpacity>
                            </View>
                        </View>

                        {/* Bildirim Listesi */}
                        <ScrollView
                            className="flex-1 px-6 pt-4"
                            showsVerticalScrollIndicator={false}
                            contentContainerStyle={{ paddingBottom: 40 }}
                            refreshControl={
                                user?.id ? (
                                    <RefreshControl
                                        refreshing={isSyncingNotifications}
                                        onRefresh={() => syncFromServer(user.id)}
                                    />
                                ) : undefined
                            }
                        >
                            {notifications.length === 0 ? (
                                <View className="items-center justify-center mt-20">
                                    <Bell size={48} color={isDarkMode ? "#1e293b" : "#cbd5e1"} />
                                    <Text className="text-slate-400 dark:text-slate-600 mt-4 font-medium">Henüz hiç bildiriminiz yok.</Text>
                                </View>
                            ) : (
                                notifications.map((notif, i) => {
                                    const ui = getNotificationUI(notif.type);
                                    const IconComponent = ui.icon;
                                    const targetRoute = typeof notif.data?.route === 'string' && notif.data.route.startsWith('/')
                                        ? notif.data.route
                                        : null;

                                    return (
                                        <TouchableOpacity
                                            key={`${notif.id}-${i}`}
                                            activeOpacity={0.7}
                                            onPress={() => {
                                                markAsRead(notif.id);
                                                if (targetRoute) {
                                                    setShowNotifications(false);
                                                    router.push(targetRoute as any);
                                                }
                                            }}
                                            className={`mb-3 p-4 rounded-[24px] border flex-row items-start ${notif.isRead
                                                ? 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800 opacity-75'
                                                : 'bg-blue-50/50 dark:bg-blue-900/20 border-blue-100 dark:border-blue-900/30'}`}
                                        >
                                            <View className={`w-12 h-12 rounded-2xl items-center justify-center mr-4 ${ui.bg} dark:bg-opacity-10`}>
                                                <IconComponent size={20} color={ui.color} />
                                            </View>
                                            <View className="flex-1">
                                                <View className="flex-row justify-between items-start mb-1">
                                                    <Text className={`font-bold text-[15px] flex-1 mr-2 ${notif.isRead
                                                        ? 'text-slate-700 dark:text-slate-300'
                                                        : 'text-slate-900 dark:text-slate-100'}`}>
                                                        {notif.title}
                                                    </Text>
                                                    {!notif.isRead && <View className="w-2 h-2 bg-blue-600 rounded-full mt-1.5" />}
                                                </View>
                                                <Text className="text-slate-500 dark:text-slate-400 text-[13px] leading-5 mb-2">{notif.message}</Text>
                                                <View className="flex-row justify-between items-center">
                                                    <View className="flex-row items-center gap-2">
                                                        <Text className="text-slate-400 dark:text-slate-500 text-[10px] font-bold uppercase tracking-widest">
                                                            {formatNotificationTime(notif.createdAt, notif.time)}
                                                        </Text>
                                                        {notif.source === 'server' && (
                                                            <View className="bg-violet-100 dark:bg-violet-900/30 px-2 py-0.5 rounded-full">
                                                                <Text className="text-violet-600 dark:text-violet-300 text-[9px] font-bold uppercase">Duyuru</Text>
                                                            </View>
                                                        )}
                                                    </View>
                                                    {targetRoute && (
                                                        <View className="flex-row items-center">
                                                            <Text className="text-blue-600 dark:text-blue-400 text-[11px] font-bold mr-0.5">İncele</Text>
                                                            <ChevronRight size={13} color={isDarkMode ? "#60a5fa" : "#2563eb"} />
                                                        </View>
                                                    )}
                                                </View>
                                            </View>
                                        </TouchableOpacity>
                                    );
                                })
                            )}
                        </ScrollView>
                    </View>
                </View>
            </Modal>

            <Modal
                visible={showNamePrompt}
                transparent
                animationType="fade"
                statusBarTranslucent
                onRequestClose={() => {}} // Engellemek için boş bırakıldı
            >
                <View className="flex-1 bg-black/60 items-center justify-center px-6">
                    <View className="w-full bg-white dark:bg-slate-900 rounded-[32px] p-6 shadow-2xl border border-slate-100 dark:border-slate-800">
                        <View className="items-center mb-6">
                            <View className="w-16 h-16 rounded-full bg-blue-100 dark:bg-blue-500/20 items-center justify-center mb-4">
                                <Sparkles size={32} color="#2563eb" />
                            </View>
                            <Text className="text-lg font-bold text-slate-800 dark:text-white text-center mb-2">
                                Sana Nasıl Hitap Edelim?
                            </Text>
                            <Text className="text-[14px] text-slate-500 dark:text-slate-400 text-center leading-5">
                                Uygulama deneyimini kişiselleştirmek ve sana özel sertifikalar hazırlayabilmek için ismini bizimle paylaşır mısın?
                            </Text>
                        </View>

                        <View className="bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 px-4 h-14 justify-center mb-6">
                            <TextInput
                                placeholder="Adın ve Soyadın"
                                placeholderTextColor={isDarkMode ? "#64748b" : "#94a3b8"}
                                value={newName}
                                onChangeText={setNewName}
                                className="text-base text-slate-900 dark:text-white font-medium"
                                autoFocus
                            />
                        </View>

                        <TouchableOpacity
                            onPress={handleSaveName}
                            disabled={isSavingName}
                            className={`w-full h-14 rounded-2xl items-center justify-center flex-row ${isSavingName ? 'bg-blue-400' : 'bg-blue-600'}`}
                        >
                            <Text className="text-white font-bold text-lg mr-2">
                                {isSavingName ? 'Kaydediliyor...' : 'Kaydet ve Devam Et'}
                            </Text>
                            {!isSavingName && <CheckCircle2 size={20} color="white" />}
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
}

const HomeSkeleton = () => {
    const { isDarkMode, colorScheme } = useThemeMode();

    return (
        <SafeAreaView className="flex-1 bg-base" edges={['top']}>
            <View className="px-6 pt-2 pb-6">
                <View className="flex-row justify-between items-center mb-6">
                    <View>
                        <View className="h-3 w-20 bg-slate-200 dark:bg-slate-800 rounded mb-2 animate-pulse" />
                        <View className="h-8 w-40 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
                    </View>
                    <View className="w-11 h-11 bg-slate-200 dark:bg-slate-800 rounded-full animate-pulse" />
                </View>

                {/* Wallet Skeleton */}
                <View className="h-20 w-full bg-slate-200 dark:bg-slate-800 rounded-[24px] mb-5 animate-pulse" />

                {/* Hero Skeleton */}
                <View className="h-32 w-full bg-slate-200 dark:bg-slate-800 rounded-[28px] mb-4 animate-pulse" />

                
                {/* Secondary Skeleton */}
                <View className="h-24 w-full bg-slate-200 dark:bg-slate-800 rounded-[24px] mb-6 animate-pulse" />
                
                {/* Shortcuts Skeleton */}
                <View className="flex-row justify-between mb-8">
                    <View className="h-24 flex-1 bg-slate-200 dark:bg-slate-800 rounded-[20px] mr-2 animate-pulse" />
                    <View className="h-24 flex-1 bg-slate-200 dark:bg-slate-800 rounded-[20px] mr-2 animate-pulse" />
                    <View className="h-24 flex-1 bg-slate-200 dark:bg-slate-800 rounded-[20px] mr-2 animate-pulse" />
                    <View className="h-24 flex-1 bg-slate-200 dark:bg-slate-800 rounded-[20px] animate-pulse" />
                </View>

                {/* AI Tutor Skeleton */}
                <View className="h-24 w-full bg-slate-200 dark:bg-slate-800 rounded-[24px] mb-8 animate-pulse" />

                {/* Grid Skeleton */}
                <View className="flex-row gap-4 mb-4">
                    <View className="h-20 flex-1 bg-slate-200 dark:bg-slate-800 rounded-[24px] animate-pulse" />
                    <View className="h-20 flex-1 bg-slate-200 dark:bg-slate-800 rounded-[24px] animate-pulse" />
                </View>
                <View className="flex-row gap-4 mb-8">
                    <View className="h-20 flex-1 bg-slate-200 dark:bg-slate-800 rounded-[24px] animate-pulse" />
                    <View className="h-20 flex-1 bg-slate-200 dark:bg-slate-800 rounded-[24px] animate-pulse" />
                </View>
            </View>
        </SafeAreaView>
    );
};
