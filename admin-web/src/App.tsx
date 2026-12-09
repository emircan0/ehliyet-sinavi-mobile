import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  supabase, 
  isUsingServiceRole, 
  getServiceRoleKey, 
  getCustomSupabaseUrl, 
  setCredentials, 
  clearCredentials 
} from './supabase';
import { 
  Plus, 
  Edit2, 
  Trash2, 
  Settings, 
  ArrowUp, 
  ArrowDown, 
  Search, 
  Check, 
  X, 
  Database, 
  ShieldAlert, 
  Loader2, 
  ArrowLeft, 
  FileText,
  HelpCircle,
  AlertCircle,
  BarChart2,
  Upload,
  Download,
  Shuffle,
  Activity,
  Users,
  Target,
  Clock3,
  TrendingUp,
  TrendingDown,
  Minus,
  CalendarRange,
  Gauge,
  Award,
  UserCheck,
  MousePointerClick,
  RefreshCw,
  Trophy,
  Bell,
  Menu,
  Command,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Power,
  Send
} from 'lucide-react';
import { NotificationsManager, type NotificationPresetDraft } from './components/NotificationsManager';
import { UsersManager } from './components/UsersManager';

interface Exam {
  id: string;
  title: string;
  is_active: boolean;
  category: string;
  created_at: string;
}

interface Question {
  id: string;
  content: string;
  media_type: string;
  image_url: string | null;
  options: string[];
  correct_option: number;
  category: string;
  difficulty: 'easy' | 'medium' | 'hard';
  explanation: string | null;
  explanation_image_url: string | null;
  is_active: boolean;
  exam_question: boolean;
  exams?: { id: string; title: string }[];
}

interface ExamQuestionJoin {
  question_id: string;
  order_number: number;
}

interface ReportedQuestion {
  id: string;
  user_id: string;
  question_id: string;
  reason: string;
  status: 'pending' | 'resolved' | 'dismissed';
  created_at: string;
  profiles: {
    id: string;
    full_name: string | null;
  } | null;
  questions: Question | null;
  exams: { id: string; title: string }[];
}

type AnalyticsRange = 7 | 30 | 90;

interface DashboardKpis {
  totalUsers: number;
  newUsers: number;
  activeUsers: number;
  activeToday: number;
  totalSolved: number;
  avgAccuracy: number;
  completedQuizzes: number;
  avgScore: number;
  passRate: number;
  abandonmentRate: number;
  avgDuration: number;
  userGrowth: number;
  activeGrowth: number;
  quizGrowth: number;
  scoreDelta: number;
}

interface ActivityPoint {
  key: string;
  label: string;
  activeUsers: number;
  quizzes: number;
  answers: number;
}

interface CategoryPerformance {
  category: string;
  attempts: number;
  avgScore: number;
  passRate: number;
  avgDuration: number;
}

interface FunnelStep {
  label: string;
  value: number;
  conversion: number;
}

const numberFormatter = new Intl.NumberFormat('tr-TR');

const formatCompactNumber = (value: number) => numberFormatter.format(Math.round(value));

const percentageChange = (current: number, previous: number) => {
  if (previous === 0) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / previous) * 100);
};

const formatDuration = (seconds: number) => {
  if (!seconds) return '0 sn';
  if (seconds < 60) return `${seconds} sn`;
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return remainingSeconds > 0 ? `${minutes} dk ${remainingSeconds} sn` : `${minutes} dk`;
};

const getCategoryLabel = (category: string, exams?: Exam[]) => {
  const labels: Record<string, string> = {
    trafik: 'Trafik ve Çevre',
    motor: 'Motor ve Araç Tekniği',
    ilkyardim: 'İlk Yardım',
    adap: 'Trafik Adabı',
    general: 'Genel Deneme',
    quick: 'Hızlı Pratik',
    mistakes: 'Hata Tekrarı',
    favorites: 'Favoriler',
    custom_exams: 'Özel Sınavlar'
  };
  
  if (labels[category]) return labels[category];
  
  if (exams) {
    const examMatch = exams.find(e => e.id === category);
    if (examMatch) return examMatch.title;
  }
  
  return category || 'Diğer';
};

function TrendBadge({ value, suffix = '%' }: { value: number; suffix?: string }) {
  const isPositive = value > 0;
  const isNegative = value < 0;
  const Icon = isPositive ? TrendingUp : isNegative ? TrendingDown : Minus;

  return (
    <span className={`trend-badge ${isPositive ? 'trend-positive' : isNegative ? 'trend-negative' : 'trend-neutral'}`}>
      <Icon size={13} /> {Math.abs(value)}{suffix}
    </span>
  );
}

function MetricCard({
  label,
  value,
  detail,
  trend,
  icon: Icon,
  tone
}: {
  label: string;
  value: string;
  detail: string;
  trend?: number;
  icon: React.ComponentType<{ size?: number; color?: string }>;
  tone: 'violet' | 'cyan' | 'green' | 'amber' | 'rose' | 'blue';
}) {
  return (
    <article className={`metric-card metric-${tone}`}>
      <div className="metric-card-topline">
        <span className="metric-icon"><Icon size={19} /></span>
        {trend !== undefined && <TrendBadge value={trend} />}
      </div>
      <p className="metric-label">{label}</p>
      <p className="metric-value">{value}</p>
      <p className="metric-detail">{detail}</p>
    </article>
  );
}

type AdminTab = 'analytics' | 'users' | 'exams' | 'pool' | 'reported' | 'notifications' | 'leaderboard' | 'settings';

const TAB_LABELS: Record<AdminTab, string> = {
  analytics: 'Dashboard',
  users: 'Kullanıcılar & Premium',
  exams: 'Sınav Denemeleri',
  pool: 'Soru Havuzu',
  reported: 'Raporlanan Sorular',
  notifications: 'Bildirim Merkezi',
  leaderboard: 'Liderlik Tablosu',
  settings: 'Ayarlar',
};

const POOL_PAGE_SIZE = 25;

function App() {
  const [activeTab, setActiveTabState] = useState<AdminTab>(() => {
    const saved = localStorage.getItem('ehliyet_admin_active_tab') as AdminTab | null;
    if (saved && saved in TAB_LABELS) return saved;
    return 'analytics';
  });

  const setActiveTab = useCallback((tab: AdminTab) => {
    setActiveTabState(tab);
    localStorage.setItem('ehliyet_admin_active_tab', tab);
    setSidebarOpen(false);
  }, []);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [commandQuery, setCommandQuery] = useState('');
  const [pendingReportsCount, setPendingReportsCount] = useState(0);
  const [scheduledNotifCount, setScheduledNotifCount] = useState(0);
  const [notificationPreset, setNotificationPreset] = useState<NotificationPresetDraft | null>(null);

  // Leaderboard states
  const [leaderboardType, setLeaderboardType] = useState<'success' | 'activity'>('success');
  const [leaderboardMonthOffset, setLeaderboardMonthOffset] = useState<number>(0);
  const [leaderboardData, setLeaderboardData] = useState<any[]>([]);
  const [isLeaderboardLoading, setIsLeaderboardLoading] = useState(false);

  const loadLeaderboard = useCallback(async () => {
    setIsLeaderboardLoading(true);
    try {
      const fnName = leaderboardType === 'success' ? 'get_leaderboard_success_rate' : 'get_leaderboard_activity';
      const { data, error } = await supabase.rpc(fnName, { month_offset: leaderboardMonthOffset });
      if (error) throw error;
      setLeaderboardData(data || []);
    } catch(err: any) {
      console.error(err);
      setAlert({ type: 'error', message: err.message || 'Bilinmeyen bir hata oluştu' });
    } finally {
      setIsLeaderboardLoading(false);
    }
  }, [leaderboardType, leaderboardMonthOffset]);

  useEffect(() => {
    if (activeTab === 'leaderboard') {
      loadLeaderboard();
    }
  }, [activeTab, loadLeaderboard]);

  // Global Cmd+K / Ctrl+K shortcut for Command Palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowCommandPalette((prev) => !prev);
        setCommandQuery('');
      } else if (e.key === 'Escape') {
        setShowCommandPalette(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Load lightweight sidebar badge counts
  const loadSidebarBadges = useCallback(async () => {
    try {
      const [repRes, notifRes] = await Promise.all([
        supabase.from('reported_questions').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
        supabase.from('notification_campaigns').select('id', { count: 'exact', head: true }).eq('status', 'scheduled'),
      ]);
      if (!repRes.error && typeof repRes.count === 'number') {
        setPendingReportsCount(repRes.count);
      }
      if (!notifRes.error && typeof notifRes.count === 'number') {
        setScheduledNotifCount(notifRes.count);
      }
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    loadSidebarBadges();
  }, [loadSidebarBadges, activeTab]);

  // Exams search & filter
  const [examSearch, setExamSearch] = useState('');
  const [examStatusFilter, setExamStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [examDetailSearch, setExamDetailSearch] = useState('');

  // Settings UX helpers
  const [showServiceKey, setShowServiceKey] = useState(false);
  const [testingConnection, setTestingConnection] = useState(false);
  const [connectionTestMsg, setConnectionTestMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [exams, setExams] = useState<Exam[]>([]);
  const [examQuestionCounts, setExamQuestionCounts] = useState<Record<string, number>>({});

  // Analytics States
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsRange, setAnalyticsRange] = useState<AnalyticsRange>(30);
  const [analyticsLastUpdated, setAnalyticsLastUpdated] = useState<Date | null>(null);
  const [analyticsWarnings, setAnalyticsWarnings] = useState<string[]>([]);
  const [kpis, setKpis] = useState<DashboardKpis>({
    totalUsers: 0,
    newUsers: 0,
    activeUsers: 0,
    activeToday: 0,
    totalSolved: 0,
    avgAccuracy: 0,
    completedQuizzes: 0,
    avgScore: 0,
    passRate: 0,
    abandonmentRate: 0,
    avgDuration: 0,
    userGrowth: 0,
    activeGrowth: 0,
    quizGrowth: 0,
    scoreDelta: 0
  });
  const [activitySeries, setActivitySeries] = useState<ActivityPoint[]>([]);
  const [categoryPerformance, setCategoryPerformance] = useState<CategoryPerformance[]>([]);
  const [quizTypeStats, setQuizTypeStats] = useState<{ type: string; count: number; share: number }[]>([]);
  const [funnelStats, setFunnelStats] = useState<FunnelStep[]>([]);
  const [userStatsList, setUserStatsList] = useState<any[]>([]);
  const [recentSolvedFeed, setRecentSolvedFeed] = useState<any[]>([]);
  const [hardestQuestionsList, setHardestQuestionsList] = useState<any[]>([]);

  // Telemetry States
  const [telemetry, setTelemetry] = useState({
    dau: 0,
    avgDuration: 0,
    licenseStats: [] as { license: string; count: number }[],
    abandonStats: [] as { category: string; count: number }[],
    topScreens: [] as { screen: string; count: number }[]
  });
  
  const [selectedExam, setSelectedExam] = useState<Exam | null>(null);
  const [selectedExamQuestions, setSelectedExamQuestions] = useState<Question[]>([]);
  const [selectedExamJoins, setSelectedExamJoins] = useState<ExamQuestionJoin[]>([]);

  // Global Questions Pool
  const [poolQuestions, setPoolQuestions] = useState<Question[]>([]);
  const [poolSearch, setPoolSearch] = useState('');
  const [poolCategory, setPoolCategory] = useState('All');
  const [poolDifficulty, setPoolDifficulty] = useState<'all' | 'easy' | 'medium' | 'hard'>('all');
  const [poolQualityFilter, setPoolQualityFilter] = useState<'all' | 'with_image' | 'no_image' | 'missing_explanation'>('all');
  const [poolExamFilter, setPoolExamFilter] = useState<'all' | 'no_exam' | 'has_exam'>('all');
  const [poolPage, setPoolPage] = useState(1);
  
  // Modals
  const [showExamModal, setShowExamModal] = useState(false);
  const [editingExam, setEditingExam] = useState<Partial<Exam> | null>(null);
  
  const [showQuestionModal, setShowQuestionModal] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Partial<Question> | null>(null);
  const [targetExamIdForNewQuestion, setTargetExamIdForNewQuestion] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingExpImage, setUploadingExpImage] = useState(false);

  const [showPoolLinkModal, setShowPoolLinkModal] = useState(false);
  const [linkSearch, setLinkSearch] = useState('');

  // Reported Questions States
  const [reportedQuestions, setReportedQuestions] = useState<ReportedQuestion[]>([]);
  const [reportFilterStatus, setReportFilterStatus] = useState<'all' | 'pending' | 'resolved' | 'dismissed'>('all');
  
  // Settings Inputs
  const [settingsUrl, setSettingsUrl] = useState(getCustomSupabaseUrl() || import.meta.env.EXPO_PUBLIC_SUPABASE_URL || '');
  const [settingsKey, setSettingsKey] = useState(getServiceRoleKey() || '');

  // Error/Success Message
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const triggerAlert = useCallback((type: 'success' | 'error', message: string) => {
    setAlert({ type, message });
    setTimeout(() => setAlert(null), 5000);
  }, []);

  const getTimeAgo = (dateString: string | null) => {
    if (!dateString) return 'Hiç aktif olmadı';
    const now = new Date();
    const date = new Date(dateString);
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (60 * 1000));
    const diffHours = Math.floor(diffMs / (60 * 60 * 1000));
    const diffDays = Math.floor(diffMs / (24 * 60 * 60 * 1000));

    if (diffMins < 1) return 'Az önce';
    if (diffMins < 60) return `${diffMins} d. önce`;
    if (diffHours < 24) return `${diffHours} sa. önce`;
    return `${diffDays} gün önce`;
  };

  const formatDateTime = (dateString: string | null) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleString('tr-TR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const content = event.target?.result as string;
        const payload = JSON.parse(content);

        if (!payload.exam || !payload.exam.title) {
          triggerAlert('error', 'Geçersiz JSON: "exam" nesnesi ve "title" alanı zorunludur.');
          return;
        }
        if (!Array.isArray(payload.questions) || payload.questions.length === 0) {
          triggerAlert('error', 'Geçersiz JSON: "questions" dizisi boş olamaz.');
          return;
        }

        setLoading(true);
        
        const { data: examData, error: examError } = await supabase
          .from('exams')
          .insert({
            title: payload.exam.title,
            category: payload.exam.category || 'Genel Deneme',
            is_active: payload.exam.is_active !== false
          })
          .select('id')
          .single();

        if (examError) throw examError;
        if (!examData) throw new Error('Sınav oluşturulamadı.');

        const examId = examData.id;
        const joins = [];

        for (let i = 0; i < payload.questions.length; i++) {
          const q = payload.questions[i];
          
          if (!q.content || !Array.isArray(q.options) || q.options.length < 2) {
            throw new Error(`Soru ${i + 1} eksik/hatalı (içerik ve en az 2 şık gereklidir).`);
          }

          const { data: qData, error: qError } = await supabase
            .from('questions')
            .insert({
              content: q.content,
              options: q.options,
              correct_option: Number(q.correct_option) || 0,
              category: q.category || 'trafik',
              difficulty: q.difficulty || 'medium',
              explanation: q.explanation || null,
              image_url: q.image_url || null,
              media_type: q.media_type || 'none',
              explanation_image_url: q.explanation_image_url || null,
              is_active: true,
              exam_question: true
            })
            .select('id')
            .single();

          if (qError) throw qError;
          if (!qData) throw new Error(`Soru ${i + 1} kaydedilemedi.`);

          joins.push({
            exam_id: examId,
            question_id: qData.id,
            order_number: i + 1
          });
        }

        const { error: joinError } = await supabase
          .from('exam_questions')
          .insert(joins);

        if (joinError) throw joinError;

        triggerAlert('success', `Sınav ve ${payload.questions.length} soru başarıyla içe aktarıldı.`);
        loadExams();
      } catch (err: any) {
        triggerAlert('error', `İçe aktarma hatası: ${err.message}`);
      } finally {
        setLoading(false);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      }
    };

    reader.onerror = () => {
      triggerAlert('error', 'Dosya okunurken hata oluştu.');
    };

    reader.readAsText(file);
  };

  const handleImportPoolQuestionsJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const content = event.target?.result as string;
        let payload = JSON.parse(content);
        
        let questionsArray = [];
        if (Array.isArray(payload)) {
          questionsArray = payload;
        } else if (payload.questions && Array.isArray(payload.questions)) {
          questionsArray = payload.questions;
        } else {
          triggerAlert('error', 'Geçersiz JSON: Geçerli bir "questions" dizisi bulunamadı.');
          return;
        }

        if (questionsArray.length === 0) {
          triggerAlert('error', 'Geçersiz JSON: "questions" dizisi boş olamaz.');
          return;
        }

        setLoading(true);
        let importedCount = 0;

        for (let i = 0; i < questionsArray.length; i++) {
          const q = questionsArray[i];
          
          if (!q.content || !Array.isArray(q.options) || q.options.length < 2) {
            console.warn(`Soru ${i + 1} eksik/hatalı atlandı.`);
            continue;
          }

          const { error: qError } = await supabase
            .from('questions')
            .insert({
              content: q.content,
              options: q.options,
              correct_option: Number(q.correct_option) || 0,
              category: q.category || 'trafik',
              difficulty: q.difficulty || 'medium',
              explanation: q.explanation || null,
              image_url: q.image_url || null,
              media_type: q.media_type || 'none',
              explanation_image_url: q.explanation_image_url || null,
              is_active: true,
              exam_question: false
            });

          if (qError) throw qError;
          importedCount++;
        }

        triggerAlert('success', `${importedCount} soru havuza başarıyla içe aktarıldı.`);
        loadPoolQuestions();
      } catch (err: any) {
        triggerAlert('error', `Soru havuzuna içe aktarma hatası: ${err.message}`);
      } finally {
        setLoading(false);
      }
    };
    
    reader.onerror = () => {
      triggerAlert('error', 'Dosya okunurken hata oluştu.');
    };

    reader.readAsText(file);
    e.target.value = ''; // Reset input
  };

  const handleExportExam = async (exam: Exam) => {
    setLoading(true);
    try {
      // 1. Fetch joins
      const { data: joins, error: joinsError } = await supabase
        .from('exam_questions')
        .select('question_id, order_number')
        .eq('exam_id', exam.id)
        .order('order_number', { ascending: true });

      if (joinsError) throw joinsError;

      let questionsList: Question[] = [];

      if (joins && joins.length > 0) {
        const qIds = joins.map(j => j.question_id);
        const { data: qs, error: qsError } = await supabase
          .from('questions')
          .select('*')
          .in('id', qIds);

        if (qsError) throw qsError;

        // Sort questions based on the order_number in joins
        questionsList = (qs || []).sort((a, b) => {
          const orderA = joins.find(j => j.question_id === a.id)?.order_number || 0;
          const orderB = joins.find(j => j.question_id === b.id)?.order_number || 0;
          return orderA - orderB;
        });
      }

      // Map questions to match the import payload format
      const formattedQuestions = questionsList.map(q => ({
        content: q.content,
        options: q.options,
        correct_option: q.correct_option,
        category: q.category,
        difficulty: q.difficulty,
        explanation: q.explanation,
        image_url: q.image_url,
        media_type: q.media_type,
        explanation_image_url: q.explanation_image_url
      }));

      const payload = {
        exam: {
          title: exam.title,
          category: exam.category,
          is_active: exam.is_active
        },
        questions: formattedQuestions
      };

      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(payload, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute("href", dataStr);
      const safeTitle = exam.title.toLowerCase().replace(/[^a-z0-9]/gi, '_');
      downloadAnchor.setAttribute("download", `exam_${safeTitle}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();

      triggerAlert('success', `"${exam.title}" başarıyla dışa aktarıldı.`);
    } catch (err: any) {
      triggerAlert('error', `Sınav dışa aktarılırken hata: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>, field: 'image_url' | 'explanation_image_url') => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (field === 'image_url') setUploadingImage(true);
    else setUploadingExpImage(true);

    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `question_${Date.now()}_${Math.random().toString(36).substring(2, 7)}.${fileExt}`;
      const filePath = `images/${fileName}`;

      // Upload file to Supabase storage
      const { error } = await supabase.storage
        .from('ehliyetSorulari')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (error) throw error;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('ehliyetSorulari')
        .getPublicUrl(filePath);

      // Update state
      if (field === 'image_url') {
        setEditingQuestion(prev => prev ? { ...prev, image_url: publicUrl, media_type: 'image' } : null);
        triggerAlert('success', 'Soru görseli başarıyla yüklendi.');
      } else {
        setEditingQuestion(prev => prev ? { ...prev, explanation_image_url: publicUrl } : null);
        triggerAlert('success', 'Açıklama görseli başarıyla yüklendi.');
      }
    } catch (err: any) {
      triggerAlert('error', `Görsel yükleme hatası: ${err.message}`);
    } finally {
      if (field === 'image_url') setUploadingImage(false);
      else setUploadingExpImage(false);
      e.target.value = '';
    }
  };

  const handleExportAnalyticsJson = () => {
    const reportData = {
      generatedAt: new Date().toISOString(),
      dateRangeDays: analyticsRange,
      kpis,
      categoryPerformance,
      quizTypeStats,
      funnelStats,
      telemetry,
      hardestQuestionsList: hardestQuestionsList.slice(0, 10),
      recentActivity: activitySeries
    };
    
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(reportData, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `analytics_report_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    
    triggerAlert('success', 'Analiz raporu JSON olarak indirildi. Bunu yapay zeka araçlarına (ör. ChatGPT, Gemini) yükleyerek yorumlatabilirsiniz.');
  };

  const loadAnalyticsData = useCallback(async () => {
    setAnalyticsLoading(true);
    try {
      const now = Date.now();
      const rangeMs = analyticsRange * 24 * 60 * 60 * 1000;
      const periodStart = now - rangeMs;
      const previousStart = periodStart - rangeMs;
      const pageSize = 1000;

      const fetchAllRows = async <T,>(
        table: string,
        columns: string,
        orderColumn: string,
        since?: { column: string; value: string }
      ): Promise<T[]> => {
        const rows: T[] = [];

        for (let page = 0; page < 100; page += 1) {
          let query: any = supabase.from(table).select(columns);
          if (since) query = query.gte(since.column, since.value);

          const { data, error } = await query
            .order(orderColumn, { ascending: true })
            .range(page * pageSize, (page + 1) * pageSize - 1);

          if (error) throw error;
          const pageRows = (data || []) as T[];
          rows.push(...pageRows);
          if (pageRows.length < pageSize) break;
        }

        return rows;
      };

      const sourceWarnings: string[] = [];
      const fetchOptionalRows = async <T,>(
        sourceLabel: string,
        table: string,
        columns: string,
        orderColumn: string,
        since?: { column: string; value: string }
      ) => {
        try {
          return await fetchAllRows<T>(table, columns, orderColumn, since);
        } catch (error: any) {
          const message = error.message || 'veri kaynağı okunamadı';
          const isMissingTelemetryTable = table === 'analytics_events'
            && (error.code === 'PGRST205' || message.includes("public.analytics_events"));

          sourceWarnings.push(
            isMissingTelemetryTable
              ? 'Telemetry altyapısı henüz kurulmamış. analytics_events migration dosyasını Supabase projesine uygulayın.'
              : `${sourceLabel}: ${message}`
          );
          return [] as T[];
        }
      };

      const [profileList, answersList, questionsList, examResults, events] = await Promise.all([
        fetchOptionalRows<any>('Kullanıcı profilleri', 'profiles', '*', 'id'),
        fetchOptionalRows<any>('Cevap geçmişi', 'user_answers', 'user_id, question_id, selected_option, is_correct, solved_at', 'solved_at'),
        fetchOptionalRows<any>('Soru bilgileri', 'questions', 'id, content, category, difficulty', 'id'),
        fetchOptionalRows<any>(
          'Quiz sonuçları',
          'exam_results',
          '*',
          'created_at',
          { column: 'created_at', value: new Date(previousStart).toISOString() }
        ),
        fetchOptionalRows<any>(
          'Telemetry eventleri',
          'analytics_events',
          'id, user_id, event_name, screen_name, quiz_id, category, duration_seconds, created_at, metadata',
          'created_at',
          { column: 'created_at', value: new Date(previousStart).toISOString() }
        )
      ]);
      setAnalyticsWarnings(sourceWarnings);

      let authUsers: any[] = [];
      if (isUsingServiceRole) {
        try {
          for (let page = 1; page <= 100; page += 1) {
            const { data: authResult, error: authError } = await supabase.auth.admin.listUsers({ page, perPage: 1000 });
            if (authError) throw authError;
            const pageUsers = authResult?.users || [];
            authUsers.push(...pageUsers);
            if (pageUsers.length < 1000) break;
          }
        } catch (authErr) {
          console.warn('Auth kullanıcıları yüklenemedi:', authErr);
        }
      }

      const userMap: Record<string, {
        id: string;
        name: string;
        email: string;
        created_at: string;
        last_sign_in_at: string | null;
        last_active_at: string | null;
      }> = {};
      
      profileList.forEach(p => {
        userMap[p.id] = {
          id: p.id,
          name: p.full_name || 'İsimsiz Sürücü',
          email: 'Bilinmiyor',
          created_at: p.created_at || '',
          last_sign_in_at: null,
          last_active_at: p.last_active_at || null
        };
      });

      authUsers.forEach(u => {
        if (userMap[u.id]) {
          userMap[u.id].email = u.email || 'Bilinmiyor';
          userMap[u.id].last_sign_in_at = u.last_sign_in_at || null;
          if (u.created_at) userMap[u.id].created_at = u.created_at;
          if (u.user_metadata?.full_name) userMap[u.id].name = u.user_metadata.full_name;
        } else {
          userMap[u.id] = {
            id: u.id,
            name: u.user_metadata?.full_name || u.email?.split('@')[0] || 'İsimsiz Sürücü',
            email: u.email || 'Bilinmiyor',
            created_at: u.created_at || '',
            last_sign_in_at: u.last_sign_in_at || null,
            last_active_at: null
          };
        }
      });

      const timestamp = (value: string | null | undefined) => {
        if (!value) return 0;
        const parsed = new Date(value).getTime();
        return Number.isFinite(parsed) ? parsed : 0;
      };
      const inWindow = (value: string | null | undefined, start: number, end: number) => {
        const valueTime = timestamp(value);
        return valueTime >= start && valueTime < end;
      };
      const getResultDate = (result: any) => result.completed_at || result.created_at;

      const answerStatsByUser: Record<string, { solved: number; correct: number; lastActivity: number }> = {};
      answersList.forEach(answer => {
        const current = answerStatsByUser[answer.user_id] || { solved: 0, correct: 0, lastActivity: 0 };
        current.solved += 1;
        if (answer.is_correct) current.correct += 1;
        current.lastActivity = Math.max(current.lastActivity, timestamp(answer.solved_at));
        answerStatsByUser[answer.user_id] = current;
      });

      const resultLastActivityByUser: Record<string, number> = {};
      examResults.forEach(result => {
        resultLastActivityByUser[result.user_id] = Math.max(
          resultLastActivityByUser[result.user_id] || 0,
          timestamp(getResultDate(result))
        );
      });

      const eventLastActivityByUser: Record<string, number> = {};
      events.forEach(event => {
        if (!event.user_id) return;
        eventLastActivityByUser[event.user_id] = Math.max(
          eventLastActivityByUser[event.user_id] || 0,
          timestamp(event.created_at)
        );
      });

      const stats = Object.values(userMap).map(user => {
        const answerStats = answerStatsByUser[user.id] || { solved: 0, correct: 0, lastActivity: 0 };
        const solvedCount = answerStats.solved;
        const correctCount = answerStats.correct;
        const wrongCount = solvedCount - correctCount;
        const accuracy = solvedCount > 0 ? Math.round((correctCount / solvedCount) * 100) : 0;
        const lastActivityTime = Math.max(
          timestamp(user.last_sign_in_at),
          timestamp(user.last_active_at),
          answerStats.lastActivity,
          resultLastActivityByUser[user.id] || 0,
          eventLastActivityByUser[user.id] || 0
        );
        const lastActivity = lastActivityTime > 0 ? new Date(lastActivityTime).toISOString() : null;
        const isOnline = lastActivityTime > 0 && now - lastActivityTime < 5 * 60 * 1000;

        return {
          ...user,
          solvedCount,
          correctCount,
          wrongCount,
          accuracy,
          lastActivity,
          isOnline
        };
      });

      stats.sort((a, b) => {
        if (!a.lastActivity) return 1;
        if (!b.lastActivity) return -1;
        return new Date(b.lastActivity).getTime() - new Date(a.lastActivity).getTime();
      });

      setUserStatsList(stats);

      const totalUsers = Object.keys(userMap).length;
      const currentAnswers = answersList.filter(answer => inWindow(answer.solved_at, periodStart, now + 1));
      const currentResults = examResults.filter(result => inWindow(getResultDate(result), periodStart, now + 1));
      const previousResults = examResults.filter(result => inWindow(getResultDate(result), previousStart, periodStart));
      const currentEvents = events.filter(event => inWindow(event.created_at, periodStart, now + 1));

      const totalSolved = currentAnswers.length;
      const correctAnswers = currentAnswers.filter(a => a.is_correct).length;
      const avgAccuracy = totalSolved > 0 ? Math.round((correctAnswers / totalSolved) * 100) : 0;

      const getActiveUsers = (start: number, end: number) => {
        const activeIds = new Set<string>();
        profileList.forEach(profile => {
          if (inWindow(profile.last_active_at, start, end)) activeIds.add(profile.id);
        });
        answersList.forEach(answer => {
          if (inWindow(answer.solved_at, start, end)) activeIds.add(answer.user_id);
        });
        examResults.forEach(result => {
          if (inWindow(getResultDate(result), start, end)) activeIds.add(result.user_id);
        });
        events.forEach(event => {
          if (event.user_id && inWindow(event.created_at, start, end)) activeIds.add(event.user_id);
        });
        return activeIds;
      };

      const activeUsers = getActiveUsers(periodStart, now + 1).size;
      const previousActiveUsers = getActiveUsers(previousStart, periodStart).size;
      const activeTodayCount = getActiveUsers(now - 24 * 60 * 60 * 1000, now + 1).size;
      const newUsers = Object.values(userMap).filter(user => inWindow(user.created_at, periodStart, now + 1)).length;
      const previousNewUsers = Object.values(userMap).filter(user => inWindow(user.created_at, previousStart, periodStart)).length;
      const avgScore = currentResults.length > 0
        ? Math.round(currentResults.reduce((sum, result) => sum + Number(result.score || 0), 0) / currentResults.length)
        : 0;
      const previousAvgScore = previousResults.length > 0
        ? Math.round(previousResults.reduce((sum, result) => sum + Number(result.score || 0), 0) / previousResults.length)
        : 0;
      const passRate = currentResults.length > 0
        ? Math.round((currentResults.filter(result => Number(result.score || 0) >= 70).length / currentResults.length) * 100)
        : 0;
      const completedDurations = currentResults
        .map(result => Number(result.duration_seconds || 0))
        .filter(duration => duration > 0);
      const completedEventDurations = currentEvents
        .filter(event => event.event_name === 'quiz_completed')
        .map(event => Number(event.duration_seconds || 0))
        .filter(duration => duration > 0);
      const durationSource = completedDurations.length > 0 ? completedDurations : completedEventDurations;
      const avgDuration = durationSource.length > 0
        ? Math.round(durationSource.reduce((sum, duration) => sum + duration, 0) / durationSource.length)
        : 0;
      const startedQuizzes = currentEvents.filter(event => event.event_name === 'quiz_started').length;
      const abandonedQuizzes = currentEvents.filter(event => event.event_name === 'quiz_abandoned').length;
      const abandonmentDenominator = startedQuizzes || currentResults.length + abandonedQuizzes;
      const abandonmentRate = abandonmentDenominator > 0
        ? Math.round((abandonedQuizzes / abandonmentDenominator) * 100)
        : 0;

      setKpis({
        totalUsers,
        newUsers,
        activeUsers,
        activeToday: activeTodayCount,
        totalSolved,
        avgAccuracy,
        completedQuizzes: currentResults.length,
        avgScore,
        passRate,
        abandonmentRate,
        avgDuration,
        userGrowth: percentageChange(newUsers, previousNewUsers),
        activeGrowth: percentageChange(activeUsers, previousActiveUsers),
        quizGrowth: percentageChange(currentResults.length, previousResults.length),
        scoreDelta: avgScore - previousAvgScore
      });

      const recentAttempts = [...answersList]
        .sort((a, b) => new Date(b.solved_at).getTime() - new Date(a.solved_at).getTime())
        .slice(0, 15)
        .map(attempt => {
          const user = userMap[attempt.user_id];
          const q = questionsList.find(q => q.id === attempt.question_id);
          return {
            id: `${attempt.user_id}-${attempt.question_id}-${attempt.solved_at}`,
            userName: user ? user.name : 'Bilinmeyen Kullanıcı',
            questionContent: q ? q.content : 'Silinmiş Soru',
            category: q ? q.category : 'Genel',
            isCorrect: attempt.is_correct,
            solvedAt: attempt.solved_at
          };
        });
      setRecentSolvedFeed(recentAttempts);

      const questionAttempts: Record<string, { correct: number; incorrect: number }> = {};
      answersList.forEach(a => {
        if (!questionAttempts[a.question_id]) {
          questionAttempts[a.question_id] = { correct: 0, incorrect: 0 };
        }
        if (a.is_correct) {
          questionAttempts[a.question_id].correct++;
        } else {
          questionAttempts[a.question_id].incorrect++;
        }
      });

      const hardest = Object.entries(questionAttempts)
        .map(([qId, counts]) => {
          const q = questionsList.find(q => q.id === qId);
          const total = counts.correct + counts.incorrect;
          const errorRate = total > 0 ? Math.round((counts.incorrect / total) * 100) : 0;
          return {
            id: qId,
            content: q ? q.content : 'Silinmiş Soru',
            category: q ? q.category : 'Bilinmeyen',
            difficulty: q ? q.difficulty : 'medium',
            totalAttempts: total,
            incorrectCount: counts.incorrect,
            errorRate
          };
        })
        .filter(item => item.totalAttempts >= 1)
        .sort((a, b) => b.errorRate - a.errorRate || b.totalAttempts - a.totalAttempts)
        .slice(0, 8);

      setHardestQuestionsList(hardest);

      const bucketDays = analyticsRange === 90 ? 7 : 1;
      const bucketMs = bucketDays * 24 * 60 * 60 * 1000;
      const bucketCount = Math.ceil(analyticsRange / bucketDays);
      const series: ActivityPoint[] = [];

      for (let index = 0; index < bucketCount; index += 1) {
        const bucketStart = periodStart + index * bucketMs;
        const bucketEnd = Math.min(bucketStart + bucketMs, now + 1);
        const bucketActiveUsers = new Set<string>();

        profileList.forEach(profile => {
          if (inWindow(profile.last_active_at, bucketStart, bucketEnd)) bucketActiveUsers.add(profile.id);
        });
        currentAnswers.forEach(answer => {
          if (inWindow(answer.solved_at, bucketStart, bucketEnd)) bucketActiveUsers.add(answer.user_id);
        });
        currentResults.forEach(result => {
          if (inWindow(getResultDate(result), bucketStart, bucketEnd)) bucketActiveUsers.add(result.user_id);
        });
        currentEvents.forEach(event => {
          if (event.user_id && inWindow(event.created_at, bucketStart, bucketEnd)) bucketActiveUsers.add(event.user_id);
        });

        const startDate = new Date(bucketStart);
        const label = startDate.toLocaleDateString('tr-TR', {
          day: '2-digit',
          month: bucketDays > 1 ? 'short' : '2-digit'
        });
        series.push({
          key: new Date(bucketStart).toISOString(),
          label,
          activeUsers: bucketActiveUsers.size,
          quizzes: currentResults.filter(result => inWindow(getResultDate(result), bucketStart, bucketEnd)).length,
          answers: currentAnswers.filter(answer => inWindow(answer.solved_at, bucketStart, bucketEnd)).length
        });
      }
      setActivitySeries(series);

      const standardCategories = ['trafik', 'motor', 'ilkyardim', 'adap', 'general', 'quick', 'mistakes', 'favorites', 'other'];
      const categoryMap: Record<string, { attempts: number; score: number; passed: number; duration: number; timed: number }> = {};
      currentResults.forEach(result => {
        let category = result.category || 'other';
        if (!standardCategories.includes(category)) {
          category = 'custom_exams';
        }
        const current = categoryMap[category] || { attempts: 0, score: 0, passed: 0, duration: 0, timed: 0 };
        const score = Number(result.score || 0);
        const duration = Number(result.duration_seconds || 0);
        current.attempts += 1;
        current.score += score;
        if (score >= 70) current.passed += 1;
        if (duration > 0) {
          current.duration += duration;
          current.timed += 1;
        }
        categoryMap[category] = current;
      });
      setCategoryPerformance(
        Object.entries(categoryMap)
          .map(([category, values]) => ({
            category,
            attempts: values.attempts,
            avgScore: Math.round(values.score / values.attempts),
            passRate: Math.round((values.passed / values.attempts) * 100),
            avgDuration: values.timed > 0 ? Math.round(values.duration / values.timed) : 0
          }))
          .sort((a, b) => b.attempts - a.attempts)
      );

      const quizTypeMap: Record<string, number> = {};
      currentResults.forEach(result => {
        const type = result.quiz_type || 'other';
        quizTypeMap[type] = (quizTypeMap[type] || 0) + 1;
      });
      setQuizTypeStats(
        Object.entries(quizTypeMap)
          .map(([type, count]) => ({
            type,
            count,
            share: currentResults.length > 0 ? Math.round((count / currentResults.length) * 100) : 0
          }))
          .sort((a, b) => b.count - a.count)
      );

      const uniqueAudience = (eventName: string) => {
        const matchingEvents = currentEvents.filter(event => event.event_name === eventName);
        const audience = new Set(matchingEvents.map(event => event.user_id || `anon-${event.id}`));
        return audience.size;
      };
      const funnelValues = [
        { label: 'Uygulamayı Açan', value: uniqueAudience('app_opened') },
        { label: 'Quiz Başlatan', value: uniqueAudience('quiz_started') },
        { label: 'Quiz Tamamlayan', value: uniqueAudience('quiz_completed') },
        { label: 'Premium Ekranı', value: uniqueAudience('premium_screen_viewed') },
        { label: 'Satın Alma', value: uniqueAudience('purchase_completed') }
      ];
      const funnelBase = Math.max(funnelValues[0].value, funnelValues[1].value, 1);
      setFunnelStats(funnelValues.map(step => ({
        ...step,
        conversion: Math.min(100, Math.round((step.value / funnelBase) * 100))
      })));

      const abandonMap: Record<string, number> = {};
      currentEvents
        .filter(event => event.event_name === 'quiz_abandoned')
        .forEach(event => {
          const category = event.category || event.quiz_id || 'other';
          abandonMap[category] = (abandonMap[category] || 0) + 1;
        });
      const abandonStats = Object.entries(abandonMap)
        .map(([category, count]) => ({ category, count }))
        .sort((a, b) => b.count - a.count);

      const screenMap: Record<string, number> = {};
      currentEvents
        .filter(event => event.event_name === 'screen_viewed' && event.screen_name)
        .forEach(event => {
          screenMap[event.screen_name] = (screenMap[event.screen_name] || 0) + 1;
        });
      const topScreens = Object.entries(screenMap)
        .map(([screen, count]) => ({ screen, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 8);

      const licenseMap: Record<string, number> = {};
      profileList.forEach(profile => {
        if (profile.license_type) {
          licenseMap[profile.license_type] = (licenseMap[profile.license_type] || 0) + 1;
        }
      });
      const licenseStats = Object.entries(licenseMap)
        .map(([license, count]) => ({ license, count }))
        .sort((a, b) => b.count - a.count);

      setTelemetry({
        dau: activeTodayCount,
        avgDuration,
        licenseStats,
        abandonStats,
        topScreens
      });
      setAnalyticsLastUpdated(new Date());

    } catch (err: any) {
      triggerAlert('error', `Analiz verileri yüklenirken hata: ${err.message}`);
    } finally {
      setAnalyticsLoading(false);
    }
  }, [analyticsRange, triggerAlert]);

  useEffect(() => {
    if (activeTab === 'analytics') {
      loadAnalyticsData();
    }
  }, [activeTab, loadAnalyticsData]);

  // Fetch all exams
  const loadExams = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('exams')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setExams(data || []);

      // Load counts
      const { data: counts, error: countsError } = await supabase
        .from('exam_questions')
        .select('exam_id');

      if (!countsError && counts) {
        const countMap: Record<string, number> = {};
        counts.forEach((item: any) => {
          countMap[item.exam_id] = (countMap[item.exam_id] || 0) + 1;
        });
        setExamQuestionCounts(countMap);
      }
    } catch (err: any) {
      triggerAlert('error', `Sınavlar yüklenirken hata: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }, [triggerAlert]);

  // Fetch all questions for global pool (paginated beyond Supabase 1000-row cap)
  const loadPoolQuestions = useCallback(async () => {
    setLoading(true);
    try {
      const questionsList: any[] = [];
      for (let page = 0; page < 50; page += 1) {
        const { data, error } = await supabase
          .from('questions')
          .select('*')
          .order('created_at', { ascending: false })
          .range(page * 1000, (page + 1) * 1000 - 1);
        if (error) throw error;
        const rows = data || [];
        questionsList.push(...rows);
        if (rows.length < 1000) break;
      }

      // Fetch exam associations in memory to avoid schema cache relationship error
      const examJoinsMap: Record<string, { id: string; title: string }[]> = {};
      
      const joinsData: any[] = [];
      for (let page = 0; page < 50; page += 1) {
        const { data, error } = await supabase
          .from('exam_questions')
          .select('question_id, exam_id')
          .range(page * 1000, (page + 1) * 1000 - 1);
        if (error) break;
        const rows = data || [];
        joinsData.push(...rows);
        if (rows.length < 1000) break;
      }

      if (joinsData.length > 0) {
        const examIds = Array.from(new Set(joinsData.map((j: any) => j.exam_id).filter(Boolean)));
        const examsMap: Record<string, { id: string; title: string }> = {};

        if (examIds.length > 0) {
          const { data: examsData, error: examsError } = await supabase
            .from('exams')
            .select('id, title')
            .in('id', examIds);

          if (!examsError && examsData) {
            examsData.forEach((e: any) => {
              examsMap[e.id] = e;
            });
          }
        }

        joinsData.forEach((join: any) => {
          if (!join.question_id || !join.exam_id) return;
          const examObj = examsMap[join.exam_id];
          if (examObj) {
            if (!examJoinsMap[join.question_id]) {
              examJoinsMap[join.question_id] = [];
            }
            if (!examJoinsMap[join.question_id].some(e => e.id === examObj.id)) {
              examJoinsMap[join.question_id].push(examObj);
            }
          }
        });
      }

      // Map to questions
      const enrichedQuestions = questionsList.map(q => ({
        ...q,
        exams: examJoinsMap[q.id] || []
      }));

      setPoolQuestions(enrichedQuestions);
    } catch (err: any) {
      triggerAlert('error', `Soru havuzu yüklenirken hata: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }, [triggerAlert]);

  // Fetch all reported questions
  const loadReportedQuestions = async () => {
    setLoading(true);
    try {
      // 1. Fetch reported questions and questions relation
      const { data, error } = await supabase
        .from('reported_questions')
        .select(`
          id,
          user_id,
          question_id,
          reason,
          status,
          created_at,
          questions (
            id,
            content,
            options,
            correct_option,
            image_url,
            media_type,
            category,
            difficulty,
            explanation,
            explanation_image_url,
            is_active
          )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const reportsList = data || [];

      // 2. Fetch profiles in memory to avoid schema cache relationship error
      const userIds = Array.from(new Set(reportsList.map((r: any) => r.user_id).filter(Boolean)));
      const profilesMap: Record<string, { id: string; full_name: string | null }> = {};
      
      if (userIds.length > 0) {
        const { data: profilesData, error: profilesError } = await supabase
          .from('profiles')
          .select('id, full_name')
          .in('id', userIds);
        
        if (!profilesError && profilesData) {
          profilesData.forEach((p: any) => {
            profilesMap[p.id] = p;
          });
        }
      }

      // 3. Fetch exam associations for reported questions in memory
      const questionIds = Array.from(new Set(reportsList.map((r: any) => r.question_id).filter(Boolean)));
      const examJoinsMap: Record<string, { id: string; title: string }[]> = {};

      if (questionIds.length > 0) {
        const { data: joinsData, error: joinsError } = await supabase
          .from('exam_questions')
          .select('question_id, exam_id')
          .in('question_id', questionIds);

        if (!joinsError && joinsData) {
          const examIds = Array.from(new Set(joinsData.map((j: any) => j.exam_id).filter(Boolean)));
          const examsMap: Record<string, { id: string; title: string }> = {};

          if (examIds.length > 0) {
            const { data: examsData, error: examsError } = await supabase
              .from('exams')
              .select('id, title')
              .in('id', examIds);

            if (!examsError && examsData) {
              examsData.forEach((e: any) => {
                examsMap[e.id] = e;
              });
            }
          }

          joinsData.forEach((join: any) => {
            if (!join.question_id || !join.exam_id) return;
            const examObj = examsMap[join.exam_id];
            if (examObj) {
              if (!examJoinsMap[join.question_id]) {
                examJoinsMap[join.question_id] = [];
              }
              if (!examJoinsMap[join.question_id].some(e => e.id === examObj.id)) {
                examJoinsMap[join.question_id].push(examObj);
              }
            }
          });
        }
      }

      // 4. Map everything together
      const mappedData: ReportedQuestion[] = reportsList.map((item: any) => {
        const profileObj = profilesMap[item.user_id] || null;
        let questionObj = null;
        if (item.questions) {
          questionObj = Array.isArray(item.questions) ? item.questions[0] : item.questions;
        }
        const questionExams = examJoinsMap[item.question_id] || [];
        return {
          id: item.id,
          user_id: item.user_id,
          question_id: item.question_id,
          reason: item.reason,
          status: item.status,
          created_at: item.created_at,
          profiles: profileObj,
          questions: questionObj,
          exams: questionExams
        };
      });

      setReportedQuestions(mappedData);
    } catch (err: any) {
      triggerAlert('error', `Raporlar yüklenirken hata: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Update status of reported question
  const handleUpdateReportStatus = async (reportId: string, status: 'resolved' | 'dismissed') => {
    try {
      const { error } = await supabase
        .from('reported_questions')
        .update({ status })
        .eq('id', reportId);

      if (error) throw error;
      triggerAlert('success', `Rapor durumu güncellendi.`);
      loadReportedQuestions();
    } catch (err: any) {
      triggerAlert('error', `Durum güncellenirken hata: ${err.message}`);
    }
  };

  // Delete reported question record
  const handleDeleteReport = async (reportId: string) => {
    if (!confirm('Bu raporu silmek istediğinize emin misiniz? Soru veritabanından silinmeyecektir.')) return;
    try {
      const { error } = await supabase
        .from('reported_questions')
        .delete()
        .eq('id', reportId);

      if (error) throw error;
      triggerAlert('success', `Rapor silindi.`);
      loadReportedQuestions();
    } catch (err: any) {
      triggerAlert('error', `Rapor silinirken hata: ${err.message}`);
    }
  };

  // Fetch questions for a selected exam
  const loadExamQuestions = async (exam: Exam) => {
    setLoading(true);
    try {
      // 1. Fetch joins
      const { data: joins, error: joinsError } = await supabase
        .from('exam_questions')
        .select('question_id, order_number')
        .eq('exam_id', exam.id)
        .order('order_number', { ascending: true });

      if (joinsError) throw joinsError;
      setSelectedExamJoins(joins || []);

      if (!joins || joins.length === 0) {
        setSelectedExamQuestions([]);
        return;
      }

      // 2. Fetch question details
      const qIds = joins.map(j => j.question_id);
      const { data: qs, error: qsError } = await supabase
        .from('questions')
        .select('*')
        .in('id', qIds);

      if (qsError) throw qsError;

      // Sort questions based on the order_number in joins
      const sortedQs = (qs || []).sort((a, b) => {
        const orderA = joins.find(j => j.question_id === a.id)?.order_number || 0;
        const orderB = joins.find(j => j.question_id === b.id)?.order_number || 0;
        return orderA - orderB;
      });

      setSelectedExamQuestions(sortedQs);
    } catch (err: any) {
      triggerAlert('error', `Sınav soruları yüklenirken hata: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Select/Deselect an exam
  const handleSelectExam = (exam: Exam) => {
    setSelectedExam(exam);
    loadExamQuestions(exam);
  };

  const handleBackToExams = () => {
    setSelectedExam(null);
    setSelectedExamQuestions([]);
    setSelectedExamJoins([]);
    loadExams();
  };

  // Save/Edit Exam
  const handleSaveExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingExam?.title) return;

    setLoading(true);
    try {
      if (editingExam.id) {
        // Update
        const { error } = await supabase
          .from('exams')
          .update({
            title: editingExam.title,
            category: editingExam.category || 'Genel Deneme',
            is_active: editingExam.is_active !== false
          })
          .eq('id', editingExam.id);

        if (error) throw error;
        triggerAlert('success', 'Sınav başarıyla güncellendi.');
      } else {
        // Create
        const { error } = await supabase
          .from('exams')
          .insert({
            title: editingExam.title,
            category: editingExam.category || 'Genel Deneme',
            is_active: editingExam.is_active !== false
          });

        if (error) throw error;
        triggerAlert('success', 'Sınav başarıyla oluşturuldu.');
      }
      setShowExamModal(false);
      setEditingExam(null);
      loadExams();
    } catch (err: any) {
      triggerAlert('error', `Sınav kaydedilirken hata: ${err.message}. RLS kurallarını kontrol edin.`);
    } finally {
      setLoading(false);
    }
  };

  // Quick Active/Passive toggle for Exam card
  const handleToggleExamActive = async (exam: Exam) => {
    try {
      const nextActive = !exam.is_active;
      const { error } = await supabase
        .from('exams')
        .update({ is_active: nextActive })
        .eq('id', exam.id);
      if (error) throw error;
      setExams((prev) => prev.map((e) => (e.id === exam.id ? { ...e, is_active: nextActive } : e)));
      triggerAlert('success', `"${exam.title}" ${nextActive ? 'aktif' : 'pasif'} yapıldı.`);
    } catch (err: any) {
      triggerAlert('error', `Sınav durumu değiştirilemedi: ${err.message}`);
    }
  };

  // Delete Exam
  const handleDeleteExam = async (examId: string) => {
    if (!confirm('Bu sınavı silmek istediğinize emin misiniz? Sınava bağlı (ve başka bir sınavda kullanılmayan) tüm sorular da tamamen silinecektir.')) return;
    
    setLoading(true);
    try {
      // Get all linked questions before deleting joints
      const { data: linkedQuestions } = await supabase
        .from('exam_questions')
        .select('question_id')
        .eq('exam_id', examId);

      // First delete connections
      const { error: joinError } = await supabase
        .from('exam_questions')
        .delete()
        .eq('exam_id', examId);
      
      if (joinError) throw joinError;

      // Delete orphaned questions from the database
      if (linkedQuestions && linkedQuestions.length > 0) {
        const qIds = linkedQuestions.map((q: any) => q.question_id).filter(Boolean);
        const questionsToDelete = [];
        
        for (const qId of qIds) {
          const { data: otherLinks } = await supabase
            .from('exam_questions')
            .select('exam_id')
            .eq('question_id', qId)
            .limit(1);
            
          const isStillLinked = (otherLinks && otherLinks.length > 0);
          if (!isStillLinked) {
            questionsToDelete.push(qId);
          } else {
            // Update exam_question to true just in case, though it should already be true
            await supabase
              .from('questions')
              .update({ exam_question: true })
              .eq('id', qId);
          }
        }
        
        // Delete the questions that are no longer linked to any exam
        if (questionsToDelete.length > 0) {
          // Process deletion in chunks if there are many, but usually it's ~50
          const batchSize = 100;
          for (let i = 0; i < questionsToDelete.length; i += batchSize) {
            const batch = questionsToDelete.slice(i, i + batchSize);
            await supabase
              .from('questions')
              .delete()
              .in('id', batch);
          }
        }
      }

      // Delete exam
      const { error } = await supabase
        .from('exams')
        .delete()
        .eq('id', examId);

      if (error) throw error;

      triggerAlert('success', 'Sınav ve bağlı soruları başarıyla silindi.');
      loadExams();
    } catch (err: any) {
      triggerAlert('error', `Sınav silinirken hata: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Create or Edit Question
  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingQuestion?.content || !editingQuestion.options || editingQuestion.options.length < 2) {
      triggerAlert('error', 'Soru içeriği ve en az iki şık zorunludur.');
      return;
    }

    setLoading(true);
    try {
      let savedQuestionId = editingQuestion.id;

      if (editingQuestion.id) {
        // Update global question
        const { error } = await supabase
          .from('questions')
          .update({
            content: editingQuestion.content,
            options: editingQuestion.options,
            correct_option: editingQuestion.correct_option,
            category: editingQuestion.category || 'trafik',
            difficulty: editingQuestion.difficulty || 'medium',
            explanation: editingQuestion.explanation || null,
            image_url: editingQuestion.image_url || null,
            media_type: editingQuestion.media_type || 'none',
            explanation_image_url: editingQuestion.explanation_image_url || null,
            is_active: editingQuestion.is_active !== false,
            exam_question: editingQuestion.exam_question === true
          })
          .eq('id', editingQuestion.id);

        if (error) throw error;
        triggerAlert('success', 'Soru başarıyla güncellendi.');
      } else {
        // Insert new global question
        const { data, error } = await supabase
          .from('questions')
          .insert({
            content: editingQuestion.content,
            options: editingQuestion.options,
            correct_option: editingQuestion.correct_option,
            category: editingQuestion.category || 'trafik',
            difficulty: editingQuestion.difficulty || 'medium',
            explanation: editingQuestion.explanation || null,
            image_url: editingQuestion.image_url || null,
            media_type: editingQuestion.media_type || 'none',
            explanation_image_url: editingQuestion.explanation_image_url || null,
            is_active: editingQuestion.is_active !== false,
            exam_question: !!targetExamIdForNewQuestion
          })
          .select('id')
          .single();

        if (error) throw error;
        savedQuestionId = data.id;
        triggerAlert('success', 'Yeni soru oluşturuldu.');
      }

      // If we are adding it directly to a specific exam
      if (targetExamIdForNewQuestion && savedQuestionId) {
        // Find next order number
        const nextOrder = selectedExamJoins.length > 0 
          ? Math.max(...selectedExamJoins.map(j => j.order_number)) + 1 
          : 1;

        const { error: joinError } = await supabase
          .from('exam_questions')
          .insert({
            exam_id: targetExamIdForNewQuestion,
            question_id: savedQuestionId,
            order_number: nextOrder
          });

        if (joinError) throw joinError;
      }

      setShowQuestionModal(false);
      setEditingQuestion(null);
      setTargetExamIdForNewQuestion(null);

      // Refresh data
      if (selectedExam) {
        loadExamQuestions(selectedExam);
      }
      loadPoolQuestions();
      loadReportedQuestions();
    } catch (err: any) {
      triggerAlert('error', `Soru kaydedilirken hata: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Delete Question Globally
  const handleDeleteQuestionGlobally = async (qId: string) => {
    if (!confirm('Bu soruyu veritabanından tamamen silmek istediğinize emin misiniz? Bu soruya ait tüm sınav bağlantıları da silinecektir!')) return;

    setLoading(true);
    try {
      // Delete joins first
      await supabase.from('exam_questions').delete().eq('question_id', qId);
      // Delete question
      const { error } = await supabase.from('questions').delete().eq('id', qId);
      if (error) throw error;

      triggerAlert('success', 'Soru veritabanından kalıcı olarak silindi.');
      if (selectedExam) loadExamQuestions(selectedExam);
      loadPoolQuestions();
    } catch (err: any) {
      triggerAlert('error', `Soru silinirken hata: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Remove question from exam (but keep in pool)
  const handleRemoveQuestionFromExam = async (qId: string) => {
    if (!selectedExam) return;
    if (!confirm('Bu sorunun bu sınavla olan bağlantısını kaldırmak istediğinize emin misiniz? Soru veritabanından silinmeyecektir.')) return;

    setLoading(true);
    try {
      const { error } = await supabase
        .from('exam_questions')
        .delete()
        .eq('exam_id', selectedExam.id)
        .eq('question_id', qId);

      if (error) throw error;

      // Update exam_question status on questions table
      const { data: otherLinks } = await supabase
        .from('exam_questions')
        .select('exam_id')
        .eq('question_id', qId);
      const isStillLinked = (otherLinks && otherLinks.length > 0);
      await supabase
        .from('questions')
        .update({ exam_question: isStillLinked })
        .eq('id', qId);

      triggerAlert('success', 'Soru sınavdan çıkarıldı.');
      loadExamQuestions(selectedExam);
      loadPoolQuestions();
    } catch (err: any) {
      triggerAlert('error', `Bağlantı kesilirken hata: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Link question from pool to exam
  const handleLinkQuestionToExam = async (qId: string) => {
    if (!selectedExam) return;
    
    // Check if already linked
    if (selectedExamQuestions.some(q => q.id === qId)) {
      triggerAlert('error', 'Bu soru zaten bu sınavda mevcut.');
      return;
    }

    try {
      const nextOrder = selectedExamJoins.length > 0 
        ? Math.max(...selectedExamJoins.map(j => j.order_number)) + 1 
        : 1;

      const { error } = await supabase
        .from('exam_questions')
        .insert({
          exam_id: selectedExam.id,
          question_id: qId,
          order_number: nextOrder
        });

      if (error) throw error;

      // Update exam_question status on questions table to true
      await supabase
        .from('questions')
        .update({ exam_question: true })
        .eq('id', qId);

      triggerAlert('success', 'Soru sınava eklendi.');
      loadExamQuestions(selectedExam);
      loadPoolQuestions();
    } catch (err: any) {
      triggerAlert('error', `Soru eklenirken hata: ${err.message}`);
    }
  };

  // Reorder questions (Move Up / Down)
  const handleMoveQuestion = async (index: number, direction: 'up' | 'down') => {
    if (!selectedExam) return;
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= selectedExamQuestions.length) return;

    setLoading(true);
    try {
      const currentQ = selectedExamQuestions[index];
      const otherQ = selectedExamQuestions[targetIndex];

      const currentJoin = selectedExamJoins.find(j => j.question_id === currentQ.id);
      const otherJoin = selectedExamJoins.find(j => j.question_id === otherQ.id);

      if (!currentJoin || !otherJoin) throw new Error('Order data mismatch');

      const tempOrder = currentJoin.order_number;

      // Swap database orders
      const { error: err1 } = await supabase
        .from('exam_questions')
        .update({ order_number: otherJoin.order_number })
        .eq('exam_id', selectedExam.id)
        .eq('question_id', currentQ.id);

      if (err1) throw err1;

      const { error: err2 } = await supabase
        .from('exam_questions')
        .update({ order_number: tempOrder })
        .eq('exam_id', selectedExam.id)
        .eq('question_id', otherQ.id);

      if (err2) throw err2;

      // Reload
      await loadExamQuestions(selectedExam);
      triggerAlert('success', 'Soru sırası güncellendi.');
    } catch (err: any) {
      triggerAlert('error', `Sıralama değiştirilirken hata: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Shuffle all questions options in the selected exam
  const handleShuffleAllOptions = async () => {
    if (!selectedExam || selectedExamQuestions.length === 0) return;
    
    if (!confirm('Bu sınavdaki tüm soruların şıklarının sırasını karıştırmak istediğinize emin misiniz? Doğru şık eşleşmeleri korunacaktır.')) return;

    setLoading(true);
    try {
      const updatePromises = selectedExamQuestions.map(async (question) => {
        if (!question.options || question.options.length < 2) return;
        const correctOptionValue = question.options[question.correct_option];
        if (correctOptionValue === undefined) return;

        // Shuffle options using Fisher-Yates
        const shuffled = [...question.options];
        for (let i = shuffled.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          const temp = shuffled[i];
          shuffled[i] = shuffled[j];
          shuffled[j] = temp;
        }

        const newCorrectOption = shuffled.indexOf(correctOptionValue);

        const { error } = await supabase
          .from('questions')
          .update({
            options: shuffled,
            correct_option: newCorrectOption >= 0 ? newCorrectOption : 0
          })
          .eq('id', question.id);

        if (error) throw error;
      });

      await Promise.all(updatePromises);
      await loadExamQuestions(selectedExam);
      triggerAlert('success', 'Sınavdaki tüm soruların şıkları başarıyla karıştırıldı.');
    } catch (err: any) {
      triggerAlert('error', `Şıklar karıştırılırken hata oluştu: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Save settings
  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    setCredentials(settingsUrl, settingsKey);
  };

  const handleTestConnection = async () => {
    setTestingConnection(true);
    setConnectionTestMsg(null);
    try {
      const { count, error } = await supabase
        .from('profiles')
        .select('id', { count: 'exact', head: true });
      if (error) throw error;
      setConnectionTestMsg({
        ok: true,
        text: `Bağlantı başarılı! Veritabanında ${count ?? 0} profil okundu (${isUsingServiceRole ? 'Admin / Service Role' : 'Anon Yetkisi'}).`,
      });
    } catch (err: any) {
      setConnectionTestMsg({
        ok: false,
        text: `Bağlantı hatası: ${err.message}`,
      });
    } finally {
      setTestingConnection(false);
    }
  };

  // Auto-load initial data when page opens on a persisted tab
  const initialTabLoadedRef = useRef(false);
  useEffect(() => {
    if (initialTabLoadedRef.current) return;
    initialTabLoadedRef.current = true;
    if (activeTab === 'exams' || activeTab === 'notifications') {
      loadExams();
    } else if (activeTab === 'pool') {
      loadPoolQuestions();
    } else if (activeTab === 'reported') {
      loadReportedQuestions();
    }
  });

  // Reset pool pagination when filters change
  useEffect(() => {
    setPoolPage(1);
  }, [poolSearch, poolCategory, poolDifficulty, poolQualityFilter, poolExamFilter]);

  // Filtered exams
  const filteredExams = exams.filter((e) => {
    const q = examSearch.trim().toLowerCase();
    const matchesSearch = !q || e.title.toLowerCase().includes(q) || (e.category || '').toLowerCase().includes(q);
    if (examStatusFilter === 'active' && !e.is_active) return false;
    if (examStatusFilter === 'inactive' && e.is_active) return false;
    return matchesSearch;
  });

  const filteredSelectedExamQuestions = selectedExamQuestions.filter((q) => {
    const query = examDetailSearch.trim().toLowerCase();
    if (!query) return true;
    return (
      q.content.toLowerCase().includes(query) ||
      (q.explanation && q.explanation.toLowerCase().includes(query)) ||
      q.options.some((o) => o.toLowerCase().includes(query))
    );
  });

  const selectedExamCategoryCounts = selectedExamQuestions.reduce(
    (acc, q) => {
      const key = q.category || 'diger';
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );

  // Pool summary stats
  const poolStats = {
    total: poolQuestions.length,
    withImage: poolQuestions.filter((q) => Boolean(q.image_url)).length,
    missingExplanation: poolQuestions.filter((q) => !q.explanation || !q.explanation.trim()).length,
    unassigned: poolQuestions.filter((q) => !q.exams || q.exams.length === 0).length,
  };

  // Filtered pool questions
  const filteredPoolQuestions = poolQuestions.filter(q => {
    const matchesSearch = q.content.toLowerCase().includes(poolSearch.toLowerCase()) || 
                          (q.explanation && q.explanation.toLowerCase().includes(poolSearch.toLowerCase()));
    const matchesCategory = poolCategory === 'All' || q.category === poolCategory;
    const matchesDifficulty = poolDifficulty === 'all' || q.difficulty === poolDifficulty;

    let matchesQuality = true;
    if (poolQualityFilter === 'with_image') matchesQuality = Boolean(q.image_url);
    else if (poolQualityFilter === 'no_image') matchesQuality = !q.image_url;
    else if (poolQualityFilter === 'missing_explanation') matchesQuality = !q.explanation || !q.explanation.trim();
    
    let matchesExamFilter = true;
    if (poolExamFilter === 'no_exam') {
      matchesExamFilter = !q.exams || q.exams.length === 0;
    } else if (poolExamFilter === 'has_exam') {
      matchesExamFilter = !!q.exams && q.exams.length > 0;
    }

    return matchesSearch && matchesCategory && matchesDifficulty && matchesQuality && matchesExamFilter;
  });

  const poolTotalPages = Math.max(1, Math.ceil(filteredPoolQuestions.length / POOL_PAGE_SIZE));
  const paginatedPoolQuestions = filteredPoolQuestions.slice(
    (poolPage - 1) * POOL_PAGE_SIZE,
    poolPage * POOL_PAGE_SIZE
  );

  const filteredLinkQuestions = poolQuestions.filter(q => {
    // Exclude already added ones
    const isAlreadyInExam = selectedExamQuestions.some(eq => eq.id === q.id);
    const matchesSearch = q.content.toLowerCase().includes(linkSearch.toLowerCase());
    return !isAlreadyInExam && matchesSearch;
  });

  // Filtered reported questions
  const reportSummary = {
    pending: reportedQuestions.filter((r) => r.status === 'pending').length,
    resolved: reportedQuestions.filter((r) => r.status === 'resolved').length,
    dismissed: reportedQuestions.filter((r) => r.status === 'dismissed').length,
  };

  const filteredReports = reportedQuestions.filter(r => {
    if (reportFilterStatus === 'all') return true;
    return r.status === reportFilterStatus;
  });

  // Open Notifications tab prefilled for a specific user (from Users or Reported Questions)
  const openNotificationForUser = useCallback((preset: NotificationPresetDraft) => {
    setNotificationPreset(preset);
    if (exams.length === 0) loadExams();
    setActiveTab('notifications');
  }, [exams.length, loadExams, setActiveTab]);

  // Command palette actions
  const commandActions = [
    { id: 'go-analytics', label: 'Dashboard (Analizler)', group: 'Gezinme', icon: Activity, run: () => setActiveTab('analytics') },
    { id: 'go-users', label: 'Kullanıcılar & Premium Yönetimi', group: 'Gezinme', icon: Users, run: () => setActiveTab('users') },
    { id: 'go-notifications', label: 'Bildirim Merkezi (Push & Zamanlı)', group: 'Gezinme', icon: Bell, run: () => { setActiveTab('notifications'); if (exams.length === 0) loadExams(); } },
    { id: 'go-exams', label: 'Sınav Denemeleri', group: 'Gezinme', icon: Database, run: () => { setActiveTab('exams'); handleBackToExams(); loadExams(); } },
    { id: 'go-pool', label: 'Soru Havuzu', group: 'Gezinme', icon: HelpCircle, run: () => { setActiveTab('pool'); loadPoolQuestions(); } },
    { id: 'go-reported', label: 'Raporlanan Sorular', group: 'Gezinme', icon: AlertCircle, run: () => { setActiveTab('reported'); loadReportedQuestions(); } },
    { id: 'go-leaderboard', label: 'Liderlik Tablosu', group: 'Gezinme', icon: Trophy, run: () => setActiveTab('leaderboard') },
    { id: 'go-settings', label: 'Veritabanı Ayarları', group: 'Gezinme', icon: Settings, run: () => setActiveTab('settings') },
    {
      id: 'new-exam',
      label: 'Yeni Sınav Oluştur',
      group: 'Hızlı İşlem',
      icon: Plus,
      run: () => {
        setActiveTab('exams');
        setEditingExam({});
        setShowExamModal(true);
      },
    },
    {
      id: 'new-question',
      label: 'Havuza Yeni Soru Ekle',
      group: 'Hızlı İşlem',
      icon: Plus,
      run: () => {
        setActiveTab('pool');
        setTargetExamIdForNewQuestion(null);
        setEditingQuestion({
          options: ['', '', '', ''],
          correct_option: 0,
          difficulty: 'medium',
          category: 'trafik',
          media_type: 'none',
          explanation_image_url: null,
        });
        setShowQuestionModal(true);
      },
    },
  ].filter((item) => {
    const q = commandQuery.trim().toLowerCase();
    if (!q) return true;
    return item.label.toLowerCase().includes(q) || item.group.toLowerCase().includes(q);
  });

  return (
    <div className="admin-shell">
      {/* Mobile Sidebar Backdrop */}
      <div
        className={`sidebar-backdrop ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      {/* Sidebar */}
      <aside className={`admin-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="admin-brand">
          <div className="admin-brand-icon">
            <FileText size={20} color="white" />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h1 style={{ fontSize: '1.08rem', fontWeight: 700, letterSpacing: '-0.025em', color: 'var(--text-primary)', margin: 0 }}>
              Ehliyet Hocam
            </h1>
            <p style={{ fontSize: '0.73rem', color: 'var(--text-muted)', margin: 0 }}>Yönetici Paneli</p>
          </div>
        </div>

        <nav className="admin-nav-groups">
          <div className="admin-nav-group">
            <span className="admin-nav-group-label">Genel Bakış</span>
            <button
              onClick={() => setActiveTab('analytics')}
              className={`admin-nav-btn ${activeTab === 'analytics' ? 'active' : ''}`}
            >
              <span className="admin-nav-btn-left"><Activity size={17} /> Dashboard</span>
            </button>
            <button
              onClick={() => setActiveTab('leaderboard')}
              className={`admin-nav-btn ${activeTab === 'leaderboard' ? 'active' : ''}`}
            >
              <span className="admin-nav-btn-left"><Trophy size={17} /> Liderlik Tablosu</span>
            </button>
          </div>

          <div className="admin-nav-group">
            <span className="admin-nav-group-label">İçerik Yönetimi</span>
            <button
              onClick={() => { setActiveTab('exams'); handleBackToExams(); loadExams(); }}
              className={`admin-nav-btn ${activeTab === 'exams' ? 'active' : ''}`}
            >
              <span className="admin-nav-btn-left"><Database size={17} /> Sınavlar</span>
            </button>
            <button
              onClick={() => { setActiveTab('pool'); loadPoolQuestions(); }}
              className={`admin-nav-btn ${activeTab === 'pool' ? 'active' : ''}`}
            >
              <span className="admin-nav-btn-left"><HelpCircle size={17} /> Soru Havuzu</span>
            </button>
            <button
              onClick={() => { setActiveTab('reported'); loadReportedQuestions(); }}
              className={`admin-nav-btn ${activeTab === 'reported' ? 'active' : ''}`}
            >
              <span className="admin-nav-btn-left"><AlertCircle size={17} /> Raporlananlar</span>
              {pendingReportsCount > 0 && (
                <span className="admin-nav-badge danger">{pendingReportsCount}</span>
              )}
            </button>
          </div>

          <div className="admin-nav-group">
            <span className="admin-nav-group-label">Kullanıcı & İletişim</span>
            <button
              onClick={() => setActiveTab('users')}
              className={`admin-nav-btn ${activeTab === 'users' ? 'active' : ''}`}
            >
              <span className="admin-nav-btn-left"><Users size={17} /> Kullanıcılar</span>
            </button>
            <button
              onClick={() => { setActiveTab('notifications'); if (exams.length === 0) loadExams(); }}
              className={`admin-nav-btn ${activeTab === 'notifications' ? 'active' : ''}`}
            >
              <span className="admin-nav-btn-left"><Bell size={17} /> Bildirimler</span>
              {scheduledNotifCount > 0 && (
                <span className="admin-nav-badge cyan">{scheduledNotifCount}</span>
              )}
            </button>
          </div>

          <div className="admin-nav-group">
            <span className="admin-nav-group-label">Sistem</span>
            <button
              onClick={() => setActiveTab('settings')}
              className={`admin-nav-btn ${activeTab === 'settings' ? 'active' : ''}`}
            >
              <span className="admin-nav-btn-left"><Settings size={17} /> Ayarlar</span>
            </button>
          </div>
        </nav>

        <div className="admin-sidebar-footer">
          {isUsingServiceRole ? (
            <span className="badge badge-success" style={{ textTransform: 'none', width: '100%', justifyContent: 'center', gap: '5px' }}>
              <CheckCircle2 size={13} /> Admin Yetkisi Açık
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className="badge badge-warning"
              style={{ textTransform: 'none', width: '100%', justifyContent: 'center', gap: '5px', cursor: 'pointer' }}
            >
              <ShieldAlert size={13} /> Sadece Okuma (Anon)
            </button>
          )}
        </div>
      </aside>

      {/* Main Column */}
      <div className="admin-main-wrap">
        {/* Sticky Top Utility Bar */}
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <button
              type="button"
              className="admin-mobile-menu-btn"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-label="Menüyü aç"
            >
              <Menu size={18} />
            </button>
            <div className="admin-breadcrumb">
              <span>Yönetim</span>
              <span>/</span>
              <strong>{TAB_LABELS[activeTab]}</strong>
              {activeTab === 'exams' && selectedExam && (
                <>
                  <span>/</span>
                  <span style={{ color: 'var(--color-primary-light)' }}>{selectedExam.title}</span>
                </>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <button
              type="button"
              className="admin-cmd-trigger"
              onClick={() => {
                setShowCommandPalette(true);
                setCommandQuery('');
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <Command size={14} /> Hızlı Geçiş / İşlem...
              </span>
              <span className="admin-kbd">⌘K</span>
            </button>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="admin-content">
          {/* Banner alerts */}
          {alert && (
            <div className={`admin-toast ${alert.type}`}>
              {alert.type === 'success' ? <CheckCircle2 size={19} style={{ flexShrink: 0 }} /> : <AlertCircle size={19} style={{ flexShrink: 0 }} />}
              <span style={{ flex: 1 }}>{alert.message}</span>
              <button
                type="button"
                onClick={() => setAlert(null)}
                style={{ color: 'rgba(255,255,255,0.85)', padding: '2px' }}
                aria-label="Kapat"
              >
                <X size={16} />
              </button>
            </div>
          )}

          {/* Users & Premium Tab */}
          {activeTab === 'users' && (
            <UsersManager
              triggerAlert={triggerAlert}
              onSendNotificationToUser={(userId) => openNotificationForUser({ userId })}
              onGoToSettings={() => setActiveTab('settings')}
            />
          )}

        {/* Tab content renderer */}
        {activeTab === 'exams' && (
          <>
            {!selectedExam ? (
              // Exams List View
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                  <div>
                    <h2 style={{ fontSize: '1.75rem', fontWeight: 700 }}>Sınav Denemeleri</h2>
                    <p style={{ color: 'var(--text-secondary)' }}>Veritabanındaki e-Sınav denemelerini yönetin ve başlıklarını düzenleyin.</p>
                  </div>
                  <div style={{ display: 'flex', gap: '0.75rem' }}>
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      onChange={handleImportJson} 
                      accept=".json" 
                      style={{ display: 'none' }} 
                    />
                    <button 
                      onClick={() => fileInputRef.current?.click()}
                      className="btn btn-secondary"
                      style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                    >
                      <Upload size={18} /> JSON İçe Aktar
                    </button>
                    <button 
                      onClick={() => { setEditingExam({}); setShowExamModal(true); }}
                      className="btn btn-primary"
                    >
                      <Plus size={18} /> Yeni Sınav Ekle
                    </button>
                  </div>
                </div>

                {/* Exams Filter Bar */}
                <div className="glass-panel" style={{ padding: '0.9rem 1rem', display: 'flex', gap: '0.75rem', marginBottom: '1.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                  <div style={{ position: 'relative', flex: '1 1 240px' }}>
                    <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                    <input
                      type="text"
                      value={examSearch}
                      onChange={(e) => setExamSearch(e.target.value)}
                      placeholder="Sınav başlığı veya kategori ara..."
                      className="form-input"
                      style={{ width: '100%', paddingLeft: '2.35rem' }}
                    />
                  </div>
                  <select
                    value={examStatusFilter}
                    onChange={(e) => setExamStatusFilter(e.target.value as any)}
                    className="form-select"
                    style={{ minWidth: '170px' }}
                  >
                    <option value="all">Tüm Sınavlar ({exams.length})</option>
                    <option value="active">Sadece Aktif ({exams.filter((e) => e.is_active).length})</option>
                    <option value="inactive">Sadece Pasif ({exams.filter((e) => !e.is_active).length})</option>
                  </select>
                </div>

                {loading ? (
                  <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}><Loader2 className="spinner" /></div>
                ) : filteredExams.length === 0 ? (
                  <div className="glass-panel" style={{ padding: '3.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                    Arama kriterlerinize uygun sınav bulunamadı.
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: '1.25rem' }}>
                    {filteredExams.map((exam) => {
                      const count = examQuestionCounts[exam.id] || 0;
                      return (
                        <div key={exam.id} className="glass-panel" style={{ padding: '1.35rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minHeight: '185px' }}>
                          <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.55rem', gap: '0.5rem' }}>
                              <span className="badge badge-violet">{exam.category}</span>
                              <button
                                type="button"
                                onClick={() => handleToggleExamActive(exam)}
                                className={`badge ${exam.is_active ? 'badge-success' : 'badge-danger'}`}
                                title="Aktif / Pasif durumunu değiştir"
                                style={{ cursor: 'pointer', gap: '4px' }}
                              >
                                <Power size={10} /> {exam.is_active ? 'Aktif' : 'Pasif'}
                              </button>
                            </div>
                            <h3 style={{ fontSize: '1.08rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>{exam.title}</h3>
                            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>{count} Soru var</p>
                          </div>
                          <div style={{ display: 'flex', gap: '0.45rem', marginTop: '1rem', borderTop: '1px solid var(--border-primary)', paddingTop: '0.75rem' }}>
                            <button 
                              onClick={() => { setExamDetailSearch(''); handleSelectExam(exam); }}
                              className="btn btn-secondary" 
                              style={{ flex: 1, padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}
                            >
                              Soruları Yönet
                            </button>
                            <button 
                              onClick={() => handleExportExam(exam)}
                              className="btn btn-secondary"
                              style={{ padding: '0.4rem', color: 'var(--color-primary-light)' }}
                              title="JSON Dışa Aktar"
                            >
                              <Download size={14} />
                            </button>
                            <button 
                              onClick={() => { setEditingExam(exam); setShowExamModal(true); }}
                              className="btn btn-secondary"
                              style={{ padding: '0.4rem' }}
                              title="Düzenle"
                            >
                              <Edit2 size={14} />
                            </button>
                            <button 
                              onClick={() => handleDeleteExam(exam.id)}
                              className="btn btn-secondary"
                              style={{ padding: '0.4rem', color: 'var(--color-danger)' }}
                              title="Sil"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              // Selected Exam Details (Questions List)
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
                  <button onClick={handleBackToExams} className="btn btn-secondary" style={{ padding: '0.5rem' }}><ArrowLeft size={16} /></button>
                  <div>
                    <h2 style={{ fontSize: '1.5rem', fontWeight: 700 }}>{selectedExam.title}</h2>
                    <p style={{ color: 'var(--text-secondary)' }}>Sınavdaki soruların sırasını düzenleyin, yeni soru ekleyin veya silin.</p>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'flex-start' }}>
                  {/* Left Column: List of Questions */}
                  <div style={{ flex: 3, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div className="glass-panel" style={{ padding: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 600 }}>Sınav Soruları ({selectedExamQuestions.length} soru)</span>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button 
                          onClick={handleShuffleAllOptions}
                          className="btn btn-secondary"
                          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                          title="Tüm Soruların Şıklarını Karıştır"
                        >
                          <Shuffle size={16} /> Şıkları Karıştır
                        </button>
                        <button 
                          onClick={() => handleExportExam(selectedExam)}
                          className="btn btn-secondary"
                          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                        >
                          <Download size={16} /> JSON Dışa Aktar
                        </button>
                        <button 
                          onClick={() => { setShowPoolLinkModal(true); setLinkSearch(''); }}
                          className="btn btn-secondary"
                        >
                          Havuzdan Soru Ekle
                        </button>
                        <button 
                          onClick={() => { 
                            setTargetExamIdForNewQuestion(selectedExam.id); 
                            setEditingQuestion({ 
                              options: ['', '', '', ''], 
                              correct_option: 0, 
                              difficulty: 'medium', 
                              category: 'trafik',
                              media_type: 'none',
                              explanation_image_url: null
                            }); 
                            setShowQuestionModal(true); 
                          }}
                          className="btn btn-primary"
                        >
                          <Plus size={16} /> Yeni Soru Yarat
                        </button>
                      </div>
                    </div>

                    {/* MEB Category Distribution + Inline Search */}
                    <div className="exam-breakdown-strip">
                      <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Kategori Dağılımı:</span>
                      <span className="badge badge-cyan">Trafik: {selectedExamCategoryCounts.trafik || 0}</span>
                      <span className="badge badge-success">İlk Yardım: {selectedExamCategoryCounts.ilkyardim || 0}</span>
                      <span className="badge badge-warning">Motor: {selectedExamCategoryCounts.motor || 0}</span>
                      <span className="badge badge-violet">Adap: {selectedExamCategoryCounts.adap || 0}</span>
                      <div style={{ position: 'relative', marginLeft: 'auto', minWidth: '220px' }}>
                        <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                        <input
                          type="text"
                          value={examDetailSearch}
                          onChange={(e) => setExamDetailSearch(e.target.value)}
                          placeholder="Sınav içinde soru ara..."
                          className="form-input"
                          style={{ width: '100%', padding: '0.38rem 0.65rem 0.38rem 2rem', fontSize: '0.82rem' }}
                        />
                      </div>
                    </div>

                    {loading ? (
                      <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}><Loader2 className="spinner" /></div>
                    ) : filteredSelectedExamQuestions.length === 0 ? (
                      <div className="glass-panel" style={{ padding: '4rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                        <HelpCircle size={48} style={{ margin: '0 auto 1rem', display: 'block' }} />
                        {selectedExamQuestions.length === 0
                          ? 'Bu sınavda henüz hiç soru yok. Sağ üstten ekleyebilirsiniz.'
                          : 'Aramanızla eşleşen soru bulunamadı.'}
                      </div>
                    ) : (
                      filteredSelectedExamQuestions.map((question, index) => (
                        <div key={question.id} className="glass-panel" style={{ padding: '1.25rem', display: 'flex', gap: '1rem' }}>
                          {/* Order buttons */}
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', justifyContent: 'center', alignItems: 'center', borderRight: '1px solid var(--border-primary)', paddingRight: '1rem' }}>
                            <button 
                              disabled={index === 0 || Boolean(examDetailSearch.trim())} 
                              onClick={() => handleMoveQuestion(index, 'up')}
                              style={{ opacity: index === 0 || Boolean(examDetailSearch.trim()) ? 0.3 : 1, padding: '0.2rem' }}
                            >
                              <ArrowUp size={16} />
                            </button>
                            <span style={{ fontWeight: 700, fontSize: '1.1rem', color: 'var(--color-primary-light)' }}>{index + 1}</span>
                            <button 
                              disabled={index === filteredSelectedExamQuestions.length - 1 || Boolean(examDetailSearch.trim())} 
                              onClick={() => handleMoveQuestion(index, 'down')}
                              style={{ opacity: index === filteredSelectedExamQuestions.length - 1 || Boolean(examDetailSearch.trim()) ? 0.3 : 1, padding: '0.2rem' }}
                            >
                              <ArrowDown size={16} />
                            </button>
                          </div>

                          {/* Question body */}
                          <div style={{ flex: 1, display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }}>
                            <div style={{ flex: 3, minWidth: '300px' }}>
                              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
                                <span className="badge badge-cyan">{question.category}</span>
                                <span className={`badge ${
                                  question.difficulty === 'easy' ? 'badge-success' : 
                                  question.difficulty === 'medium' ? 'badge-warning' : 'badge-danger'
                                }`}>
                                  {question.difficulty === 'easy' ? 'Kolay' : question.difficulty === 'medium' ? 'Orta' : 'Zor'}
                                </span>
                                <span className="badge badge-violet">Medya: {question.media_type || 'none'}</span>
                              </div>
                              <p style={{ fontSize: '0.95rem', fontWeight: 500, marginBottom: '0.75rem' }}>{question.content}</p>
                              
                              {/* Options grid */}
                              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.5rem', marginBottom: '0.75rem' }}>
                                {question.options.map((opt, optIdx) => {
                                  const isCorrect = optIdx === question.correct_option;
                                  return (
                                    <div 
                                      key={optIdx} 
                                      style={{ 
                                        padding: '0.5rem 0.75rem', 
                                        background: isCorrect ? 'rgba(16, 185, 129, 0.1)' : 'rgba(0,0,0,0.1)', 
                                        border: `1px solid ${isCorrect ? 'var(--color-success)' : 'var(--border-primary)'}`,
                                        borderRadius: '4px',
                                        fontSize: '0.85rem',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '0.5rem'
                                      }}
                                    >
                                      <span style={{ fontWeight: 700, color: isCorrect ? 'var(--color-success)' : 'var(--text-secondary)' }}>
                                        {['A', 'B', 'C', 'D'][optIdx]}:
                                      </span>
                                      <span>{opt}</span>
                                      {isCorrect && <Check size={14} color="var(--color-success)" style={{ marginLeft: 'auto' }} />}
                                    </div>
                                  );
                                })}
                              </div>

                              {question.explanation && (
                                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', background: 'var(--bg-tertiary)', padding: '0.5rem', borderRadius: '4px' }}>
                                  <strong>Açıklama:</strong> {question.explanation}
                                </p>
                              )}
                            </div>

                            {/* Image previews */}
                            {(question.image_url || question.explanation_image_url) && (
                              <div style={{ flex: 1, minWidth: '150px', display: 'flex', flexDirection: 'column', gap: '0.75rem', borderLeft: '1px solid var(--border-primary)', paddingLeft: '1.25rem' }}>
                                {question.image_url && (
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                                    <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Soru Görseli:</span>
                                    <img src={question.image_url} alt="Soru Görseli" style={{ maxWidth: '100%', maxHeight: '110px', borderRadius: 'var(--radius-sm)', objectFit: 'contain', background: '#0a0a0a', padding: '4px', border: '1px solid var(--border-primary)' }} />
                                  </div>
                                )}
                                {question.explanation_image_url && (
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                                    <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Açıklama Görseli:</span>
                                    <img src={question.explanation_image_url} alt="Açıklama Görseli" style={{ maxWidth: '100%', maxHeight: '80px', borderRadius: 'var(--radius-sm)', objectFit: 'contain', background: '#0a0a0a', padding: '4px', border: '1px solid var(--border-primary)' }} />
                                  </div>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Quick Actions */}
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', justifyContent: 'center' }}>
                            <button 
                              onClick={() => { setEditingQuestion(question); setShowQuestionModal(true); }}
                              className="btn btn-secondary" 
                              style={{ padding: '0.5rem' }}
                              title="Soruyu Düzenle"
                            >
                              <Edit2 size={14} />
                            </button>
                            <button 
                              onClick={() => handleRemoveQuestionFromExam(question.id)}
                              className="btn btn-secondary" 
                              style={{ padding: '0.5rem', color: 'var(--color-warning)' }}
                              title="Sınavdan Çıkar"
                            >
                              <X size={14} />
                            </button>
                            <button 
                              onClick={() => handleDeleteQuestionGlobally(question.id)}
                              className="btn btn-secondary" 
                              style={{ padding: '0.5rem', color: 'var(--color-danger)' }}
                              title="Veritabanından Kalıcı Olarak Sil"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {activeTab === 'pool' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
              <div>
                <h2 style={{ fontSize: '1.75rem', fontWeight: 700 }}>Soru Havuzu</h2>
                <p style={{ color: 'var(--text-secondary)' }}>Uygulamadaki tüm soruları görün, düzenleyin veya yeni küresel sorular ekleyin.</p>
              </div>
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <label className="btn btn-secondary" style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
                  <Upload size={18} /> JSON İle Çoklu Ekle
                  <input 
                    type="file" 
                    accept=".json" 
                    style={{ display: 'none' }} 
                    onChange={handleImportPoolQuestionsJson} 
                  />
                </label>
                <button 
                  onClick={() => { 
                    setTargetExamIdForNewQuestion(null); 

                    setEditingQuestion({ 
                      options: ['', '', '', ''], 
                      correct_option: 0, 
                      difficulty: 'medium', 
                      category: 'trafik',
                      media_type: 'none',
                      explanation_image_url: null
                    }); 
                    setShowQuestionModal(true); 
                  }}
                  className="btn btn-primary"
                >
                  <Plus size={18} /> Yeni Soru Yarat
                </button>
              </div>
            </div>

            {/* Pool Quick Summary Strip */}
            <div className="exam-breakdown-strip" style={{ marginBottom: '1rem' }}>
              <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Havuz Özeti:</span>
              <span className="badge badge-violet">Toplam: {poolStats.total.toLocaleString('tr-TR')}</span>
              <span className="badge badge-cyan">Görselli: {poolStats.withImage.toLocaleString('tr-TR')}</span>
              <button
                type="button"
                className="badge badge-warning"
                style={{ cursor: 'pointer' }}
                onClick={() => setPoolQualityFilter(poolQualityFilter === 'missing_explanation' ? 'all' : 'missing_explanation')}
                title="Açıklaması eksik soruları filtrele"
              >
                Açıklamasız: {poolStats.missingExplanation.toLocaleString('tr-TR')}
              </button>
              <button
                type="button"
                className="badge badge-danger"
                style={{ cursor: 'pointer' }}
                onClick={() => setPoolExamFilter(poolExamFilter === 'no_exam' ? 'all' : 'no_exam')}
                title="Sınava bağlı olmayan soruları filtrele"
              >
                Sınavsız: {poolStats.unassigned.toLocaleString('tr-TR')}
              </button>
              <span style={{ marginLeft: 'auto', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                Filtrelenen: <strong style={{ color: 'var(--text-primary)' }}>{filteredPoolQuestions.length.toLocaleString('tr-TR')}</strong>
              </span>
            </div>

            {/* Filter and Search Bar */}
            <div className="glass-panel" style={{ padding: '1rem', display: 'flex', gap: '0.75rem', marginBottom: '1.25rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <div style={{ position: 'relative', flex: '1 1 240px' }}>
                <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input 
                  type="text" 
                  value={poolSearch} 
                  onChange={(e) => setPoolSearch(e.target.value)} 
                  placeholder="Soru metninde veya açıklamasında ara..." 
                  className="form-input" 
                  style={{ width: '100%', paddingLeft: '2.5rem' }} 
                />
              </div>
              <select 
                value={poolCategory} 
                onChange={(e) => setPoolCategory(e.target.value)} 
                className="form-select"
                style={{ minWidth: '175px' }}
              >
                <option value="All">Tüm Kategoriler</option>
                <option value="trafik">Trafik ve Çevre</option>
                <option value="ilkyardim">İlk Yardım</option>
                <option value="motor">Araç Tekniği (Motor)</option>
                <option value="adap">Trafik Adabı</option>
              </select>
              <select
                value={poolDifficulty}
                onChange={(e) => setPoolDifficulty(e.target.value as any)}
                className="form-select"
                style={{ minWidth: '140px' }}
              >
                <option value="all">Tüm Zorluklar</option>
                <option value="easy">Kolay</option>
                <option value="medium">Orta</option>
                <option value="hard">Zor</option>
              </select>
              <select
                value={poolQualityFilter}
                onChange={(e) => setPoolQualityFilter(e.target.value as any)}
                className="form-select"
                style={{ minWidth: '185px' }}
              >
                <option value="all">Kalite / Medya: Tümü</option>
                <option value="with_image">Sadece Görselli</option>
                <option value="no_image">Sadece Görselsiz</option>
                <option value="missing_explanation">Açıklaması Eksik</option>
              </select>
              <select 
                value={poolExamFilter} 
                onChange={(e) => setPoolExamFilter(e.target.value as any)} 
                className="form-select"
                style={{ minWidth: '185px' }}
              >
                <option value="all">Tüm Sorular (Havuz)</option>
                <option value="no_exam">Sınavda Olmayanlar</option>
                <option value="has_exam">Sınavda Olanlar</option>
              </select>
            </div>

            {/* Questions Grid (Paginated) */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {loading ? (
                <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}><Loader2 className="spinner" /></div>
              ) : paginatedPoolQuestions.length === 0 ? (
                <div className="glass-panel" style={{ padding: '4rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                  Arama kriterlerinize uygun soru bulunamadı.
                </div>
              ) : (
                paginatedPoolQuestions.map((question) => (
                  <div key={question.id} className="glass-panel" style={{ padding: '1.25rem', display: 'flex', gap: '1rem' }}>
                    <div style={{ flex: 1, display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }}>
                      <div style={{ flex: 3, minWidth: '300px' }}>
                        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                          <span className="badge badge-cyan">{getCategoryLabel(question.category, exams)}</span>
                          <span className={`badge ${
                            question.difficulty === 'easy' ? 'badge-success' : 
                            question.difficulty === 'medium' ? 'badge-warning' : 'badge-danger'
                          }`}>
                            {question.difficulty === 'easy' ? 'Kolay' : question.difficulty === 'medium' ? 'Orta' : 'Zor'}
                          </span>
                          {(!question.explanation || !question.explanation.trim()) && (
                            <span className="badge badge-warning">Açıklama Yok</span>
                          )}
                          
                          {/* Exam associations list */}
                          {question.exams && question.exams.length > 0 ? (
                            question.exams.map((e) => (
                              <span key={e.id} className="badge badge-violet" style={{ background: 'rgba(99, 102, 241, 0.15)', border: '1px solid rgba(99, 102, 241, 0.3)', textTransform: 'none', color: 'var(--color-primary-light)' }}>
                                Sınav: {e.title}
                              </span>
                            ))
                          ) : (
                            <span className="badge badge-danger" style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', textTransform: 'none' }}>
                              Sınavda Değil
                            </span>
                          )}
                        </div>
                        <p style={{ fontSize: '0.95rem', fontWeight: 500, marginBottom: '0.75rem' }}>{question.content}</p>
                        
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.5rem' }}>
                          {question.options.map((opt, optIdx) => {
                            const isCorrect = optIdx === question.correct_option;
                            return (
                              <div 
                                key={optIdx} 
                                style={{ 
                                  padding: '0.4rem 0.6rem', 
                                  background: isCorrect ? 'rgba(16, 185, 129, 0.1)' : 'rgba(0,0,0,0.1)', 
                                  border: `1px solid ${isCorrect ? 'var(--color-success)' : 'var(--border-primary)'}`,
                                  borderRadius: '4px',
                                  fontSize: '0.8rem',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '0.4rem'
                                }}
                              >
                                <span style={{ fontWeight: 700, color: isCorrect ? 'var(--color-success)' : 'var(--text-secondary)' }}>
                                  {['A', 'B', 'C', 'D'][optIdx]}:
                                </span>
                                <span style={{ textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>{opt}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Image previews */}
                      {(question.image_url || question.explanation_image_url) && (
                        <div style={{ flex: 1, minWidth: '150px', display: 'flex', flexDirection: 'column', gap: '0.75rem', borderLeft: '1px solid var(--border-primary)', paddingLeft: '1.25rem' }}>
                          {question.image_url && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                              <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Soru Görseli:</span>
                              <img src={question.image_url} alt="Soru Görseli" style={{ maxWidth: '100%', maxHeight: '100px', borderRadius: 'var(--radius-sm)', objectFit: 'contain', background: '#0a0a0a', padding: '4px', border: '1px solid var(--border-primary)' }} />
                            </div>
                          )}
                          {question.explanation_image_url && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                              <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Açıklama Görseli:</span>
                              <img src={question.explanation_image_url} alt="Açıklama Görseli" style={{ maxWidth: '100%', maxHeight: '70px', borderRadius: 'var(--radius-sm)', objectFit: 'contain', background: '#0a0a0a', padding: '4px', border: '1px solid var(--border-primary)' }} />
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                      <button 
                        onClick={() => { setEditingQuestion(question); setShowQuestionModal(true); }}
                        className="btn btn-secondary" 
                        style={{ padding: '0.5rem' }}
                        title="Düzenle"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button 
                        onClick={() => handleDeleteQuestionGlobally(question.id)}
                        className="btn btn-secondary" 
                        style={{ padding: '0.5rem', color: 'var(--color-danger)' }}
                        title="Kalıcı Olarak Sil"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Pool Pagination */}
            {filteredPoolQuestions.length > POOL_PAGE_SIZE && (
              <div className="pagination-bar">
                <span>
                  Toplam <strong>{filteredPoolQuestions.length.toLocaleString('tr-TR')}</strong> sorudan{' '}
                  <strong>{(poolPage - 1) * POOL_PAGE_SIZE + 1}–{Math.min(poolPage * POOL_PAGE_SIZE, filteredPoolQuestions.length)}</strong> arası gösteriliyor
                </span>
                <div className="pagination-controls">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ padding: '0.4rem 0.75rem' }}
                    disabled={poolPage <= 1}
                    onClick={() => setPoolPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft size={15} /> Önceki
                  </button>
                  <span style={{ padding: '0 0.5rem', fontWeight: 600 }}>
                    {poolPage} / {poolTotalPages}
                  </span>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ padding: '0.4rem 0.75rem' }}
                    disabled={poolPage >= poolTotalPages}
                    onClick={() => setPoolPage((p) => Math.min(poolTotalPages, p + 1))}
                  >
                    Sonraki <ChevronRight size={15} />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'analytics' && (
          <section className="dashboard-page">
            <header className="dashboard-header">
              <div>
                <div className="dashboard-eyebrow"><Activity size={15} /> Canlı operasyon görünümü</div>
                <h2>Ürün ve Kullanıcı Dashboard'u</h2>
                <p>Kullanıcı aktivitesi, öğrenme performansı ve dönüşüm sinyallerini tek ekrandan izleyin.</p>
                {analyticsLastUpdated && (
                  <span className="last-updated">
                    Son güncelleme: {analyticsLastUpdated.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                )}
              </div>
              <div className="dashboard-actions">
                <div className="range-selector" aria-label="Analiz zaman aralığı">
                  {([7, 30, 90] as AnalyticsRange[]).map(range => (
                    <button
                      key={range}
                      onClick={() => setAnalyticsRange(range)}
                      className={'range-button ' + (analyticsRange === range ? 'range-button-active' : '')}
                    >
                      {range} gün
                    </button>
                  ))}
                </div>
                <button
                  onClick={loadAnalyticsData}
                  disabled={analyticsLoading}
                  className="btn btn-secondary refresh-button"
                >
                  {analyticsLoading
                    ? <Loader2 className="spinner" style={{ width: '16px', height: '16px' }} />
                    : <RefreshCw size={16} />}
                  Yenile
                </button>
                <button
                  onClick={handleExportAnalyticsJson}
                  className="btn btn-primary"
                  title="Yapay zekaya (ChatGPT, Gemini vb.) analiz ettirmek için JSON formatında rapor indir"
                >
                  <Download size={16} style={{ marginRight: '6px' }} />
                  JSON Raporu Al
                </button>
              </div>
            </header>

            {!isUsingServiceRole && (
              <div className="analytics-warning">
                <ShieldAlert size={20} />
                <div>
                  <strong>Kısıtlı görünüm</strong>
                  <p>Anon anahtar RLS nedeniyle kullanıcı ve aktivite verilerini boş gösterebilir. Tam dashboard için Ayarlar bölümünde yönetici yetkisi gerekir.</p>
                </div>
              </div>
            )}

            {analyticsWarnings.length > 0 && (
              <div className="data-source-warning">
                <AlertCircle size={19} />
                <div>
                  <strong>Bazı analiz kaynakları kullanılamıyor</strong>
                  <p>{analyticsWarnings.join(' · ')}</p>
                </div>
              </div>
            )}

            {analyticsLoading ? (
              <div className="dashboard-loading">
                <Loader2 className="spinner" />
                <p>Dashboard verileri hazırlanıyor...</p>
              </div>
            ) : (
              <>
                <div className="metric-grid">
                  <MetricCard
                    label="Toplam kullanıcı"
                    value={formatCompactNumber(kpis.totalUsers)}
                    detail={'Bu dönemde +' + formatCompactNumber(kpis.newUsers) + ' yeni kayıt'}
                    trend={kpis.userGrowth}
                    icon={Users}
                    tone="violet"
                  />
                  <MetricCard
                    label="Aktif kullanıcı"
                    value={formatCompactNumber(kpis.activeUsers)}
                    detail={'Son 24 saatte ' + formatCompactNumber(kpis.activeToday) + ' kullanıcı'}
                    trend={kpis.activeGrowth}
                    icon={Activity}
                    tone="cyan"
                  />
                  <MetricCard
                    label="Tamamlanan quiz"
                    value={formatCompactNumber(kpis.completedQuizzes)}
                    detail={'Seçili ' + analyticsRange + ' günlük dönem'}
                    trend={kpis.quizGrowth}
                    icon={Target}
                    tone="green"
                  />
                  <MetricCard
                    label="Ortalama skor"
                    value={'%' + kpis.avgScore}
                    detail={'Geçme oranı %' + kpis.passRate}
                    trend={kpis.scoreDelta}
                    icon={Award}
                    tone="amber"
                  />
                  <MetricCard
                    label="Cevap doğruluğu"
                    value={'%' + kpis.avgAccuracy}
                    detail={formatCompactNumber(kpis.totalSolved) + ' güncel cevap kaydı'}
                    icon={Gauge}
                    tone="blue"
                  />
                  <MetricCard
                    label="Terk oranı"
                    value={'%' + kpis.abandonmentRate}
                    detail={'Ort. süre ' + formatDuration(kpis.avgDuration)}
                    icon={Clock3}
                    tone="rose"
                  />
                </div>

                <div className="dashboard-grid dashboard-grid-activity">
                  <article className="dashboard-panel activity-panel">
                    <div className="panel-header">
                      <div>
                        <span className="panel-kicker">Zaman serisi</span>
                        <h3>Aktivite ve quiz hacmi</h3>
                      </div>
                      <div className="chart-legend">
                        <span><i className="legend-active"></i> Aktif kullanıcı</span>
                        <span><i className="legend-quiz"></i> Quiz</span>
                      </div>
                    </div>
                    {activitySeries.length === 0 ? (
                      <div className="dashboard-empty">Bu dönem için aktivite verisi bulunamadı.</div>
                    ) : (
                      <div className="activity-chart-container" role="img" aria-label="Aktif kullanıcı ve quiz zaman serisi">
                        <svg className="activity-chart-svg" viewBox="0 0 100 100" preserveAspectRatio="none">
                          <defs>
                            <linearGradient id="grad-active" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.5" />
                              <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
                            </linearGradient>
                            <linearGradient id="grad-quiz" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#a78bfa" stopOpacity="0.5" />
                              <stop offset="100%" stopColor="#a78bfa" stopOpacity="0" />
                            </linearGradient>
                          </defs>
                          {(() => {
                            const maxValue = Math.max(1, ...activitySeries.flatMap(item => [item.activeUsers, item.quizzes]));
                            const getPoints = (key: 'activeUsers' | 'quizzes') => {
                              if (activitySeries.length === 1) return `0,${100 - (activitySeries[0][key] / maxValue) * 100} 100,${100 - (activitySeries[0][key] / maxValue) * 100}`;
                              return activitySeries.map((p, i) => {
                                const x = (i / (activitySeries.length - 1)) * 100;
                                const y = 100 - (p[key] / maxValue) * 100;
                                return `${x},${y}`;
                              }).join(' ');
                            };
                            
                            const activePoints = getPoints('activeUsers');
                            const quizPoints = getPoints('quizzes');
                            
                            return (
                              <>
                                <polygon points={`0,100 ${activePoints} 100,100`} fill="url(#grad-active)" />
                                <polyline points={activePoints} fill="none" stroke="#22d3ee" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" />
                                
                                <polygon points={`0,100 ${quizPoints} 100,100`} fill="url(#grad-quiz)" />
                                <polyline points={quizPoints} fill="none" stroke="#a78bfa" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" />
                                
                                {activitySeries.map((p, i) => {
                                  const x = activitySeries.length === 1 ? 50 : (i / (activitySeries.length - 1)) * 100;
                                  const yActive = 100 - (p.activeUsers / maxValue) * 100;
                                  const yQuiz = 100 - (p.quizzes / maxValue) * 100;
                                  return (
                                    <g key={p.key} className="activity-data-point">
                                      <circle cx={x} cy={yActive} r="1.5" fill="#22d3ee" />
                                      <text x={x} y={yActive - 3} className="activity-data-label active-users-label" textAnchor="middle">{p.activeUsers}</text>
                                      
                                      <circle cx={x} cy={yQuiz} r="1.5" fill="#a78bfa" />
                                      <text x={x} y={yQuiz > yActive ? yQuiz + 5 : yQuiz - 3} className="activity-data-label quiz-label" textAnchor="middle">{p.quizzes}</text>
                                    </g>
                                  );
                                })}
                              </>
                            );
                          })()}
                        </svg>
                        
                        <div className="activity-chart-labels">
                          {activitySeries.map((point) => (
                            <div key={point.key} className="activity-label-wrapper" title={point.label + ': ' + point.activeUsers + ' aktif, ' + point.quizzes + ' quiz'}>
                              <span className="activity-label">{point.label}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </article>

                  <article className="dashboard-panel health-panel">
                    <div className="panel-header">
                      <div>
                        <span className="panel-kicker">Dönem özeti</span>
                        <h3>Ürün sağlığı</h3>
                      </div>
                      <Gauge size={20} color="var(--color-secondary)" />
                    </div>
                    <div className="health-score">
                      <div className="health-ring" style={{ '--health-value': Math.max(0, Math.min(100, kpis.avgScore)) } as React.CSSProperties}>
                        <span>{kpis.avgScore}</span>
                        <small>/100</small>
                      </div>
                      <div>
                        <strong>{kpis.avgScore >= 70 ? 'Sağlıklı performans' : kpis.avgScore > 0 ? 'Gelişim alanı var' : 'Veri bekleniyor'}</strong>
                        <p>Quiz sonuçlarının ağırlıksız ortalama skoru.</p>
                      </div>
                    </div>
                    <div className="health-list">
                      <div><span>Geçme oranı</span><strong className="text-success">%{kpis.passRate}</strong></div>
                      <div><span>Terk oranı</span><strong className="text-danger">%{kpis.abandonmentRate}</strong></div>
                      <div><span>Ort. tamamlama</span><strong>{formatDuration(kpis.avgDuration)}</strong></div>
                      <div><span>Günlük aktif</span><strong>{formatCompactNumber(kpis.activeToday)}</strong></div>
                    </div>
                  </article>
                </div>

                <div className="dashboard-grid dashboard-grid-equal">
                  <article className="dashboard-panel">
                    <div className="panel-header">
                      <div>
                        <span className="panel-kicker">Öğrenme kalitesi</span>
                        <h3>Kategori performansı</h3>
                      </div>
                      <Target size={20} color="var(--color-success)" />
                    </div>
                    {categoryPerformance.length === 0 ? (
                      <div className="dashboard-empty">Bu dönemde tamamlanan quiz bulunamadı.</div>
                    ) : (
                      <div className="category-table">
                        <div className="category-row category-row-head">
                          <span>Kategori</span><span>Quiz</span><span>Ort. skor</span><span>Geçme</span>
                        </div>
                        {categoryPerformance.map(category => (
                          <div className="category-row" key={category.category}>
                            <div>
                              <strong>{getCategoryLabel(category.category, exams)}</strong>
                              <small>{formatDuration(category.avgDuration)} ortalama</small>
                            </div>
                            <span>{formatCompactNumber(category.attempts)}</span>
                            <span className="score-cell">
                              <i style={{ width: Math.min(100, category.avgScore) + '%' }}></i>
                              %{category.avgScore}
                            </span>
                            <span className={category.passRate >= 70 ? 'text-success' : 'text-warning'}>%{category.passRate}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </article>

                  <article className="dashboard-panel">
                    <div className="panel-header">
                      <div>
                        <span className="panel-kicker">Kullanıcı yolculuğu</span>
                        <h3>Etkileşim hunisi</h3>
                      </div>
                      <MousePointerClick size={20} color="var(--color-primary-light)" />
                    </div>
                    {funnelStats.every(step => step.value === 0) ? (
                      <div className="dashboard-empty">Bu dönem için funnel eventi bulunamadı.</div>
                    ) : (
                      <div className="funnel-list">
                        {funnelStats.map((step, index) => (
                          <div className="funnel-step" key={step.label}>
                            <div className="funnel-copy">
                              <span><b>{index + 1}</b>{step.label}</span>
                              <strong>{formatCompactNumber(step.value)} <small>%{step.conversion}</small></strong>
                            </div>
                            <div className="funnel-track">
                              <i style={{ width: Math.max(3, step.conversion) + '%' }}></i>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </article>
                </div>

                <div className="dashboard-grid dashboard-grid-three">
                  <article className="dashboard-panel compact-panel">
                    <div className="panel-header">
                      <div>
                        <span className="panel-kicker">İçerik keşfi</span>
                        <h3>En çok ziyaret edilen ekranlar</h3>
                      </div>
                      <BarChart2 size={19} />
                    </div>
                    {telemetry.topScreens.length === 0 ? (
                      <div className="dashboard-empty">Ekran görüntüleme verisi yok.</div>
                    ) : (
                      <div className="rank-list">
                        {telemetry.topScreens.map((screen, index) => {
                          const maxViews = Math.max(1, ...telemetry.topScreens.map(item => item.count));
                          return (
                            <div className="rank-item" key={screen.screen}>
                              <span className="rank-number">{index + 1}</span>
                              <div>
                                <div><strong>{screen.screen}</strong><span>{formatCompactNumber(screen.count)}</span></div>
                                <i><b style={{ width: Math.round((screen.count / maxViews) * 100) + '%' }}></b></i>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </article>

                  <article className="dashboard-panel compact-panel">
                    <div className="panel-header">
                      <div>
                        <span className="panel-kicker">Quiz davranışı</span>
                        <h3>Quiz türü dağılımı</h3>
                      </div>
                      <CalendarRange size={19} />
                    </div>
                    {quizTypeStats.length === 0 ? (
                      <div className="dashboard-empty">Quiz türü verisi yok.</div>
                    ) : (
                      <div className="distribution-list">
                        {quizTypeStats.map(item => (
                          <div key={item.type}>
                            <div><strong>{getCategoryLabel(item.type, exams)}</strong><span>{item.count} · %{item.share}</span></div>
                            <i><b style={{ width: item.share + '%' }}></b></i>
                          </div>
                        ))}
                      </div>
                    )}
                  </article>

                  <article className="dashboard-panel compact-panel">
                    <div className="panel-header">
                      <div>
                        <span className="panel-kicker">Kullanıcı profili</span>
                        <h3>Ehliyet hedefi</h3>
                      </div>
                      <UserCheck size={19} />
                    </div>
                    {telemetry.licenseStats.length === 0 ? (
                      <div className="dashboard-empty">Profil hedefi verisi yok.</div>
                    ) : (
                      <div className="distribution-list">
                        {telemetry.licenseStats.map(item => {
                          const maxLicense = Math.max(1, ...telemetry.licenseStats.map(entry => entry.count));
                          return (
                            <div key={item.license}>
                              <div><strong>Sınıf {item.license}</strong><span>{item.count} kullanıcı</span></div>
                              <i><b style={{ width: Math.round((item.count / maxLicense) * 100) + '%' }}></b></i>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </article>
                </div>

                <div className="dashboard-grid dashboard-grid-users">
                  <article className="dashboard-panel user-directory">
                    <div className="panel-header">
                      <div>
                        <span className="panel-kicker">Kullanıcı dizini</span>
                        <h3>Aktivite ve başarı durumu</h3>
                      </div>
                      <span className="panel-count">{userStatsList.length} kullanıcı</span>
                    </div>
                    <div className="table-scroll">
                      <table className="analytics-table">
                        <thead>
                          <tr>
                            <th>Kullanıcı</th>
                            <th>Durum</th>
                            <th>Son aktivite</th>
                            <th className="align-center">Cevap</th>
                            <th className="align-center">Doğruluk</th>
                          </tr>
                        </thead>
                        <tbody>
                          {userStatsList.length === 0 ? (
                            <tr><td colSpan={5}><div className="dashboard-empty">Kullanıcı verisi bulunamadı.</div></td></tr>
                          ) : userStatsList.slice(0, 100).map(user => (
                            <tr key={user.id}>
                              <td>
                                <div className="user-cell">
                                  <span className="user-avatar">{user.name.slice(0, 1).toUpperCase()}</span>
                                  <div><strong>{user.name}</strong><small>{user.email}</small></div>
                                </div>
                              </td>
                              <td>
                                <span className={'presence ' + (user.isOnline ? 'presence-online' : '')}>
                                  <i></i>{user.isOnline ? 'Çevrimiçi' : 'Çevrimdışı'}
                                </span>
                              </td>
                              <td>{getTimeAgo(user.lastActivity)}</td>
                              <td className="align-center"><strong>{formatCompactNumber(user.solvedCount)}</strong></td>
                              <td className="align-center">
                                <span className={'badge ' + (user.accuracy >= 70 ? 'badge-success' : user.accuracy >= 40 ? 'badge-warning' : 'badge-danger')}>
                                  %{user.accuracy}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {userStatsList.length > 100 && (
                      <p className="table-note">Performans için ilk 100 kullanıcı gösteriliyor; KPI hesapları tüm kullanıcıları kapsar.</p>
                    )}
                  </article>

                  <div className="dashboard-side-stack">
                    <article className="dashboard-panel compact-panel">
                      <div className="panel-header">
                        <div>
                          <span className="panel-kicker">İçerik sinyali</span>
                          <h3>En çok yanlış yapılanlar</h3>
                        </div>
                        <AlertCircle size={19} color="var(--color-danger)" />
                      </div>
                      <div className="insight-list">
                        {hardestQuestionsList.length === 0 ? (
                          <div className="dashboard-empty">Yeterli cevap verisi yok.</div>
                        ) : hardestQuestionsList.slice(0, 6).map(question => (
                          <div className="insight-item" key={question.id}>
                            <p>{question.content}</p>
                            <div>
                              <span className="badge badge-cyan">{getCategoryLabel(question.category, exams)}</span>
                              <strong>%{question.errorRate} hata · {question.totalAttempts} cevap</strong>
                            </div>
                          </div>
                        ))}
                      </div>
                    </article>

                    <article className="dashboard-panel compact-panel">
                      <div className="panel-header">
                        <div>
                          <span className="panel-kicker">Canlı akış</span>
                          <h3>Son cevaplar</h3>
                        </div>
                        <Activity size={19} color="var(--color-success)" />
                      </div>
                      <div className="live-feed">
                        {recentSolvedFeed.length === 0 ? (
                          <div className="dashboard-empty">Henüz aktivite yok.</div>
                        ) : recentSolvedFeed.slice(0, 10).map(feed => (
                          <div className="feed-item" key={feed.id}>
                            <i className={feed.isCorrect ? 'feed-success' : 'feed-danger'}></i>
                            <div>
                              <div><strong>{feed.userName}</strong><span>{getTimeAgo(feed.solvedAt)}</span></div>
                              <p>{feed.questionContent}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </article>
                  </div>
                </div>
              </>
            )}
          </section>
        )}
        {activeTab === 'reported' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem' }}>
              <div>
                <h2 style={{ fontSize: '1.75rem', fontWeight: 700 }}>Raporlanan Sorular</h2>
                <p style={{ color: 'var(--text-secondary)' }}>Kullanıcılar tarafından bildirilen sorunlu soruları inceleyin, düzenleyin ve kullanıcıya haber verin.</p>
              </div>
              <div style={{ display: 'flex', gap: '0.65rem', alignItems: 'center', flexWrap: 'wrap' }}>
                <span className="badge badge-warning">Bekleyen: {reportSummary.pending}</span>
                <span className="badge badge-success">Çözülen: {reportSummary.resolved}</span>
                <span className="badge badge-danger">Yoksayılan: {reportSummary.dismissed}</span>
                <select 
                  value={reportFilterStatus} 
                  onChange={(e) => setReportFilterStatus(e.target.value as any)}
                  className="form-select"
                  style={{ minWidth: '180px' }}
                >
                  <option value="all">Tüm Durumlar ({reportedQuestions.length})</option>
                  <option value="pending">Bekleyen Raporlar ({reportSummary.pending})</option>
                  <option value="resolved">Çözülen Raporlar ({reportSummary.resolved})</option>
                  <option value="dismissed">Yoksayılan Raporlar ({reportSummary.dismissed})</option>
                </select>
              </div>
            </div>

            {loading ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}><Loader2 className="spinner" /></div>
            ) : filteredReports.length === 0 ? (
              <div className="glass-panel" style={{ padding: '4rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                <Check size={48} style={{ margin: '0 auto 1rem', display: 'block', color: 'var(--color-success)' }} />
                Raporlanmış soru bulunamadı.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                {filteredReports.map((report) => (
                  <div key={report.id} className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid var(--border-primary)', paddingBottom: '0.75rem' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                        <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                          Raporlayan: <strong style={{ color: 'var(--text-primary)' }}>{report.profiles?.full_name || 'Bilinmeyen Kullanıcı'}</strong> (ID: {report.user_id})
                        </span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          Raporlanma Tarihi: <strong style={{ color: 'var(--text-primary)' }}>{formatDateTime(report.created_at)}</strong> ({getTimeAgo(report.created_at)})
                        </span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', flexWrap: 'wrap', marginTop: '0.15rem' }}>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Bulunduğu Sınav(lar):</span>
                          {report.exams && report.exams.length > 0 ? (
                            report.exams.map((e) => (
                              <span key={e.id} className="badge badge-violet" style={{ fontSize: '0.65rem', padding: '0.1rem 0.4rem', textTransform: 'none' }}>
                                {e.title}
                              </span>
                            ))
                          ) : (
                            <span style={{ fontStyle: 'italic', color: 'var(--text-muted)', fontSize: '0.7rem' }}>Sınav bağlantısı yok (Sadece Soru Havuzunda)</span>
                          )}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                        <span className={`badge ${
                          report.status === 'pending' ? 'badge-warning' : 
                          report.status === 'resolved' ? 'badge-success' : 'badge-danger'
                        }`}>
                          {report.status === 'pending' ? 'Bekliyor' : 
                           report.status === 'resolved' ? 'Çözüldü' : 'Yoksayıldı'}
                        </span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }}>
                      <div style={{ flex: 1, minWidth: '300px' }}>
                        <div style={{ marginBottom: '1rem' }}>
                          <span style={{ fontSize: '0.75rem', color: 'var(--color-secondary)', fontWeight: 600, display: 'block', textTransform: 'uppercase', marginBottom: '0.25rem' }}>Rapor Gerekçesi</span>
                          <p style={{ fontSize: '0.95rem', fontStyle: 'italic', color: 'var(--text-primary)', background: 'rgba(0,0,0,0.2)', padding: '0.75rem 1rem', borderRadius: '6px', borderLeft: '3px solid var(--color-secondary)' }}>
                            "{report.reason}"
                          </p>
                        </div>

                        {(() => {
                          const question = report.questions;
                          if (!question) {
                            return (
                              <div style={{ color: 'var(--color-danger)', fontSize: '0.9rem', fontStyle: 'italic' }}>
                                İlişkili soru veritabanından silinmiş.
                              </div>
                            );
                          }
                          return (
                            <div>
                              <span style={{ fontSize: '0.75rem', color: 'var(--color-primary-light)', fontWeight: 600, display: 'block', textTransform: 'uppercase', marginBottom: '0.5rem' }}>Soru Detayı</span>
                              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
                                <span className="badge badge-violet">{question.category}</span>
                                <span className="badge badge-secondary" style={{ textTransform: 'uppercase' }}>{question.difficulty}</span>
                                <span className={`badge ${question.is_active ? 'badge-success' : 'badge-danger'}`}>
                                  {question.is_active ? 'Soru Aktif' : 'Soru Pasif'}
                                </span>
                              </div>
                              <h4 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '1rem', lineHeight: '1.4' }}>{question.content}</h4>
                              
                              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '0.75rem', marginBottom: '1rem' }}>
                                {question.options.map((opt, optIdx) => {
                                  const isCorrect = optIdx === question.correct_option;
                                  return (
                                    <div 
                                      key={optIdx} 
                                      style={{ 
                                        padding: '0.75rem', 
                                        borderRadius: '8px', 
                                        background: isCorrect ? 'rgba(16, 185, 129, 0.1)' : 'rgba(0,0,0,0.1)', 
                                        border: `1px solid ${isCorrect ? 'var(--color-success)' : 'var(--border-primary)'}`,
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '0.5rem',
                                        fontSize: '0.85rem'
                                      }}
                                    >
                                      <span style={{ fontWeight: 700, color: isCorrect ? 'var(--color-success)' : 'var(--text-secondary)' }}>
                                        {['A', 'B', 'C', 'D', 'E'][optIdx] || optIdx + 1}:
                                      </span>
                                      <span style={{ color: isCorrect ? 'var(--text-primary)' : 'var(--text-secondary)' }}>{opt}</span>
                                      {isCorrect && <Check size={14} color="var(--color-success)" style={{ marginLeft: 'auto' }} />}
                                    </div>
                                  );
                                })}
                              </div>

                              {question.explanation && (
                                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '0.75rem', borderRadius: '6px', fontSize: '0.85rem', border: '1px dashed var(--border-primary)' }}>
                                  <strong style={{ color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>Açıklama:</strong>
                                  <p style={{ color: 'var(--text-secondary)', margin: 0 }}>{question.explanation}</p>
                                </div>
                              )}
                            </div>
                          );
                        })()}
                      </div>

                      {report.questions && report.questions.image_url && (
                        <div style={{ width: '200px', flexShrink: 0 }}>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.5rem' }}>Soru Görseli</span>
                          <img 
                            src={report.questions.image_url} 
                            alt="Soru" 
                            style={{ width: '100%', height: 'auto', borderRadius: '8px', border: '1px solid var(--border-primary)' }} 
                          />
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: '0.65rem', marginTop: '1rem', borderTop: '1px solid var(--border-primary)', paddingTop: '1rem', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                      {report.user_id && (
                        <button
                          type="button"
                          onClick={() =>
                            openNotificationForUser({
                              userId: report.user_id,
                              title: 'Geri Bildirimin İçin Teşekkürler! ✅',
                              body: 'Bildirdiğin soruyu inceledik ve gerekli güncellemeyi yaptık. Ehliyet Hocam\'ı geliştirmemize katkı sağladığın için teşekkür ederiz!',
                              type: 'success',
                              route: '',
                            })
                          }
                          className="btn btn-secondary"
                          style={{ color: 'var(--color-secondary)', marginRight: 'auto' }}
                        >
                          <Send size={14} /> Kullanıcıya Bildir
                        </button>
                      )}
                      {report.questions && (
                        <button 
                          onClick={() => {
                            setEditingQuestion(report.questions);
                            setShowQuestionModal(true);
                          }}
                          className="btn btn-secondary"
                        >
                          <Edit2 size={14} /> Soruyu Düzenle
                        </button>
                      )}
                      
                      {report.status !== 'resolved' && (
                        <button 
                          onClick={() => handleUpdateReportStatus(report.id, 'resolved')}
                          className="btn btn-secondary"
                          style={{ color: 'var(--color-success)' }}
                        >
                          <Check size={14} /> Çözüldü
                        </button>
                      )}

                      {report.status !== 'dismissed' && (
                        <button 
                          onClick={() => handleUpdateReportStatus(report.id, 'dismissed')}
                          className="btn btn-secondary"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          <X size={14} /> Yoksay
                        </button>
                      )}

                      <button 
                        onClick={() => handleDeleteReport(report.id)}
                        className="btn btn-secondary"
                        style={{ color: 'var(--color-danger)' }}
                        title="Raporu Sil"
                      >
                        <Trash2 size={14} /> Raporu Sil
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'notifications' && (
          <NotificationsManager
            exams={exams}
            triggerAlert={triggerAlert}
            onGoToSettings={() => setActiveTab('settings')}
            presetDraft={notificationPreset}
            onConsumePreset={() => setNotificationPreset(null)}
          />
        )}
        {activeTab === 'settings' && (
          <div style={{ maxWidth: '680px', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div>
              <span className="dashboard-eyebrow"><Settings size={14} /> Sistem & Bağlantı</span>
              <h2 style={{ fontSize: '1.75rem', fontWeight: 700, marginTop: '0.3rem', marginBottom: '0.4rem' }}>Veritabanı Ayarları</h2>
              <p style={{ color: 'var(--text-secondary)' }}>
                Düzenleme, bildirim gönderimi ve kullanıcı yönetimi için Supabase Service Role Key gerekir.
                Ayarlar yalnızca bu tarayıcının yerel depolama alanında (<code>localStorage</code>) saklanır.
              </p>
            </div>

            <form onSubmit={handleSaveSettings} className="glass-panel" style={{ padding: '1.75rem' }}>
              <div className="form-group">
                <label className="form-label">Supabase Project URL</label>
                <input 
                  type="text" 
                  value={settingsUrl} 
                  onChange={(e) => setSettingsUrl(e.target.value)} 
                  placeholder="https://your-project.supabase.co" 
                  className="form-input" 
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Supabase Service Role Key (Bypass RLS)</label>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <input 
                    type={showServiceKey ? 'text' : 'password'} 
                    value={settingsKey} 
                    onChange={(e) => setSettingsKey(e.target.value)} 
                    placeholder="eyJhbGciOi..." 
                    className="form-input"
                    style={{ width: '100%', paddingRight: '2.75rem' }}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowServiceKey((v) => !v)}
                    style={{ position: 'absolute', right: '10px', color: 'var(--text-muted)', padding: '4px' }}
                    title={showServiceKey ? 'Gizle' : 'Göster'}
                  >
                    {showServiceKey ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                  Bu anahtar veritabanı üzerindeki RLS kurallarını aşar. Yalnızca kendi cihazınızda kullanın.
                </p>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.5rem', flexWrap: 'wrap' }}>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                  Kaydet ve Yeniden Başlat
                </button>
                <button
                  type="button"
                  onClick={handleTestConnection}
                  className="btn btn-secondary"
                  disabled={testingConnection}
                >
                  {testingConnection ? <Loader2 size={15} className="spinner" style={{ width: 15, height: 15, borderWidth: 2 }} /> : <RefreshCw size={15} />}
                  Bağlantıyı Test Et
                </button>
                {(getServiceRoleKey() || getCustomSupabaseUrl()) && (
                  <button 
                    type="button" 
                    onClick={clearCredentials}
                    className="btn btn-secondary"
                    style={{ color: 'var(--color-danger)' }}
                  >
                    Temizle
                  </button>
                )}
              </div>

              {connectionTestMsg && (
                <div
                  style={{
                    marginTop: '1rem',
                    padding: '0.8rem 1rem',
                    borderRadius: '10px',
                    fontSize: '0.84rem',
                    background: connectionTestMsg.ok ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                    border: `1px solid ${connectionTestMsg.ok ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
                    color: connectionTestMsg.ok ? 'var(--color-success)' : 'var(--color-danger)',
                  }}
                >
                  {connectionTestMsg.text}
                </div>
              )}
            </form>
          </div>
        )}
        {activeTab === 'leaderboard' && (
          <section className="notif-page">
            <div className="notif-header">
              <div>
                <span className="dashboard-eyebrow"><Trophy size={14} /> Sıralama & Rekabet</span>
                <h2>Liderlik Tablosu</h2>
                <p>Aylık dönem bazında en başarılı ve en aktif sürücü adaylarını inceleyin.</p>
              </div>

              <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', alignItems: 'center' }}>
                <div className="range-selector">
                  {[
                    { offset: 0, label: 'Bu Ay' },
                    { offset: -1, label: 'Geçen Ay' },
                    { offset: -2, label: '2 Ay Önce' },
                  ].map((m) => (
                    <button
                      key={m.offset}
                      type="button"
                      className={`range-button ${leaderboardMonthOffset === m.offset ? 'range-button-active' : ''}`}
                      onClick={() => setLeaderboardMonthOffset(m.offset)}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
                <button type="button" className="btn btn-secondary" onClick={loadLeaderboard} disabled={isLeaderboardLoading}>
                  <RefreshCw size={15} /> Yenile
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                className={`btn ${leaderboardType === 'success' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setLeaderboardType('success')}
              >
                <Award size={16} /> Başarı Oranı (En Yüksek)
              </button>
              <button
                type="button"
                className={`btn ${leaderboardType === 'activity' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setLeaderboardType('activity')}
              >
                <Activity size={16} /> En Çok Çözenler
              </button>
            </div>

            {isLeaderboardLoading ? (
              <div className="glass-panel" style={{ padding: '4rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
                <Loader2 className="spinner" />
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>Sıralama yükleniyor...</span>
              </div>
            ) : leaderboardData.length === 0 ? (
              <div className="glass-panel" style={{ padding: '4rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                <Trophy size={42} style={{ margin: '0 auto 0.75rem', opacity: 0.45 }} />
                Bu dönem için liderlik verisi bulunamadı.
              </div>
            ) : (
              <>
                {/* Top 3 Podium */}
                <div className="leaderboard-podium">
                  {leaderboardData.slice(0, 3).map((u, idx) => (
                    <article key={u.user_id || idx} className={`podium-card rank-${idx + 1}`}>
                      <span className={`badge ${idx === 0 ? 'badge-warning' : idx === 1 ? 'badge-cyan' : 'badge-violet'}`}>
                        #{idx + 1} {idx === 0 ? 'Şampiyon' : idx === 1 ? 'İkinci' : 'Üçüncü'}
                      </span>
                      <div className="podium-avatar">
                        {u.avatar_url ? (
                          <img src={u.avatar_url} alt={u.full_name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                          <span>{(u.full_name || '?').charAt(0).toUpperCase()}</span>
                        )}
                      </div>
                      <strong style={{ fontSize: '1rem' }}>{u.full_name || 'İsimsiz Kullanıcı'}</strong>
                      <div style={{ fontSize: '1.45rem', fontWeight: 800, color: idx === 0 ? 'var(--color-warning)' : 'var(--color-primary-light)' }}>
                        {leaderboardType === 'success' ? `%${u.average_score || 0}` : `${formatCompactNumber(u.total_solved || 0)} soru`}
                      </div>
                    </article>
                  ))}
                </div>

                {/* Full Ranked Table */}
                <div className="glass-panel users-table-card">
                  <div className="table-scroll">
                    <table className="analytics-table">
                      <thead>
                        <tr>
                          <th style={{ width: '80px' }}>Sıra</th>
                          <th>Kullanıcı</th>
                          <th style={{ textAlign: 'right' }}>
                            {leaderboardType === 'success' ? 'Başarı Oranı' : 'Çözülen Soru'}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {leaderboardData.map((user, index) => (
                          <tr key={user.user_id || index}>
                            <td style={{ fontWeight: 700, color: index < 3 ? 'var(--color-warning)' : 'var(--text-secondary)' }}>
                              #{index + 1}
                            </td>
                            <td>
                              <div className="user-cell">
                                <span className="user-avatar" style={{ overflow: 'hidden' }}>
                                  {user.avatar_url ? (
                                    <img src={user.avatar_url} alt={user.full_name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                  ) : (
                                    (user.full_name || '?').charAt(0).toUpperCase()
                                  )}
                                </span>
                                <div>
                                  <strong>{user.full_name || 'İsimsiz Kullanıcı'}</strong>
                                </div>
                              </div>
                            </td>
                            <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--text-primary)' }}>
                              {leaderboardType === 'success' ? `%${user.average_score || 0}` : formatCompactNumber(user.total_solved || 0)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </section>
        )}

        </main>
      </div>

      {/* Command Palette Modal (Cmd/Ctrl + K) */}
      {showCommandPalette && (
        <div className="modal-overlay" onClick={() => setShowCommandPalette(false)}>
          <div className="cmd-modal" onClick={(e) => e.stopPropagation()}>
            <div className="cmd-search-bar">
              <Search size={18} color="var(--color-primary-light)" />
              <input
                type="text"
                autoFocus
                value={commandQuery}
                onChange={(e) => setCommandQuery(e.target.value)}
                placeholder="Sekmeye git veya hızlı işlem ara..."
              />
              <span className="admin-kbd">ESC</span>
            </div>
            <div className="cmd-list">
              {commandActions.length === 0 ? (
                <div style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.86rem' }}>
                  Eşleşen komut bulunamadı.
                </div>
              ) : (
                commandActions.map((cmd) => {
                  const IconComp = cmd.icon;
                  return (
                    <button
                      key={cmd.id}
                      type="button"
                      className="cmd-item"
                      onClick={() => {
                        setShowCommandPalette(false);
                        cmd.run();
                      }}
                    >
                      <span className="cmd-item-left">
                        <IconComp size={16} color="var(--color-primary-light)" />
                        <span>{cmd.label}</span>
                      </span>
                      <span className="badge badge-violet" style={{ fontSize: '0.64rem' }}>
                        {cmd.group}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Exam Create/Edit Modal */}
      {showExamModal && editingExam && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 style={{ fontSize: '1.2rem', fontWeight: 600 }}>{editingExam.id ? 'Sınavı Düzenle' : 'Yeni Sınav Oluştur'}</h3>
              <button onClick={() => setShowExamModal(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleSaveExam}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Sınav Başlığı</label>
                  <input 
                    type="text" 
                    value={editingExam.title || ''} 
                    onChange={(e) => setEditingExam({ ...editingExam, title: e.target.value })} 
                    placeholder="Örn: Birebir Sınav Simülasyonu 1" 
                    className="form-input" 
                    required 
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Kategori</label>
                  <input 
                    type="text" 
                    value={editingExam.category || 'Genel Deneme'} 
                    onChange={(e) => setEditingExam({ ...editingExam, category: e.target.value })} 
                    className="form-input" 
                    required 
                  />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '1rem' }}>
                  <input 
                    type="checkbox" 
                    id="is_active_exam" 
                    checked={editingExam.is_active !== false} 
                    onChange={(e) => setEditingExam({ ...editingExam, is_active: e.target.checked })} 
                    style={{ width: '16px', height: '16px', accentColor: 'var(--color-primary)' }}
                  />
                  <label htmlFor="is_active_exam" style={{ fontSize: '0.9rem', cursor: 'pointer' }}>Sınav Aktif Olsun (Uygulamada Görünsün)</label>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowExamModal(false)} className="btn btn-secondary">İptal</button>
                <button type="submit" className="btn btn-primary">Kaydet</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Question Create/Edit Modal */}
      {showQuestionModal && editingQuestion && (
        <div className="modal-overlay">
          <div className="modal-content modal-content-large">
            <div className="modal-header">
              <h3 style={{ fontSize: '1.2rem', fontWeight: 600 }}>{editingQuestion.id ? 'Soruyu Düzenle' : 'Yeni Soru Oluştur'}</h3>
              <button onClick={() => setShowQuestionModal(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleSaveQuestion}>
              <div className="modal-body" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                {/* Left Form Column */}
                <div>
                  <div className="form-group">
                    <label className="form-label">Soru Metni</label>
                    <textarea 
                      value={editingQuestion.content || ''} 
                      onChange={(e) => setEditingQuestion({ ...editingQuestion, content: e.target.value })} 
                      placeholder="Soru metnini yazın..." 
                      className="form-textarea" 
                      required 
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Görsel URL (İsteğe Bağlı)</label>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <input 
                        type="text" 
                        value={editingQuestion.image_url || ''} 
                        onChange={(e) => setEditingQuestion({ ...editingQuestion, image_url: e.target.value || null })} 
                        placeholder="https://site.com/image.png" 
                        className="form-input" 
                        style={{ flex: 1 }}
                      />
                      <label 
                        className="btn btn-secondary" 
                        style={{ 
                          display: 'flex', 
                          alignItems: 'center', 
                          justifyContent: 'center', 
                          padding: '0 1rem', 
                          fontSize: '0.85rem', 
                          cursor: uploadingImage ? 'not-allowed' : 'pointer',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        {uploadingImage ? <Loader2 className="spinner" size={16} /> : 'Görsel Yükle'}
                        <input 
                          type="file" 
                          accept="image/*" 
                          disabled={uploadingImage}
                          onChange={(e) => handleUploadImage(e, 'image_url')} 
                          style={{ display: 'none' }} 
                        />
                      </label>
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Medya Tipi</label>
                    <select 
                      value={editingQuestion.media_type || 'none'} 
                      onChange={(e) => setEditingQuestion({ ...editingQuestion, media_type: e.target.value })} 
                      className="form-select"
                    >
                      <option value="none">Yok (Sadece Metin)</option>
                      <option value="image">Görsel (Resim)</option>
                      <option value="video">Video</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Açıklama Görseli URL (İsteğe Bağlı)</label>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <input 
                        type="text" 
                        value={editingQuestion.explanation_image_url || ''} 
                        onChange={(e) => setEditingQuestion({ ...editingQuestion, explanation_image_url: e.target.value || null })} 
                        placeholder="https://site.com/explanation_image.png" 
                        className="form-input" 
                        style={{ flex: 1 }}
                      />
                      <label 
                        className="btn btn-secondary" 
                        style={{ 
                          display: 'flex', 
                          alignItems: 'center', 
                          justifyContent: 'center', 
                          padding: '0 1rem', 
                          fontSize: '0.85rem', 
                          cursor: uploadingExpImage ? 'not-allowed' : 'pointer',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        {uploadingExpImage ? <Loader2 className="spinner" size={16} /> : 'Görsel Yükle'}
                        <input 
                          type="file" 
                          accept="image/*" 
                          disabled={uploadingExpImage}
                          onChange={(e) => handleUploadImage(e, 'explanation_image_url')} 
                          style={{ display: 'none' }} 
                        />
                      </label>
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Kategori</label>
                    <select 
                      value={editingQuestion.category || 'trafik'} 
                      onChange={(e) => setEditingQuestion({ ...editingQuestion, category: e.target.value })} 
                      className="form-select"
                    >
                      <option value="trafik">Trafik ve Çevre</option>
                      <option value="ilkyardim">İlk Yardım</option>
                      <option value="motor">Araç Tekniği (Motor)</option>
                      <option value="adap">Trafik Adabı</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Zorluk Derecesi</label>
                    <select 
                      value={editingQuestion.difficulty || 'medium'} 
                      onChange={(e) => setEditingQuestion({ ...editingQuestion, difficulty: e.target.value as any })} 
                      className="form-select"
                    >
                      <option value="easy">Kolay</option>
                      <option value="medium">Orta</option>
                      <option value="hard">Zor</option>
                    </select>
                  </div>
                </div>

                {/* Right Form Column: Options & Explanation */}
                <div>
                  <div className="form-group">
                    <label className="form-label">Seçenekler</label>
                    {['A', 'B', 'C', 'D'].map((letter, idx) => (
                      <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
                        <span style={{ fontWeight: 700, width: '20px' }}>{letter}</span>
                        <input 
                          type="text" 
                          value={editingQuestion.options?.[idx] || ''} 
                          onChange={(e) => {
                            const newOpts = [...(editingQuestion.options || ['', '', '', ''])];
                            newOpts[idx] = e.target.value;
                            setEditingQuestion({ ...editingQuestion, options: newOpts });
                          }} 
                          placeholder={`${letter} Şıkkı`} 
                          className="form-input" 
                          style={{ flex: 1 }}
                          required 
                        />
                        <input 
                          type="radio" 
                          name="correct_choice" 
                          checked={editingQuestion.correct_option === idx} 
                          onChange={() => setEditingQuestion({ ...editingQuestion, correct_option: idx })}
                          style={{ width: '18px', height: '18px', accentColor: 'var(--color-success)' }}
                          title="Doğru Şık Yap"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="form-group">
                    <label className="form-label">Soru Açıklaması / Çözümü (İsteğe Bağlı)</label>
                    <textarea 
                      value={editingQuestion.explanation || ''} 
                      onChange={(e) => setEditingQuestion({ ...editingQuestion, explanation: e.target.value || null })} 
                      placeholder="Sorunun çözümünü veya kural açıklamasını yazın..." 
                      className="form-textarea" 
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowQuestionModal(false)} className="btn btn-secondary">İptal</button>
                <button type="submit" className="btn btn-primary">Kaydet</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Pool Link Selection Modal */}
      {showPoolLinkModal && selectedExam && (
        <div className="modal-overlay">
          <div className="modal-content modal-content-large" style={{ display: 'flex', flexDirection: 'column', maxHeight: '80vh' }}>
            <div className="modal-header">
              <h3 style={{ fontSize: '1.2rem', fontWeight: 600 }}>Soru Havuzundan Sınava Soru Ekle</h3>
              <button onClick={() => setShowPoolLinkModal(false)}><X size={18} /></button>
            </div>
            
            <div style={{ padding: '1rem', borderBottom: '1px solid var(--border-primary)', display: 'flex', gap: '1rem', alignItems: 'center' }}>
              <div style={{ position: 'relative', flex: 1 }}>
                <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input 
                  type="text" 
                  value={linkSearch} 
                  onChange={(e) => setLinkSearch(e.target.value)} 
                  placeholder="Havuzda ara..." 
                  className="form-input" 
                  style={{ width: '100%', paddingLeft: '2.5rem' }} 
                />
              </div>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {filteredLinkQuestions.length === 0 ? (
                <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>Soru bulunamadı.</div>
              ) : (
                filteredLinkQuestions.map(q => (
                  <div key={q.id} style={{ display: 'flex', padding: '0.75rem', border: '1px solid var(--border-primary)', borderRadius: '8px', background: 'var(--bg-primary)', alignItems: 'center', gap: '1rem' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '0.25rem', fontSize: '0.7rem' }}>
                        <span className="badge badge-cyan" style={{ padding: '0.1rem 0.4rem' }}>{q.category}</span>
                        <span className="badge badge-warning" style={{ padding: '0.1rem 0.4rem' }}>{q.difficulty}</span>
                      </div>
                      <p style={{ fontSize: '0.85rem', fontWeight: 500 }}>{q.content}</p>
                    </div>
                    <button 
                      onClick={() => handleLinkQuestionToExam(q.id)}
                      className="btn btn-primary"
                      style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
                    >
                      Sınava Ekle
                    </button>
                  </div>
                ))
              )}
            </div>
            
            <div className="modal-footer">
              <button type="button" onClick={() => setShowPoolLinkModal(false)} className="btn btn-secondary">Kapat</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
