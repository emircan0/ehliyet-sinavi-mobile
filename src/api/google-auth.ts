import Constants from 'expo-constants';

const isExpoGo = Constants.appOwnership === 'expo';

// Web Client ID used as the audience in Supabase Auth
export const DEFAULT_GOOGLE_WEB_CLIENT_ID =
    process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ||
    '794060862499-aqilo4ogeu3550u9mrkbqbinj55hqtcl.apps.googleusercontent.com';

// iOS Client ID
export const DEFAULT_GOOGLE_IOS_CLIENT_ID =
    process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ||
    '794060862499-1fkn7b6p8a1ti23dom3o882rriuifce4.apps.googleusercontent.com';

let isConfigured = false;

/**
 * Robust Google Sign-In wrapper that safely handles Android & iOS
 * and prevents Expo Go crashes.
 */
export const GoogleAuth = {
    configure: (webClientId?: string, iosClientId?: string) => {
        if (!isExpoGo) {
            try {
                const normalizedWebClientId = (webClientId || DEFAULT_GOOGLE_WEB_CLIENT_ID).trim();
                const normalizedIosClientId = (iosClientId || DEFAULT_GOOGLE_IOS_CLIENT_ID).trim();

                if (!normalizedWebClientId) {
                    console.warn('Google Sign-In configuration skipped: Web client ID is missing.');
                    return;
                }

                const { GoogleSignin } = require('@react-native-google-signin/google-signin');
                GoogleSignin.configure({
                    scopes: ['email', 'profile'],
                    webClientId: normalizedWebClientId,
                    ...(normalizedIosClientId ? { iosClientId: normalizedIosClientId } : {}),
                    // CRITICAL FOR ANDROID:
                    // offlineAccess MUST be false for Supabase signInWithIdToken.
                    // Setting offlineAccess: true forces server-auth-code exchange which triggers
                    // DEVELOPER_ERROR (Code 10) on Android unless an auth code backend is configured.
                    offlineAccess: false,
                });
                isConfigured = true;
            } catch (error) {
                console.warn('Google Sign-In configuration failed:', error);
            }
        }
    },

    ensureConfigured: () => {
        if (!isConfigured) {
            GoogleAuth.configure();
        }
    },

    signIn: async () => {
        if (isExpoGo) {
            throw new Error('Google Sign In is not supported in Expo Go.');
        }
        GoogleAuth.ensureConfigured();

        const { GoogleSignin } = require('@react-native-google-signin/google-signin');
        const response = await GoogleSignin.signIn();

        // If user cancelled, return cancelled response immediately
        if (response.type === 'cancelled') {
            return response;
        }

        // Android fallback: In some versions/devices, response.data.idToken might be null on initial return.
        // GoogleSignin.getTokens() retrieves the freshest tokens from the device cache.
        if (response.type === 'success') {
            let idToken = response.data?.idToken;
            if (!idToken) {
                try {
                    const tokens = await GoogleSignin.getTokens();
                    idToken = tokens.idToken;
                    if (idToken && response.data) {
                        response.data.idToken = idToken;
                    }
                } catch (tokenErr) {
                    console.warn('GoogleSignin.getTokens fallback failed:', tokenErr);
                }
            }
        }

        return response;
    },

    hasPlayServices: async () => {
        if (isExpoGo) return false;
        GoogleAuth.ensureConfigured();
        const { GoogleSignin } = require('@react-native-google-signin/google-signin');
        return await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    },

    getTokens: async () => {
        if (isExpoGo) return { idToken: null, accessToken: null };
        const { GoogleSignin } = require('@react-native-google-signin/google-signin');
        return await GoogleSignin.getTokens();
    },

    signOut: async () => {
        if (isExpoGo) return;
        try {
            const { GoogleSignin } = require('@react-native-google-signin/google-signin');
            await GoogleSignin.signOut();
        } catch {
            // Ignore sign-out error
        }
    },

    getStatusCodes: () => {
        if (isExpoGo) return {};
        const { statusCodes } = require('@react-native-google-signin/google-signin');
        return statusCodes;
    },

    getHumanReadableError: (error: any): string => {
        const code = error?.code;
        const msg = String(error?.message || '');

        // Code 10: DEVELOPER_ERROR (Most common on Android)
        if (code === '10' || code === 10 || msg.includes('10') || msg.includes('DEVELOPER_ERROR')) {
            return 'Google Girişi Yapılandırma Hatası (Kod 10 - DEVELOPER_ERROR):\n\nBu hata Android imza anahtarının (SHA-1 parmak izi) Google Cloud Console ile eşleşmemesinden kaynaklanır.\n\nEğer Play Store sürümü ise Google Play Console > Uygulama İmzalama (App Signing) SHA-1 parmak izi Google Cloud OAuth istemcisine eklenmelidir.';
        }

        // Code 12500: SIGN_IN_FAILED
        if (code === '12500' || code === 12500 || msg.includes('12500')) {
            return 'Google Girişi Başarısız (Kod 12500):\nGoogle Cloud OAuth izin ekranı (Consent Screen) yayınlanmamış veya destek e-postası eksik olabilir.';
        }

        // Code 7: NETWORK_ERROR
        if (code === '7' || code === 7 || msg.includes('NETWORK_ERROR')) {
            return 'İnternet bağlantısı hatası. Lütfen ağ bağlantınızı kontrol edip tekrar deneyin.';
        }

        // Code 12502: SIGN_IN_CURRENTLY_IN_PROGRESS
        if (code === '12502' || code === 12502) {
            return 'Giriş işlemi zaten devam ediyor. Lütfen birkaç saniye bekleyin.';
        }

        return msg || 'Google ile giriş yapılırken bir sorun oluştu. Lütfen tekrar deneyin.';
    }
};
