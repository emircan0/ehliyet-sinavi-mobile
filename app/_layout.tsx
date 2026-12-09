import { useEffect } from "react";
import { Stack, router, usePathname, useSegments } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import AsyncStorage from '@react-native-async-storage/async-storage';
import Toast from 'react-native-toast-message';
import Constants from 'expo-constants';
import type { Notification, NotificationResponse } from 'expo-notifications';
// import * as Notifications from 'expo-notifications'; // Expo Go'da çökmeyi önlemek için kaldırıldı
import { useNetworkStatus } from "../src/hooks/useNetworkStatus";
import { useNotificationStore } from "../src/store/useNotificationStore";
import * as Linking from 'expo-linking';
import "../global.css";

import { useThemeMode } from "../src/hooks/useThemeMode";
import { useSettingsStore } from "../src/store/useSettingsStore";
import { useSubscriptionStore } from "../src/store/useSubscriptionStore";
import { useAuth } from "../src/hooks/useAuth";
import { useAuthStore } from "../src/store/useAuthStore";
import { cancelAllReminders, registerForPushNotificationsAsync, scheduleDailyReminder } from "../src/api/notifications";
import mobileAds from 'react-native-google-mobile-ads';
import { adService } from '../src/services/adService';
import { purchaseService } from '../src/services/purchaseService';
import { supabase } from '../src/api/supabase';

import { AppState, AppStateStatus } from "react-native";
import GlobalErrorBoundary from "../src/components/GlobalErrorBoundary";
import { analytics } from "../src/services/analytics";
import { activityTracker } from "../src/services/activity-tracker";
export default function RootLayout() {
    // 1. Global Hooks & Store Access
    const addNotification = useNotificationStore(state => state.addNotification);
    const syncNotificationsFromServer = useNotificationStore(state => state.syncFromServer);
    const upsertServerNotification = useNotificationStore(state => state.upsertServerNotification);
    const markCampaignAsRead = useNotificationStore(state => state.markCampaignAsRead);
    const { isDarkMode, setColorScheme } = useThemeMode();
    const theme = useSettingsStore(state => state.theme);
    const hasSettingsHydrated = useSettingsStore(state => state.hasHydrated);
    const notificationsEnabled = useSettingsStore(state => state.notificationsEnabled);
    const isReminderEnabled = useSettingsStore(state => state.isReminderEnabled);
    const reminderTime = useSettingsStore(state => state.reminderTime);
    const { user, isGuest, loading: authLoading } = useAuth();
    const pathname = usePathname();
    const segments = useSegments();

    // Network status listener
    useNetworkStatus();

    // Analytics: Track App State (Opened/Backgrounded)
    useEffect(() => {
        analytics.trackAppOpen();
        const subscription = AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
            if (nextAppState === 'background') {
                analytics.trackAppBackgrounded();
            } else if (nextAppState === 'active') {
                analytics.trackAppOpen();
            }
        });
        return () => {
            subscription.remove();
        };
    }, []);

    // Analytics: Track Screen Views
    useEffect(() => {
        if (pathname) {
            analytics.trackScreenView(pathname);
        }
    }, [pathname]);

    // Initialize Auth Store
    const initializeAuth = useAuthStore(state => state.initializeAuth);
    useEffect(() => {
        initializeAuth();
    }, []);

    // Purchase and Ads initialization
    const initializePurchases = useSubscriptionStore(state => state.initializePurchases);
    const checkSubscriptionStatus = useSubscriptionStore(state => state.checkSubscriptionStatus);
    const resetSubscription = useSubscriptionStore(state => state.resetSubscription);

    useEffect(() => {
        initializePurchases();

        // Initialize Mobile Ads
        mobileAds()
            .initialize()
            .then(adapterStatuses => {
                console.log('Mobile Ads initialized');
            });
    }, []);

    // Use subscribe to avoid re-rendering RootLayout when isPremium changes
    useEffect(() => {
        let loadTimer: ReturnType<typeof setTimeout> | null = null;

        const checkAds = (premiumStatus: boolean) => {
            if (loadTimer) {
                clearTimeout(loadTimer);
                loadTimer = null;
            }

            if (!premiumStatus) {
                // Stagger ad preloading slightly after mount to protect match rate & reduce startup contention
                loadTimer = setTimeout(() => {
                    adService.loadRewardedInterstitial();
                    adService.loadRewarded();
                }, 3500);
            }
        };

        // Initial check
        checkAds(useSubscriptionStore.getState().isPremium);

        // Subscribe to changes
        const unsubscribe = useSubscriptionStore.subscribe((state, prevState) => {
            if (state.isPremium !== prevState.isPremium) {
                checkAds(state.isPremium);
            }
        });

        return () => {
            if (loadTimer) clearTimeout(loadTimer);
            unsubscribe();
        };
    }, []);

    // 2. Push Notification Registration
    useEffect(() => {
        if (hasSettingsHydrated && notificationsEnabled && user?.id) {
            registerForPushNotificationsAsync(user.id);
        }
    }, [hasSettingsHydrated, notificationsEnabled, user?.id]);

    // 2. RevenueCat User Sync
    useEffect(() => {
        if (authLoading) return;

        let isMounted = true;

        const syncRevenueCatUser = async () => {
            if (user?.id) {
                const fullName = user.user_metadata?.full_name || '';
                const email = user.email || '';
                await purchaseService.logIn(user.id, fullName, email);
                if (isMounted) {
                    await checkSubscriptionStatus();
                }
            } else {
                await purchaseService.logOut();
                if (isMounted) {
                    resetSubscription();
                }
            }
        };

        syncRevenueCatUser();

        return () => {
            isMounted = false;
        };
    }, [authLoading, user?.id]);

    // 2. Auto-refresh the 14-day dynamic notification schedule
    useEffect(() => {
        if (!hasSettingsHydrated) return;

        if (notificationsEnabled && isReminderEnabled) {
            scheduleDailyReminder(reminderTime.hour, reminderTime.minute);
        } else {
            cancelAllReminders();
        }
    }, [
        hasSettingsHydrated,
        notificationsEnabled,
        isReminderEnabled,
        reminderTime.hour,
        reminderTime.minute
    ]);

    // Telemetri: Son görülme ve Tema bilgisini güncelle (5 dakika throttle)
    useEffect(() => {
        // Telemetri: Son görülme ve Tema bilgisini güncelle
        const updateTelemetry = async () => {
            await activityTracker.updateLastActive(isDarkMode);
        };
        updateTelemetry();
    }, [isDarkMode]);

    // 2. Theme Management logic
    useEffect(() => {
        setColorScheme(isDarkMode ? 'dark' : 'light');
    }, [isDarkMode, setColorScheme]);

    // 2.5 SIGNED_OUT Navigation — Reactive approach:
    // Sadece oturumu olmayan VE misafir girişi yapmamış kullanıcıları login'e yönlendiriyoruz.
    // Auth akışı veya onboarding sırasında yönlendirmeyi engelleyerek döngüleri önlüyoruz.
    useEffect(() => {
        if (authLoading) return; // Auth henüz hazır değil, bekliyoruz
        
        const firstSegment = segments[0];
        const isAuthOrOnboardingRoute = firstSegment === 'auth' || firstSegment === 'onboarding';

        if (!user && !isGuest && !isAuthOrOnboardingRoute) {
            // Reset navigation and go to login
            if (router.canDismiss()) {
                router.dismissAll();
            }
            router.replace('/auth/login');
        }
    }, [authLoading, user, isGuest, segments]);

    // 2.6 Server In-App Notifications Sync & Realtime Listener
    useEffect(() => {
        if (!user?.id) return;

        syncNotificationsFromServer(user.id);

        const appStateSub = AppState.addEventListener('change', (nextState: AppStateStatus) => {
            if (nextState === 'active') {
                syncNotificationsFromServer(user.id);
            }
        });

        const channel = supabase
            .channel(`user-notifications-${user.id}`)
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'user_notifications',
                    filter: `user_id=eq.${user.id}`,
                },
                (payload) => {
                    if (payload.new && typeof payload.new === 'object') {
                        upsertServerNotification(payload.new as any);
                    }
                }
            )
            .subscribe();

        return () => {
            appStateSub.remove();
            supabase.removeChannel(channel);
        };
    }, [user?.id, syncNotificationsFromServer, upsertServerNotification]);

    // 3. Notification Listeners 
    useEffect(() => {
        let isMounted = true;
        let Notifications: typeof import('expo-notifications') | null = null;
        try {
            Notifications = require('expo-notifications');
        } catch (e) {
            // Notifications module not available
        }

        if (!Notifications) return;

        // Ekrana veya arka plana düşen gelen bildirimi içi listeye kaydet
        const receivedSubscription = Notifications.addNotificationReceivedListener((notification: Notification) => {
            if (isMounted) {
                const content = notification.request.content;
                const campaignId = typeof content.data?.campaign_id === 'string' ? content.data.campaign_id : undefined;
                addNotification({
                    title: content.title || 'Yeni Bildirim',
                    message: content.body || '',
                    type: (content.data?.type as any) || 'info',
                    campaignId,
                    source: campaignId ? 'server' : 'local',
                    data: content.data,
                });
            }
        });

        // Bildirime tıklandığında hem içi listeye kaydet, okundu işaretle hem de sayfaya yönlendir
        const responseSubscription = Notifications.addNotificationResponseReceivedListener((response: NotificationResponse) => {
            const content = response.notification.request.content;
            const data = content.data;
            const campaignId = typeof data?.campaign_id === 'string' ? data.campaign_id : undefined;
            const activeUserId = useAuthStore.getState().user?.id;

            if (isMounted) {
                addNotification({
                    title: content.title || 'Yeni Bildirim',
                    message: content.body || '',
                    type: (data?.type as any) || 'info',
                    campaignId,
                    source: campaignId ? 'server' : 'local',
                    isRead: true,
                    data,
                });
                if (campaignId && activeUserId) {
                    markCampaignAsRead(activeUserId, campaignId);
                }
            }

            const targetPath =
                typeof data?.route === 'string'
                    ? data.route
                    : typeof data?.url === 'string'
                        ? data.url
                        : null;

            if (targetPath && targetPath.startsWith('/')) {
                setTimeout(() => {
                    router.push(targetPath as any);
                }, 150);
            }
        });

        // Ekrana düşmüş olan mevcut bildirimleri de senkronize et
        Notifications.getPresentedNotificationsAsync().then((presented) => {
            if (!isMounted || !Array.isArray(presented)) return;
            presented.forEach((notif) => {
                const content = notif.request.content;
                const campaignId = typeof content.data?.campaign_id === 'string' ? content.data.campaign_id : undefined;
                addNotification({
                    title: content.title || 'Yeni Bildirim',
                    message: content.body || '',
                    type: (content.data?.type as any) || 'info',
                    campaignId,
                    source: campaignId ? 'server' : 'local',
                    data: content.data,
                });
            });
        }).catch(() => {});

        return () => {
            isMounted = false;
            receivedSubscription?.remove();
            responseSubscription?.remove();
        };
    }, []);

    // 4. Deep Link Handling for Auth (Password Reset & Confirmation)
    useEffect(() => {
        const handleDeepLink = async (url: string) => {
            const { path, queryParams } = Linking.parse(url);
            const normalizedPath = path || '';

            const getQueryParam = (key: string) => {
                const value = queryParams?.[key];
                return Array.isArray(value) ? value[0] : value;
            };

            const navigateAfterAuthLink = () => {
                setTimeout(() => {
                    try {
                        if (normalizedPath.includes('reset-password')) {
                            router.replace('/auth/reset-password');
                        } else if (normalizedPath.includes('confirmation')) {
                            router.replace('/confirmation');
                            Toast.show({
                                type: 'success',
                                text1: 'E-posta Onaylandı',
                                text2: 'Uygulamaya hoş geldiniz!'
                            });
                        }
                    } catch (navError) {
                        console.error('Navigation error during deep link:', navError);
                    }
                }, 1000);
            };

            const code = getQueryParam('code');
            if (typeof code === 'string' && code.length > 0) {
                const { error } = await supabase.auth.exchangeCodeForSession(code);
                if (error) {
                    console.error('Supabase exchangeCodeForSession error:', error.message);
                } else {
                    navigateAfterAuthLink();
                }
                return;
            }
            
            // Supabase auth links usually come in the hash (#) part of the URL
            // Expo Linking.parse handles basic extraction
            const fragment = url.split('#')[1];
            if (fragment) {
                // Parse fragment manually to avoid URLSearchParams issues in some environments
                const params: Record<string, string> = {};
                fragment.split('&').forEach(part => {
                    const [key, value] = part.split('=');
                    if (key && value) params[key] = decodeURIComponent(value);
                });

                const accessToken = params['access_token'];
                const refreshToken = params['refresh_token'];
                const type = params['type'];

                if (accessToken && refreshToken) {
                    const { error } = await supabase.auth.setSession({
                        access_token: accessToken,
                        refresh_token: refreshToken,
                    });

                    if (error) {
                        console.error('Supabase setSession error:', error.message);
                    } else {
                        if (type === 'recovery') {
                            router.replace('/auth/reset-password');
                        } else if (type === 'signup') {
                            router.replace('/confirmation');
                            Toast.show({
                                type: 'success',
                                text1: 'E-posta Onaylandı',
                                text2: 'Uygulamaya hoş geldiniz!'
                            });
                        } else {
                            navigateAfterAuthLink();
                        }
                    }
                }
            }
        };

        const subscription = Linking.addEventListener('url', ({ url }) => {
            handleDeepLink(url);
        });

        // Check for initial URL (if app was closed)
        Linking.getInitialURL().then((url) => {
            if (url) handleDeepLink(url);
        });

        return () => subscription.remove();
    }, []);

    return (
        <GlobalErrorBoundary>
            <SafeAreaProvider>
                <GestureHandlerRootView style={{ flex: 1 }}>
                    <Stack
                        screenOptions={{
                            headerShown: false,
                            animation: "fade_from_bottom",
                            contentStyle: {
                                backgroundColor: isDarkMode ? "#020617" : "#f8fafc"
                            }
                        }}
                    >
                        <Stack.Screen name="index" />
                        <Stack.Screen name="onboarding" />
                        <Stack.Screen name="(tabs)" />
                        <Stack.Screen name="quiz/[id]" options={{ gestureEnabled: false }} />
                        <Stack.Screen name="terms" options={{ presentation: 'modal', title: 'Koşullar' }} />
                        <Stack.Screen name="privacy" options={{ presentation: 'modal', title: 'Gizlilik' }} />
                        <Stack.Screen name="support" options={{ presentation: 'modal', title: 'Yardım' }} />
                        <Stack.Screen name="contact" options={{ presentation: 'modal', title: 'İletişim' }} />
                        <Stack.Screen name="auth/login" />
                        <Stack.Screen name="auth/register" />
                    </Stack>
                    <Toast />
                </GestureHandlerRootView>
            </SafeAreaProvider>
        </GlobalErrorBoundary>
    );
}
