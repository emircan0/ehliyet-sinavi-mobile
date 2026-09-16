import { Platform } from 'react-native';
import { InterstitialAd, RewardedAd, RewardedInterstitialAd, TestIds, AdEventType, RewardedAdEventType } from 'react-native-google-mobile-ads';
import { analytics } from './analytics';

const interstitialAdUnitId = Platform.select({
  ios: process.env.EXPO_PUBLIC_ADMOB_IOS_INTERSTITIAL_ID || TestIds.INTERSTITIAL,
  android: process.env.EXPO_PUBLIC_ADMOB_ANDROID_INTERSTITIAL_ID || TestIds.INTERSTITIAL,
  default: TestIds.INTERSTITIAL,
});

const rewardedAdUnitId = Platform.select({
  ios: process.env.EXPO_PUBLIC_ADMOB_IOS_REWARDED_ID || TestIds.REWARDED,
  android: process.env.EXPO_PUBLIC_ADMOB_ANDROID_REWARDED_ID || TestIds.REWARDED,
  default: TestIds.REWARDED,
});

const rewardedInterstitialAdUnitId = Platform.select({
  ios: process.env.EXPO_PUBLIC_ADMOB_IOS_REWARDED_INTERSTITIAL_ID || TestIds.REWARDED_INTERSTITIAL,
  android: process.env.EXPO_PUBLIC_ADMOB_ANDROID_REWARDED_INTERSTITIAL_ID || TestIds.REWARDED_INTERSTITIAL,
  default: TestIds.REWARDED_INTERSTITIAL,
});

class AdService {
  private interstitial: InterstitialAd | null = null;
  private rewarded: RewardedAd | null = null;
  private rewardedInterstitial: RewardedInterstitialAd | null = null;
  
  private appStartedAt = Date.now();
  private lastFullScreenAdShownAt = 0; // Tracks both Interstitial + RewardedInterstitial
  private interstitialShowsThisSession = 0;

  private readonly minSessionAgeBeforeInterstitialMs = 20 * 1000; // 20 seconds warm-up
  private readonly minFullScreenAdGapMs = 90 * 1000; // 90 seconds adaptive gap
  private readonly maxInterstitialsPerSession = 8;

  // Store unsubscribe functions to prevent memory leaks
  private interstitialUnsubscribers: (() => void)[] = [];
  private rewardedUnsubscribers: (() => void)[] = [];
  private rewardedInterstitialUnsubscribers: (() => void)[] = [];

  // Retry timers
  private interstitialRetryTimeout: ReturnType<typeof setTimeout> | null = null;
  private rewardedRetryTimeout: ReturnType<typeof setTimeout> | null = null;
  private rewardedInterstitialRetryTimeout: ReturnType<typeof setTimeout> | null = null;

  private clearUnsubscribers(unsubscribers: (() => void)[]) {
    unsubscribers.forEach(unsub => unsub());
    unsubscribers.length = 0;
  }

  // ─── Interstitial ──────────────────────────────────────────────────────────
  public loadInterstitial() {
    this.clearUnsubscribers(this.interstitialUnsubscribers);
    if (this.interstitialRetryTimeout) {
      clearTimeout(this.interstitialRetryTimeout);
      this.interstitialRetryTimeout = null;
    }

    analytics.trackEvent({
      eventName: 'ad_request',
      metadata: { format: 'interstitial', unitId: interstitialAdUnitId }
    });

    this.interstitial = InterstitialAd.createForAdRequest(interstitialAdUnitId, {
      keywords: ['education', 'driving', 'test', 'exam'],
    });

    const unsubLoaded = this.interstitial.addAdEventListener(AdEventType.LOADED, () => {
      console.log('AdService: Interstitial Ad loaded.');
      analytics.trackEvent({
        eventName: 'ad_load_success',
        metadata: { format: 'interstitial' }
      });
    });

    const unsubClosed = this.interstitial.addAdEventListener(AdEventType.CLOSED, () => {
      console.log('AdService: Interstitial Ad closed.');
      analytics.trackEvent({
        eventName: 'ad_dismissed',
        metadata: { format: 'interstitial' }
      });
      // Preload next ad after a brief delay
      setTimeout(() => this.loadInterstitial(), 2000);
    });

    const unsubError = this.interstitial.addAdEventListener(AdEventType.ERROR, (error) => {
      console.log('AdService: Interstitial Ad failed to load: ', error);
      analytics.trackEvent({
        eventName: 'ad_load_failed',
        metadata: { format: 'interstitial', error: String(error) }
      });
      // Auto-retry with backoff (15s)
      this.interstitialRetryTimeout = setTimeout(() => this.loadInterstitial(), 15000);
    });

    this.interstitialUnsubscribers.push(unsubLoaded, unsubClosed, unsubError);
    this.interstitial.load();
  }

  public showInterstitial(onClosed?: () => void): boolean {
    const isLoaded = Boolean(this.interstitial && this.interstitial.loaded);
    analytics.trackEvent({
      eventName: 'ad_show_attempt',
      metadata: { format: 'interstitial', isReady: isLoaded }
    });

    if (this.interstitial && this.interstitial.loaded) {
      let closeListener: (() => void) | null = null;
      
      const cleanup = () => {
        if (closeListener) { closeListener(); closeListener = null; }
        if (onClosed) onClosed();
      };

      closeListener = this.interstitial.addAdEventListener(AdEventType.CLOSED, cleanup);
      this.interstitialUnsubscribers.push(closeListener);

      this.interstitial.show();
      this.lastFullScreenAdShownAt = Date.now();
      this.interstitialShowsThisSession += 1;

      analytics.trackEvent({
        eventName: 'ad_show_success',
        metadata: { format: 'interstitial' }
      });
      return true;
    }

    analytics.trackEvent({
      eventName: 'ad_show_failed',
      metadata: { format: 'interstitial', reason: 'not_loaded' }
    });
    console.log('AdService: Interstitial ad not loaded yet.');
    this.loadInterstitial();
    return false;
  }

  public showInterstitialAtStudyBreak(isPremium: boolean, questionsAnswered?: number): boolean {
    if (isPremium) return false;

    // Adaptive: If user answered very few questions (< 5), do not harass
    if (questionsAnswered !== undefined && questionsAnswered < 5) {
      analytics.trackEvent({
        eventName: 'ad_show_prevented',
        metadata: { format: 'interstitial', reason: 'too_few_questions', count: questionsAnswered }
      });
      return false;
    }

    const now = Date.now();
    const sessionAge = now - this.appStartedAt;
    const timeSinceLastAd = now - this.lastFullScreenAdShownAt;

    if (sessionAge < this.minSessionAgeBeforeInterstitialMs) {
      analytics.trackEvent({
        eventName: 'ad_show_prevented',
        metadata: { format: 'interstitial', reason: 'session_warmup' }
      });
      this.loadInterstitial();
      return false;
    }

    if (this.interstitialShowsThisSession >= this.maxInterstitialsPerSession) {
      analytics.trackEvent({
        eventName: 'ad_show_prevented',
        metadata: { format: 'interstitial', reason: 'max_session_limit' }
      });
      return false;
    }

    if (this.lastFullScreenAdShownAt > 0 && timeSinceLastAd < this.minFullScreenAdGapMs) {
      analytics.trackEvent({
        eventName: 'ad_show_prevented',
        metadata: { format: 'interstitial', reason: 'frequency_gap', remainingSec: Math.round((this.minFullScreenAdGapMs - timeSinceLastAd) / 1000) }
      });
      this.loadInterstitial();
      return false;
    }

    return this.showInterstitial();
  }

  public showInterstitialAfterQuiz(isPremium: boolean): boolean {
    return this.showInterstitialAtStudyBreak(isPremium);
  }

  // ─── Rewarded ─────────────────────────────────────────────────────────────
  public loadRewarded() {
    this.clearUnsubscribers(this.rewardedUnsubscribers);
    if (this.rewardedRetryTimeout) {
      clearTimeout(this.rewardedRetryTimeout);
      this.rewardedRetryTimeout = null;
    }

    analytics.trackEvent({
      eventName: 'ad_request',
      metadata: { format: 'rewarded', unitId: rewardedAdUnitId }
    });

    this.rewarded = RewardedAd.createForAdRequest(rewardedAdUnitId, {
      keywords: ['education', 'driving', 'test', 'exam'],
    });

    const unsubLoaded = this.rewarded.addAdEventListener(RewardedAdEventType.LOADED, () => {
      console.log('AdService: Rewarded Ad loaded.');
      analytics.trackEvent({
        eventName: 'ad_load_success',
        metadata: { format: 'rewarded' }
      });
    });

    const unsubClosed = this.rewarded.addAdEventListener(AdEventType.CLOSED, () => {
      console.log('AdService: Rewarded Ad closed.');
      analytics.trackEvent({
        eventName: 'ad_dismissed',
        metadata: { format: 'rewarded' }
      });
      setTimeout(() => this.loadRewarded(), 2000);
    });

    const unsubError = this.rewarded.addAdEventListener(AdEventType.ERROR, (error) => {
      console.log('AdService: Rewarded Ad failed to load: ', error);
      analytics.trackEvent({
        eventName: 'ad_load_failed',
        metadata: { format: 'rewarded', error: String(error) }
      });
      this.rewardedRetryTimeout = setTimeout(() => this.loadRewarded(), 15000);
    });

    this.rewardedUnsubscribers.push(unsubLoaded, unsubClosed, unsubError);
    this.rewarded.load();
  }

  public isRewardedLoaded(): boolean {
    return Boolean(this.rewarded && this.rewarded.loaded);
  }

  public showRewarded(onReward: () => void): boolean {
    const isLoaded = Boolean(this.rewarded && this.rewarded.loaded);
    analytics.trackEvent({
      eventName: 'ad_show_attempt',
      metadata: { format: 'rewarded', isReady: isLoaded }
    });

    if (this.rewarded && this.rewarded.loaded) {
      let rewardListener: (() => void) | null = null;
      let closeListener: (() => void) | null = null;

      const cleanup = () => {
        if (rewardListener) { rewardListener(); rewardListener = null; }
        if (closeListener) { closeListener(); closeListener = null; }
      };

      rewardListener = this.rewarded.addAdEventListener(RewardedAdEventType.EARNED_REWARD, () => {
        console.log('AdService: User earned reward');
        analytics.trackEvent({
          eventName: 'ad_reward_earned',
          metadata: { format: 'rewarded' }
        });
        onReward();
      });
      
      closeListener = this.rewarded.addAdEventListener(AdEventType.CLOSED, cleanup);
      this.rewardedUnsubscribers.push(rewardListener, closeListener);

      this.rewarded.show();
      analytics.trackEvent({
        eventName: 'ad_show_success',
        metadata: { format: 'rewarded' }
      });
      return true;
    }

    analytics.trackEvent({
      eventName: 'ad_show_failed',
      metadata: { format: 'rewarded', reason: 'not_loaded' }
    });
    console.log('AdService: Rewarded ad not loaded yet.');
    this.loadRewarded();
    return false;
  }

  // ─── Rewarded Interstitial ────────────────────────────────────────────────
  public loadRewardedInterstitial() {
    this.clearUnsubscribers(this.rewardedInterstitialUnsubscribers);
    if (this.rewardedInterstitialRetryTimeout) {
      clearTimeout(this.rewardedInterstitialRetryTimeout);
      this.rewardedInterstitialRetryTimeout = null;
    }

    analytics.trackEvent({
      eventName: 'ad_request',
      metadata: { format: 'rewarded_interstitial', unitId: rewardedInterstitialAdUnitId }
    });

    this.rewardedInterstitial = RewardedInterstitialAd.createForAdRequest(rewardedInterstitialAdUnitId, {
      keywords: ['education', 'driving', 'test', 'exam'],
    });

    const unsubLoaded = this.rewardedInterstitial.addAdEventListener(RewardedAdEventType.LOADED, () => {
      console.log('AdService: Rewarded Interstitial Ad loaded.');
      analytics.trackEvent({
        eventName: 'ad_load_success',
        metadata: { format: 'rewarded_interstitial' }
      });
    });

    const unsubClosed = this.rewardedInterstitial.addAdEventListener(AdEventType.CLOSED, () => {
      console.log('AdService: Rewarded Interstitial Ad closed.');
      analytics.trackEvent({
        eventName: 'ad_dismissed',
        metadata: { format: 'rewarded_interstitial' }
      });
      setTimeout(() => this.loadRewardedInterstitial(), 2000);
    });

    const unsubError = this.rewardedInterstitial.addAdEventListener(AdEventType.ERROR, (error) => {
      console.log('AdService: Rewarded Interstitial Ad failed to load: ', error);
      analytics.trackEvent({
        eventName: 'ad_load_failed',
        metadata: { format: 'rewarded_interstitial', error: String(error) }
      });
      this.rewardedInterstitialRetryTimeout = setTimeout(() => this.loadRewardedInterstitial(), 15000);
    });

    this.rewardedInterstitialUnsubscribers.push(unsubLoaded, unsubClosed, unsubError);
    this.rewardedInterstitial.load();
  }

  public showRewardedInterstitial(onReward: () => void, isPremium?: boolean): boolean {
    if (isPremium) return false;

    const isLoaded = Boolean(this.rewardedInterstitial && this.rewardedInterstitial.loaded);
    analytics.trackEvent({
      eventName: 'ad_show_attempt',
      metadata: { format: 'rewarded_interstitial', isReady: isLoaded }
    });

    if (this.rewardedInterstitial && this.rewardedInterstitial.loaded) {
      let rewardListener: (() => void) | null = null;
      let closeListener: (() => void) | null = null;

      const cleanup = () => {
        if (rewardListener) { rewardListener(); rewardListener = null; }
        if (closeListener) { closeListener(); closeListener = null; }
      };

      rewardListener = this.rewardedInterstitial.addAdEventListener(RewardedAdEventType.EARNED_REWARD, () => {
        console.log('AdService: User earned reward from Rewarded Interstitial');
        analytics.trackEvent({
          eventName: 'ad_reward_earned',
          metadata: { format: 'rewarded_interstitial' }
        });
        onReward();
      });
      
      closeListener = this.rewardedInterstitial.addAdEventListener(AdEventType.CLOSED, cleanup);
      this.rewardedInterstitialUnsubscribers.push(rewardListener, closeListener);

      this.rewardedInterstitial.show();
      this.lastFullScreenAdShownAt = Date.now();
      this.interstitialShowsThisSession += 1;

      analytics.trackEvent({
        eventName: 'ad_show_success',
        metadata: { format: 'rewarded_interstitial' }
      });
      return true;
    }

    analytics.trackEvent({
      eventName: 'ad_show_failed',
      metadata: { format: 'rewarded_interstitial', reason: 'not_loaded' }
    });
    console.log('AdService: Rewarded Interstitial ad not loaded yet.');
    this.loadRewardedInterstitial();
    return false;
  }

  // ─── High-Level Context Helpers ───────────────────────────────────────────
  public showPostQuizAd(isPremium: boolean, quizType: string, onReward?: () => void): boolean {
    if (isPremium) {
      if (onReward) onReward();
      return false;
    }

    if (quizType === 'mistakes' || quizType === 'favorites') {
      if (onReward) onReward();
      return false;
    }

    // Prefer high eCPM Rewarded Interstitial
    if (this.rewardedInterstitial && this.rewardedInterstitial.loaded) {
      return this.showRewardedInterstitial(onReward || (() => {}), isPremium);
    }

    // Fallback to Interstitial
    if (this.interstitial && this.interstitial.loaded) {
      return this.showInterstitial(onReward);
    }

    if (onReward) onReward();
    this.loadRewardedInterstitial();
    this.loadInterstitial();
    return false;
  }

  public showAdOnQuizExit(
    isPremium: boolean,
    quizType: string,
    questionsAnsweredOrOnClosed?: number | (() => void),
    maybeOnClosed?: () => void
  ): boolean {
    const onClosed = typeof questionsAnsweredOrOnClosed === 'function' 
      ? questionsAnsweredOrOnClosed 
      : maybeOnClosed;
    const questionsAnswered = typeof questionsAnsweredOrOnClosed === 'number' 
      ? questionsAnsweredOrOnClosed 
      : undefined;

    if (isPremium) {
      if (onClosed) onClosed();
      return false;
    }

    if (quizType === 'mistakes' || quizType === 'favorites') {
      if (onClosed) onClosed();
      return false;
    }

    // If user answered fewer than 5 questions, let them exit cleanly
    if (questionsAnswered !== undefined && questionsAnswered < 5) {
      if (onClosed) onClosed();
      return false;
    }

    const now = Date.now();
    const timeSinceLastAd = now - this.lastFullScreenAdShownAt;
    if (this.lastFullScreenAdShownAt > 0 && timeSinceLastAd < this.minFullScreenAdGapMs) {
      if (onClosed) onClosed();
      return false;
    }

    if (this.interstitial && this.interstitial.loaded) {
      return this.showInterstitial(onClosed);
    }

    if (onClosed) onClosed();
    this.loadInterstitial();
    return false;
  }
}

export const adService = new AdService();
