import React, { useState, useEffect, useRef } from 'react';
import {
    View, Text, TouchableOpacity, ActivityIndicator, ScrollView,
    Alert, StatusBar, Modal, TextInput, KeyboardAvoidingView, Platform
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { X, Flag, ChevronRight, CheckCircle2, Sparkles, Save, Star } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Toast from 'react-native-toast-message';
import * as Haptics from 'expo-haptics';
import { supabase } from '../../src/api/supabase';
import { 
    fetchQuestionsByCategory, 
    fetchQuickPracticeQuestions, 
    saveQuizResults,
    savePartialAnswers, 
    reportQuestion, 
    fetchQuestionsByExamId, 
    fetchMistakeQuestions, 
    fetchFavoriteQuestions,
    toggleFavorite,
    fetchFavoriteIds,
    fetchDailyChallengeQuestions
} from '../../src/api/queries';
import { useQuizStore } from '../../src/store/useQuizStore';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { QuestionImage } from '../../src/components/quiz/QuestionImage';
import { useSubscriptionStore } from '../../src/store/useSubscriptionStore';
import { useStreakStore } from '../../src/store/useStreakStore';
import { purchaseService } from '../../src/services/purchaseService';
import { adService } from '../../src/services/adService';
import { analytics } from '../../src/services/analytics';

const EXTRA_GENERAL_EXAM_CREDIT_COST = 3;

export default function QuizScreen() {
    const { id, fromResult, accessGranted } = useLocalSearchParams();
    const router = useRouter();
    const isPremium = useSubscriptionStore(state => state.isPremium);
    const spendCredits = useSubscriptionStore(state => state.spendCredits);
    const checkSubscriptionStatus = useSubscriptionStore(state => state.checkSubscriptionStatus);
    const generalExtraAccessRef = useRef(false);

    const {
        questions, setQuestions,
        currentIndex, nextQuestion, prevQuestion,
        selectedAnswers, setAnswer,
        restoreQuizState, resetQuiz, calculateScore
    } = useQuizStore();

    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [reportModalVisible, setReportModalVisible] = useState(false);
    const [reportReason, setReportReason] = useState('');
    const [isSubmittingReport, setIsSubmittingReport] = useState(false);
    const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
    const [unlockedExplanationIds, setUnlockedExplanationIds] = useState<string[]>([]);

    const handleUnlockExplanation = () => {
        if (!currentQuestion) return;
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

        const adShown = adService.showRewarded(() => {
            setUnlockedExplanationIds(prev => [...prev, currentQuestion.id]);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            Toast.show({
                type: 'success',
                text1: 'AI Analizi Açıldı! 💡',
                text2: 'Sorunun detaylı çözümünü aşağıda görebilirsin.',
            });
        });

        if (!adShown) {
            Alert.alert("Bilgi", "Video reklam yükleniyor, lütfen birkaç saniye sonra tekrar deneyin.");
        }
    };

    const isTopicQuiz = ['trafik', 'motor', 'ilkyardim', 'adap'].includes(id as string);

    // Temizleme (Unmount)
    useEffect(() => {
        return () => resetQuiz();
    }, []);

    useEffect(() => {
        if (!id) return;

        const loadQuestions = async () => {
            setIsLoading(true);
            try {
                const { data: { user } } = await supabase.auth.getUser();

                let data = [];
                const idString = id as string;

                if (idString === 'general' && !isPremium && !generalExtraAccessRef.current && accessGranted !== 'true') {
                    let hasSavedGeneral = false;
                    try {
                        const savedStateStr = await AsyncStorage.getItem('@quiz_state_general');
                        if (savedStateStr) {
                            const parsed = JSON.parse(savedStateStr);
                            if (parsed?.questions && parsed.questions.length > 0) {
                                hasSavedGeneral = true;
                            }
                        }
                    } catch (e) {}

                    if (hasSavedGeneral) {
                        generalExtraAccessRef.current = true;
                    } else {
                        Alert.alert(
                            'Genel Deneme Kilitli',
                            `Genel denemeyi Premium ile sınırsız çözebilir veya ${EXTRA_GENERAL_EXAM_CREDIT_COST} krediyle tek seferlik açabilirsin.`,
                            [
                                {
                                    text: "Premium'a Geç",
                                    onPress: async () => {
                                        const success = await purchaseService.presentPaywall();
                                        if (success) {
                                            generalExtraAccessRef.current = true;
                                            await checkSubscriptionStatus();
                                            loadQuestions();
                                        } else {
                                            router.replace('/(tabs)/' as any);
                                        }
                                    }
                                },
                                {
                                    text: `${EXTRA_GENERAL_EXAM_CREDIT_COST} Kredi Kullan`,
                                    onPress: async () => {
                                        if (spendCredits(EXTRA_GENERAL_EXAM_CREDIT_COST)) {
                                            generalExtraAccessRef.current = true;
                                            loadQuestions();
                                        } else {
                                            Alert.alert('Kredi Yetersiz', 'Ana sayfadan reklam izleyerek kredi kazanabilirsin.');
                                            router.replace('/(tabs)/' as any);
                                        }
                                    }
                                },
                                {
                                    text: 'Vazgeç',
                                    style: 'cancel',
                                    onPress: () => router.replace('/(tabs)/' as any)
                                }
                            ]
                        );
                        setIsLoading(false);
                        return;
                    }
                }

                // --- YARIDA KALAN SINAVI KONTROL ET (ÖNCE SORULARI KURTAR) ---
                let savedQuizState: any = null;

                // Eğer Sonuç ekranından "Hataları Çöz" butonuyla geliyorsak, 
                // yarıda kalmış eski bir "mistakes" testini YÜKLEMEMELİYİZ. Yepyeni hataları yüklemeliyiz.
                const shouldIgnoreSavedState = idString === 'mistakes' && fromResult === 'true';

                if (!shouldIgnoreSavedState) {
                    try {
                        const savedStateStr = await AsyncStorage.getItem(`@quiz_state_${idString}`);
                        if (savedStateStr) {
                            savedQuizState = JSON.parse(savedStateStr);
                        }
                    } catch (e) {
                        console.error("Yarıda kalan sınav okunurken hata:", e);
                    }
                }

                if (savedQuizState?.questions && savedQuizState.questions.length > 0) {
                    data = savedQuizState.questions;
                    
                    // Kaldığı yeri ve cevapları store'a yükle
                    restoreQuizState(
                        savedQuizState.answers || [],
                        savedQuizState.index || 0,
                        savedQuizState.currentQuestionId
                    );
                } else {
                    const isNumeric = /^\d+$/.test(idString);
                    const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idString);

                    // --- ÖZEL MODLAR BURADA YAKALANIYOR ---
                    if (idString === 'daily') {
                        data = await fetchDailyChallengeQuestions(user?.id);
                        analytics.trackEvent({
                            eventName: 'daily_challenge_started',
                            metadata: { question_count: data?.length || 0 }
                        });
                    } else if (idString === 'quick') {
                        data = await fetchQuickPracticeQuestions(user?.id);
                    } else if (idString === 'mistakes') {
                        if (fromResult === 'true') {
                            try {
                                const stored = await AsyncStorage.getItem('@last_exam_mistakes');
                                if (stored) {
                                    const parsedIds = JSON.parse(stored);
                                    if (Array.isArray(parsedIds) && parsedIds.length > 0) {
                                        data = await fetchMistakeQuestions(user?.id, parsedIds);
                                    } else {
                                        data = await fetchMistakeQuestions(user?.id);
                                    }
                                } else {
                                    data = await fetchMistakeQuestions(user?.id);
                                }
                            } catch (e) {
                                data = await fetchMistakeQuestions(user?.id);
                            }
                        } else {
                            data = await fetchMistakeQuestions(user?.id);
                        }
                    } else if (idString === 'favorites' && user) {
                        data = await fetchFavoriteQuestions(user.id);
                    }
                    // --- NORMAL SINAV VE KATEGORİLER ---
                    else if (isNumeric || isUUID) {
                        data = await fetchQuestionsByExamId(idString);
                    } else {
                        data = await fetchQuestionsByCategory(idString, user?.id);
                    }
                }

                // Misafir kullanıcılar için test limitini 10 soruyla sınırla
                const guestFlag = await AsyncStorage.getItem('is_guest');
                if (guestFlag === 'true' && data && data.length > 10) {
                    data = data.slice(0, 10);
                }

                if (data && data.length > 0) {
                    setQuestions(data);
                    
                    // Favori durumlarını çek
                    if (user) {
                        const favs = await fetchFavoriteIds(user.id);
                        setFavoriteIds(favs);
                    }

                    // --- CEVAPLARI VE INDEXİ GERİ YÜKLE ---
                    if (savedQuizState) {
                        restoreQuizState(
                            savedQuizState.answers || [],
                            savedQuizState.index || 0,
                            savedQuizState.currentQuestionId
                        );
                    }

                    analytics.trackQuizStarted(idString, data.length);

                }
            } catch (error) {
                Alert.alert('Hata', 'Sorular yüklenirken bir sorun oluştu.');
            } finally {
                setIsLoading(false);
            }
        };

        loadQuestions();
    }, [id]);

    const currentQuestion = questions[currentIndex];

    const questionStartTime = useRef(Date.now()); // Soru bazlı süre ölçümü için

    const handleSelectOption = (optionIndex: number) => {
        if (!currentQuestion) return;
        const isCorrect = optionIndex === currentQuestion.correct_option;

        if (isCorrect) {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        } else {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        }

        const durationSeconds = Math.floor((Date.now() - questionStartTime.current) / 1000);
        const answer_changed = selectedAnswers[currentIndex] !== undefined && selectedAnswers[currentIndex] !== null;

        analytics.trackQuestionAnswered(
            typeof id === 'string' ? id : 'unknown',
            currentQuestion.id,
            currentQuestion.category,
            isCorrect,
            optionIndex,
            durationSeconds,
            answer_changed
        );

        setAnswer(currentIndex, optionIndex, isCorrect);
    };

    const handleNext = async () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

        if (currentIndex < questions.length - 1) {
            nextQuestion();
            questionStartTime.current = Date.now();
        } else {
            finishQuiz();
        }
    };

    const handlePrev = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        if (currentIndex > 0) {
            prevQuestion();
            questionStartTime.current = Date.now();
        }
    };

    const startTime = useRef(Date.now()); // Sınav başlangıç zamanı
    const sessionId = useRef(Math.random().toString(36).substring(2, 15) + Date.now().toString(36)); // Benzersiz session_id

    const finishQuiz = async () => {
        setIsSubmitting(true);
        try {
            const durationSeconds = Math.floor((Date.now() - startTime.current) / 1000);
            const startedAt = new Date(startTime.current).toISOString();
            const { data: { user } } = await supabase.auth.getUser();
            const { correctCount, wrongCount, emptyCount, score } = calculateScore();
            const validAnswers = selectedAnswers.filter(a => a != null);

            let quizType = 'practice';
            let resolvedCategory = id as string;
            if (id === 'daily') { quizType = 'daily'; resolvedCategory = 'general'; }
            else if (id === 'quick') { quizType = 'quick'; resolvedCategory = 'general'; }
            else if (id === 'mistakes') { quizType = 'mistakes'; resolvedCategory = 'general'; }
            else if (id === 'favorites') { quizType = 'favorites'; resolvedCategory = 'general'; }
            else if (typeof id === 'string' && (/^\d+$/.test(id) || /^[0-9a-f]{8}-/i.test(id))) quizType = 'exam';
            else quizType = 'category';
            
            if (user) {
                const wasSaved = await saveQuizResults(
                    user.id, 
                    resolvedCategory, 
                    score, 
                    correctCount, 
                    wrongCount, 
                    questions.length, 
                    validAnswers, 
                    durationSeconds, 
                    emptyCount, 
                    startedAt, 
                    quizType,
                    sessionId.current
                );

                if (!wasSaved) {
                    await AsyncStorage.setItem(`@quiz_state_${id}`, JSON.stringify({
                        answers: selectedAnswers,
                        index: currentIndex,
                        currentQuestionId: questions[currentIndex]?.id,
                        questions: questions
                    }));
                    throw new Error('Quiz result could not be saved');
                }

                await AsyncStorage.removeItem(`@quiz_state_${id}`);
            }

            // Hatalı soruları kaydet (Sonuç ekranındaki Hataları Çöz butonu için)
            const wrongQuestionIds = validAnswers.filter(a => a != null && !a.isCorrect).map(a => a.questionId);
            if (wrongQuestionIds.length > 0) {
                await AsyncStorage.setItem('@last_exam_mistakes', JSON.stringify(wrongQuestionIds));
            } else {
                await AsyncStorage.removeItem('@last_exam_mistakes');
            }

            analytics.trackQuizCompleted(
                typeof id === 'string' ? id : 'unknown',
                score,
                durationSeconds
            );

            // Günlük Meydan Okuma Tamamlama (İdempotent: Mükerrer ödül kesinlikle verilmez)
            let dailyAwarded = false;
            let currentStreak = 0;
            if (id === 'daily') {
                const streakResult = useStreakStore.getState().completeDailyChallenge();
                dailyAwarded = streakResult.awarded;
                currentStreak = streakResult.streakCount;
            }

            adService.showPostQuizAd(isPremium, quizType, () => {
                useQuizStore.getState().unlockMistakes();
            });
            router.replace({
                pathname: '/quiz/result',
                params: {
                    score: String(score),
                    correct: String(correctCount),
                    wrong: String(wrongCount),
                    empty: String(emptyCount),
                    total: String(questions.length),
                    isDaily: id === 'daily' ? 'true' : 'false',
                    streakCount: id === 'daily' ? String(currentStreak) : undefined,
                    dailyAwarded: dailyAwarded ? 'true' : 'false'
                }
            });
        } catch (error) {
            Alert.alert('Hata', 'Sonuçlar kaydedilemedi/işlenemedi.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const pauseQuiz = async () => {
        setIsSubmitting(true);
        let shouldExit = false;
        try {
            const durationSeconds = Math.floor((Date.now() - startTime.current) / 1000);
            const { data: { user } } = await supabase.auth.getUser();
            const validAnswers = selectedAnswers.filter(a => a != null);

            if (user) {
                await AsyncStorage.setItem(`@quiz_state_${id}`, JSON.stringify({
                    answers: selectedAnswers,
                    index: currentIndex,
                    currentQuestionId: questions[currentIndex]?.id,
                    questions: questions
                }));

                // Kullanıcının şu ana kadar çözdüğü soruları arka planda DB'ye kaydet ki
                // ana ekrana döndüğünde istatistikleri ve doğru/yanlış sayıları güncel görünsün.
                if (validAnswers.length > 0) {
                    await savePartialAnswers(user.id, validAnswers);
                }
            }

            analytics.trackQuizAbandoned(
                typeof id === 'string' ? id : 'unknown',
                durationSeconds,
                validAnswers.length
            );

            Toast.show({
                type: user ? 'success' : 'info',
                text1: user ? 'İlerleme Kaydedildi' : 'Sınav Duraklatıldı',
                text2: user ? 'Kaldığın yerden devam edebilirsin.' : 'Misafir kayıtlarında ilerleme kaydedilemez.',
            });
            shouldExit = true;
        } catch (error) {
            Alert.alert('Hata', 'Sınav durumu kaydedilemedi.');
        } finally {
            setIsSubmitting(false);
            if (shouldExit) {
                let quizType = 'practice';
                if (id === 'quick') quizType = 'quick';
                else if (id === 'mistakes') quizType = 'mistakes';
                else if (id === 'favorites') quizType = 'favorites';
                else if (typeof id === 'string' && (/^\d+$/.test(id) || /^[0-9a-f]{8}-/i.test(id))) quizType = 'exam';
                else quizType = 'category';

                adService.showAdOnQuizExit(isPremium, quizType, () => {
                    router.back();
                });
            }
        }
    };

    const handleQuit = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        Alert.alert(
            'Sınavı Duraklat',
            'Şu ana kadar çözdüğün sorular kaydedilecek. Daha sonra kaldığın yerden devam edebilirsin.',
            [
                { text: 'Vazgeç', style: 'cancel' },
                { text: 'Kaydet ve Çık', style: 'default', onPress: pauseQuiz }
            ]
        );
    };

    const handleReportSubmit = async () => {
        if (isSubmittingReport) return;
        if (!reportReason.trim()) {
            Alert.alert('Hata', 'Lütfen bir neden belirtin.');
            return;
        }

        setIsSubmittingReport(true);
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (user && currentQuestion) {
                const wasReported = await reportQuestion(user.id, currentQuestion.id, reportReason.trim());
                if (!wasReported) {
                    Alert.alert('Hata', 'Bildiriminiz gönderilemedi. Lütfen tekrar deneyin.');
                    return;
                }

                setReportModalVisible(false);
                setReportReason('');
                Toast.show({
                    type: 'success',
                    text1: 'Teşekkürler! 🛡️',
                    text2: 'Bildiriminiz incelenmek üzere bize ulaştı.',
                });
            } else {
                Alert.alert('Giriş Gerekli', 'Soru bildirmek için hesabınıza giriş yapmalısınız.');
            }
        } finally {
            setIsSubmittingReport(false);
        }
    };

    const handleToggleFavorite = async () => {
        if (!currentQuestion) return;
        
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        
        const result = await toggleFavorite(user.id, currentQuestion.id);
        if (result.success) {
            if (result.action === 'added') {
                setFavoriteIds(prev => [...prev, currentQuestion.id]);
                Toast.show({
                    type: 'success',
                    text1: 'Favorilere Eklendi ⭐',
                    text2: 'Bu soruyu istediğin zaman favorilerinden görebilirsin.',
                });
            } else {
                setFavoriteIds(prev => prev.filter(fid => fid !== currentQuestion.id));
                Toast.show({
                    type: 'info',
                    text1: 'Favorilerden Çıkarıldı',
                    text2: 'Soru favori listenden kaldırıldı.',
                });
            }
        }
    };

    const isFavorited = currentQuestion && favoriteIds.includes(currentQuestion.id);

    if (isLoading || isSubmitting) {
        return (
            <View className="flex-1 items-center justify-center bg-[#F2F2F7]">
                <ActivityIndicator size="large" color="#007AFF" />
                <Text className="mt-4 text-[#8E8E93] font-medium">
                    {isSubmitting ? 'İlerlemen kaydediliyor...' : 'Sorular hazırlanıyor...'}
                </Text>
            </View>
        );
    }

    if (!currentQuestion) {
        return (
            <View className="flex-1 items-center justify-center bg-base px-8">
                <View className="w-24 h-24 bg-white dark:bg-slate-900 rounded-full items-center justify-center mb-6 shadow-sm border border-slate-100 dark:border-slate-800">
                    <Sparkles size={40} color="#007AFF" />
                </View>
                <Text className="text-black dark:text-white text-[22px] font-bold text-center mb-3">
                    {isTopicQuiz ? 'Tebrikler! 🎉' : 'Soru Bulunamadı'}
                </Text>
                <Text className="text-slate-500 text-center mb-8">
                    {isTopicQuiz ? 'Bu kategorideki tüm soruları başarıyla tamamladınız.' : 'Sınav verileri yüklenirken bir sorun oluştu veya soru kalmadı.'}
                </Text>
                <TouchableOpacity onPress={() => router.back()} className="bg-[#007AFF] px-8 py-4 rounded-2xl w-full items-center justify-center">
                    <Text className="text-white font-bold">Geri Dön</Text>
                </TouchableOpacity>
            </View>
        );
    }

    const options = currentQuestion.options || [];
    const currentSelection = selectedAnswers[currentIndex]?.selectedOption;
    const hasAnswered = currentSelection !== undefined;

    return (
        <SafeAreaView className="flex-1 bg-base">
            <StatusBar barStyle="dark-content" />

            {/* Header */}
            <View className="flex-row items-center justify-between px-6 py-4 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800">
                <TouchableOpacity onPress={handleQuit} className="w-10 h-10 bg-slate-50 dark:bg-slate-800 rounded-full items-center justify-center border border-slate-100 dark:border-slate-800">
                    <X size={20} color="#64748b" />
                </TouchableOpacity>

                <View className="items-center flex-1 px-4">
                    <Text className="text-[12px] font-black text-slate-400 mb-1">
                        Soru {currentIndex + 1} {!isTopicQuiz ? `/ ${questions.length}` : ''}
                    </Text>
                    {!isTopicQuiz && (
                        <View className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <View className="h-full bg-blue-600" style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }} />
                        </View>
                    )}
                </View>

                <View className="flex-row items-center gap-x-2">
                    <TouchableOpacity 
                        onPress={handleToggleFavorite} 
                        className={`w-10 h-10 rounded-full items-center justify-center border ${isFavorited ? 'bg-yellow-50 border-yellow-200' : 'bg-slate-50 border-slate-100'}`}
                    >
                        <Star size={18} color={isFavorited ? "#EAB308" : "#94a3b8"} fill={isFavorited ? "#EAB308" : "transparent"} />
                    </TouchableOpacity>

                    <TouchableOpacity onPress={() => setReportModalVisible(true)} className="w-10 h-10 bg-rose-50 rounded-full items-center justify-center border border-rose-100">
                        <Flag size={18} color="#ef4444" />
                    </TouchableOpacity>
                </View>
            </View>

            <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
                <View className="px-6 py-8">
                    <QuestionImage imageUrl={currentQuestion.image_url} />
                    <Text className="text-xl font-black text-slate-900 dark:text-slate-50 leading-8">
                        {currentQuestion.content}
                    </Text>
                </View>

                <View className="px-6 gap-y-3">
                    {options.map((opt: string, index: number) => {
                        const isSelected = currentSelection === index;
                        const isCorrectOption = currentQuestion.correct_option === index;
                        
                        let borderColor = 'border-slate-100 dark:border-slate-800';
                        let bgColor = 'bg-white dark:bg-slate-900';
                        
                        if (hasAnswered) {
                            if (isCorrectOption) { borderColor = 'border-emerald-500 dark:border-emerald-500'; bgColor = 'bg-emerald-50 dark:bg-emerald-900/30'; }
                            else if (isSelected) { borderColor = 'border-red-500 dark:border-red-500'; bgColor = 'bg-red-50 dark:bg-red-900/30'; }
                        } else if (isSelected) {
                            borderColor = 'border-blue-500 dark:border-blue-500'; bgColor = 'bg-blue-50 dark:bg-blue-900/30';
                        }

                        return (
                            <TouchableOpacity
                                key={index}
                                disabled={hasAnswered}
                                onPress={() => handleSelectOption(index)}
                                className={`p-5 rounded-2xl border-2 flex-row items-center ${borderColor} ${bgColor}`}
                            >
                                <View className={`w-8 h-8 rounded-xl items-center justify-center mr-3 ${hasAnswered && isCorrectOption ? 'bg-emerald-500' : 'bg-slate-100 dark:bg-slate-800'}`}>
                                    <Text className={`font-black ${hasAnswered && isCorrectOption ? 'text-white' : 'text-slate-400 dark:text-slate-500'}`}>
                                        {['A', 'B', 'C', 'D'][index]}
                                    </Text>
                                </View>
                                <Text className="flex-1 font-bold text-slate-700 dark:text-slate-200">{opt}</Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>

                {hasAnswered && (
                    currentQuestion.explanation ? (
                        (selectedAnswers[currentIndex]?.isCorrect || isPremium || unlockedExplanationIds.includes(currentQuestion.id)) ? (
                            <View className="m-6 p-6 rounded-[32px] bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-900/50">
                                <View className="flex-row items-center justify-between mb-3">
                                    <View className="flex-row items-center">
                                        <Sparkles size={18} color="#2563eb" />
                                        <Text className="ml-2 font-black text-blue-900 dark:text-blue-400">AI Koç Çözüm Analizi</Text>
                                    </View>
                                    {isPremium && (
                                        <View className="bg-amber-100 dark:bg-amber-900/40 px-2.5 py-1 rounded-full">
                                            <Text className="text-[10px] font-black text-amber-700 dark:text-amber-300">PRO VIP</Text>
                                        </View>
                                    )}
                                </View>
                                <Text className="text-slate-600 dark:text-slate-300 leading-6">{currentQuestion.explanation}</Text>
                            </View>
                        ) : (
                            <View className="m-6 p-5 rounded-[28px] bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 shadow-sm">
                                <View className="flex-row items-center mb-2">
                                    <View className="w-7 h-7 rounded-full bg-rose-100 dark:bg-rose-950 items-center justify-center mr-2.5">
                                        <Text className="text-xs">💡</Text>
                                    </View>
                                    <Text className="font-black text-slate-900 dark:text-white text-base">
                                        Neden Yanlış Yaptın?
                                    </Text>
                                </View>
                                <Text className="text-slate-500 dark:text-slate-400 text-xs leading-5 mb-4">
                                    Bu sorunun detaylı mantığını ve doğru cevabın püf noktasını AI Koç ile hemen öğren.
                                </Text>
                                <View className="flex-row gap-2.5">
                                    <TouchableOpacity
                                        onPress={handleUnlockExplanation}
                                        activeOpacity={0.8}
                                        className="flex-1 flex-row items-center justify-center bg-blue-600 active:bg-blue-700 py-3 px-3 rounded-xl"
                                    >
                                        <Text className="text-white text-xs font-black mr-1">🎁 Reklam İzle</Text>
                                        <Text className="text-blue-100 text-[11px] font-semibold">(Analizi Aç)</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        onPress={() => purchaseService.presentPaywall()}
                                        activeOpacity={0.8}
                                        className="flex-row items-center justify-center bg-amber-500 active:bg-amber-600 py-3 px-3 rounded-xl"
                                    >
                                        <Sparkles size={14} color="#ffffff" style={{ marginRight: 4 }} />
                                        <Text className="text-white text-xs font-black">Sınırsız VIP</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        )
                    ) : (
                        !selectedAnswers[currentIndex]?.isCorrect && (
                            <View className="m-6 p-5 rounded-[28px] bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/40">
                                <View className="flex-row items-center mb-2">
                                    <Sparkles size={16} color="#6366f1" />
                                    <Text className="ml-2 font-bold text-indigo-900 dark:text-indigo-300 text-sm">
                                        AI Hoca'ya Sor
                                    </Text>
                                </View>
                                <Text className="text-slate-600 dark:text-slate-400 text-xs leading-5 mb-3">
                                    Bu sorunun konusunu tam kavrayamadıysan AI Koç ile sohbet ederek püf noktalarını öğrenebilirsin.
                                </Text>
                                <TouchableOpacity
                                    onPress={() => router.push('/(tabs)/ai-tutor')}
                                    className="self-start bg-indigo-600 px-4 py-2 rounded-xl flex-row items-center"
                                >
                                    <Text className="text-white text-xs font-bold mr-1">AI Koç'u Aç</Text>
                                    <ChevronRight size={14} color="#ffffff" />
                                </TouchableOpacity>
                            </View>
                        )
                    )
                )}
            </ScrollView>

            <View className="p-6 flex-row gap-4 border-t border-slate-50">
                <TouchableOpacity
                    onPress={handlePrev}
                    disabled={currentIndex === 0}
                    className="h-14 w-14 rounded-2xl border-2 border-slate-100 dark:border-slate-800 items-center justify-center"
                >
                    <ChevronRight size={24} color="#64748b" style={{ transform: [{ rotate: '180deg' }] }} />
                </TouchableOpacity>

                <TouchableOpacity
                    onPress={handleNext}
                    className="h-14 flex-1 rounded-2xl bg-slate-900 dark:bg-slate-50 items-center justify-center"
                >
                    <Text className="text-white dark:text-slate-900 font-black">
                        {currentIndex === questions.length - 1 ? 'Sınavı Bitir' : 'Sıradaki Soru'}
                    </Text>
                </TouchableOpacity>
            </View>

            {/* Report Modal */}
            <Modal visible={reportModalVisible} animationType="fade" transparent>
                <View className="flex-1 justify-center bg-black/50 px-6">
                    <View className="bg-white dark:bg-slate-900 p-6 rounded-[32px]">
                        <Text className="text-xl font-bold mb-4">Soruyu Bildir</Text>
                        <TextInput
                            className="h-32 bg-slate-50 dark:bg-slate-800 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 mb-6"
                            placeholder="Hata detayını belirtin..."
                            multiline
                            value={reportReason}
                            onChangeText={setReportReason}
                        />
                        <View className="flex-row gap-3">
                            <TouchableOpacity
                                disabled={isSubmittingReport}
                                onPress={() => setReportModalVisible(false)}
                                className="flex-1 h-12 rounded-xl bg-slate-100 items-center justify-center"
                            >
                                <Text>Vazgeç</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                disabled={isSubmittingReport}
                                onPress={handleReportSubmit}
                                className={`flex-1 h-12 rounded-xl items-center justify-center ${isSubmittingReport ? 'bg-red-300' : 'bg-red-500'}`}
                            >
                                <Text className="text-white font-bold">
                                    {isSubmittingReport ? 'Gönderiliyor...' : 'Gönder'}
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
}
