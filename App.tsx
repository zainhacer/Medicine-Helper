
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Camera, Volume2, RotateCcw, VolumeX, AlertTriangle, Pill, Image as ImageIcon, Bell, ShieldCheck, ShieldAlert, IndianRupee, Search, RefreshCw, Globe, Check, Calendar, Download, X, Mic, Play, MessageCircle, FileText, MapPin, Video, Eye, Film, Beaker, Info, Zap, ZapOff, CheckCircle } from 'lucide-react';
import { analyzeMedicineImage, fileToGenerativePart, checkDrugInteraction, askMedicineQuestion, generateGeminiTTS, transcribeAudio, findNearbyPharmacies, analyzeMedicineVideo, generateVisualGuide, generateHealthVideo, getMedicinePriceEstimate, checkFrameQuality } from './services/geminiService';
import { PrescriptionAnalysis, AppState, InteractionResult, Language, MedicineDetails, GroundingMetadata } from './types';
import BigButton from './components/BigButton';
import Loader from './components/Loader';

// --- TRANSLATIONS (Expanded for Zero-Silence, Voice Config & Humor) ---
const TRANSLATIONS = {
  en: {
    title: "Clarity Capsule",
    subtitle: "Medicine & Prescription Helper",
    subtitleDesc: "Understand your medicine instantly.",
    gallery: "Gallery",
    camera: "Take Photo",
    video: "Video Scan",
    uploadHint: "Upload Strip or Prescription",
    analyzing: "Analyzing...",
    analyzingSub: "Using deep reasoning to check safety...",
    back: "Back",
    scanNew: "Scan New",
    medicineName: "Medicine Name",
    usage: "Usage",
    warning: "Warning",
    reminder: "Set Reminder",
    detected: "Detected",
    checkSafety: "Check Safety",
    withOther: "With other medicine",
    safetyTitle: "Safety Check",
    safetyDesc: "Type another medicine name to check if it's safe to take with",
    typeHint: "e.g., Aspirin...",
    checkBtn: "Check",
    safe: "Safe",
    caution: "Caution",
    errorTitle: "Error",
    tryAgain: "Try Again",
    changeLang: "Change Language",
    reminderModalTitle: "Set Reminder",
    googleCal: "Google Calendar",
    systemCal: "Device Calendar (.ics)",
    cancel: "Cancel",
    reminderSuccess: "Opening Calendar...",
    welcomeMessage: "Hello, I am MediMate. May I assist you in understanding your medicine?",
    guidancePrompt: "Do you have a saved photo? Tap the Bottom half of the screen for Gallery. Or would you like to take a new photo? Tap the Top half for Camera.",
    errorMessage: "Sorry, I could not identify the medicine.",
    assistantActive: "MediMate Active",
    tapToStart: "Tap to Start",
    tapToStartDesc: "Enable Voice Assistant",
    askAssistant: "Ask MediMate",
    listening: "Listening...",
    askHint: "Hold to speak: 'Side effects?'",
    answering: "MediMate is answering...",
    prescriptionFound: "Prescription Found. Please wait while I read the details...",
    medicinesFound: "medicines found",
    safetyAlert: "Prescription Safety Alert",
    interactionDetected: "Interaction Detected",
    findPharmacy: "Find Pharmacy",
    pharmacyTitle: "Nearby Pharmacies",
    sources: "Sources",
    visualGuide: "Visual Guide",
    healthVideo: "Health Video",
    affordability: "Estimated Price",
    generating: "Generating...",
    demoMode: "Demo Mode",
    demoHint: "Tap image to simulate analysis",
    aboutTitle: "About Clarity Capsule",
    aboutPurposeTitle: "Our Purpose",
    aboutPurposeDesc: "This app is designed to help elderly and visually impaired users independently understand their medications using Artificial Intelligence.",
    howToUseTitle: "How to Use",
    howToUseDesc: "1. Tap the Top Half of the screen to take a photo of your medicine or prescription.\n2. Tap the Bottom Half to upload from your gallery.\n3. The AI will read the medicine name, dosage, and warnings aloud.",
    howItWorksTitle: "How it Works",
    howItWorksDesc: "We use advanced Gemini AI to analyze images and text, perform safety checks, and provide natural voice guidance.",
    loaderMessages: [
        "Scanning the image...",
        "I see the text, identifying the medicines now...",
        "Checking for dosage instructions...",
        "Verifying safety interactions...",
        "Tip: Taking medicine with water helps absorption."
    ],
    // EMPATHY DRIVEN HUMOR
    humorMessages: [
        "I am reading your medicine like a detective solving a mystery! Please wait.",
        "Did you know the average person produces 25,000 liters of saliva? Weird, right? I am almost done!",
        "I don't have real eyes, but I can see this medicine clearly. Just a moment...",
        "If you laugh while taking a pill, make sure it doesn't go down the wrong way! Checking safety now.",
        "Processing pixels... calculating atoms... just kidding, simply reading the name!"
    ],
    perfectHold: "Perfect, hold steady.",
    questions: "Do you have any questions? I am listening.",
    stillListening: "I am listening?",
    closing: "Closing...",
    // ZERO-SILENCE PROMPTS
    idlePrompts: [
        "I am waiting here. Tap the top for camera or bottom for gallery.",
        "Screen is active. Let me know if you need help.",
        "You can tap the top half to take a photo.",
        "I am ready to help you with your medicine."
    ],
    actionFeedback: {
        camera: "Opening Camera...",
        gallery: "Opening Gallery...",
        video: "Opening Video Scanner...",
        back: "Going back...",
        safety: "Checking safety...",
        reminder: "Opening reminder settings...",
        pharmacy: "Finding nearby pharmacies...",
        demo: "Starting Demo Mode...",
        language: "Changing settings..."
    }
  },
  hi: {
    title: "Clarity Capsule",
    subtitle: "Dawai Sahayak",
    subtitleDesc: "Apni dawai aur parchi ko samjhein.",
    gallery: "Gallery Se Lein",
    camera: "Photo Kheinchein",
    video: "Video Banayein",
    uploadHint: "Patti ya Parchi ki photo lein",
    analyzing: "Jaanche kar raha hoon...",
    analyzingSub: "Gahrai se jaanch kar raha hoon...",
    back: "Wapas",
    scanNew: "Nayi Photo",
    medicineName: "Dawai ka Naam",
    usage: "Kaam (Usage)",
    warning: "Savdhani (Warning)",
    reminder: "Reminder Lagayein",
    detected: "Paya gaya",
    checkSafety: "Suraksha Jaanch",
    withOther: "Doosri dawai ke saath",
    safetyTitle: "Suraksha Jaanch",
    safetyDesc: "Doosri dawai ka naam likhein:",
    typeHint: "Jaise: Aspirin...",
    checkBtn: "Jaanchein",
    safe: "Surakshit (Safe)",
    caution: "Savdhaan (Caution)",
    errorTitle: "Galti",
    tryAgain: "Phir Koshish Karein",
    changeLang: "Bhasha Badlein",
    reminderModalTitle: "Reminder Kaise Lagayein?",
    googleCal: "Google Calendar",
    systemCal: "Mobile Calendar (Download)",
    cancel: "Radd Karein",
    reminderSuccess: "Calendar khul raha hai...",
    welcomeMessage: "Namaste. Main Ujala AI hoon. Kya main dawai samajhne mein madad karoon?",
    guidancePrompt: "Kya aapke paas pehle se photo hai? Screen ke niche hisse mein dabayein (Gallery). Ya nayi photo leni hai? Screen ke upar hisse mein dabayein (Camera).",
    errorMessage: "Maaf karein, main dawai pehchan nahi paya.",
    assistantActive: "Ujala AI Sakriya",
    tapToStart: "Shuru Karein",
    tapToStartDesc: "Awaaz Assistant Chalu Karein",
    askAssistant: "Ujala se Poochein",
    listening: "Sun raha hoon...",
    askHint: "Bolein: 'Iske side effect?'",
    answering: "Jawab de raha hoon...",
    prescriptionFound: "Parchi mil gayi. Kripya intezar karein, main padh raha hoon...",
    medicinesFound: "dawaniyan mili",
    safetyAlert: "Suraksha Chetawani",
    interactionDetected: "Khatra Paya Gaya",
    findPharmacy: "Dukan Dhundhein",
    pharmacyTitle: "Nazdiki Dawai Ki Dukanein",
    sources: "Srot (Sources)",
    visualGuide: "Tasveeri Madad",
    healthVideo: "Video Dekhein",
    affordability: "Keemat (Andazan)",
    generating: "Ban raha hai...",
    demoMode: "Demo Mode",
    demoHint: "Tasveer par click karein",
    aboutTitle: "App Ke Baare Mein",
    aboutPurposeTitle: "Maqsad",
    aboutPurposeDesc: "Ye app buzurgon aur kam nazar walon ke liye banayi gayi hai taaki wo AI ki madad se apni dawaiyon ko khud samajh sakein.",
    howToUseTitle: "Istemaal Kaise Karein",
    howToUseDesc: "1. Photo lene ke liye Screen ka Upar wala hissa dabayein.\n2. Gallery se photo lene ke liye Screen ka Niche wala hissa dabayein.\n3. Ujala AI dawai ka naam aur kaam bol kar batayega.",
    howItWorksTitle: "Ye Kaise Kaam Karta Hai",
    howItWorksDesc: "Hum Gemini AI ka upayog karte hain jo photo dekh kar dawai ki jaanch karta hai aur suraksha batata hai.",
    loaderMessages: [
        "Tasveer dekh raha hoon...",
        "Likha hua padh raha hoon, dawai ka naam dhoond raha hoon...",
        "Khurak ki jaanch kar raha hoon...",
        "Suraksha ki jaanch jari hai...",
        "Sujhav: Dawai hamesha paani ke saath lein."
    ],
    // EMPATHY DRIVEN HUMOR
    humorMessages: [
        "Aapki dawayi ko main aise parh raha hoon jaise koi jasoos kisi raaz ko parhta hai! Thoda intezaar karein.",
        "Kya aap jaante hain? Ek insaan zindagi bhar mein 25,000 litre thook banata hai! Khair, main dawayi dekh raha hoon.",
        "Meri to aankhein nahi, magar aapki dawayi mujhe saaf nazar aa rahi hai! Bas kuch pal...",
        "Agar dawayi goli khate hue hansi aa jaye to goli kahin aur na chali jaye! Main aapki dawayi dekh raha hoon.",
        "AI dimag tez hai, par kabhi kabhi sochne mein waqt lagta hai. Main laga hua hoon!"
    ],
    perfectHold: "Bilkul sahi, hilein nahi.",
    questions: "Kya aapke koi sawal hain? Main sun raha hoon.",
    stillListening: "Main sun raha hoon?",
    closing: "Band kar raha hoon...",
    // ZERO-SILENCE PROMPTS
    idlePrompts: [
        "Main aapke intezaar mein hoon, screen par kahin bhi click karein.",
        "Camera ke liye screen ka upar wala hissa dabayein.",
        "Agar koi madad chahiye to main yahin hoon.",
        "Aap apni dawai ki jaanch kar sakte hain."
    ],
    actionFeedback: {
        camera: "Camera khul raha hai...",
        gallery: "Gallery khul rahi hai...",
        video: "Video scanner chal raha hai...",
        back: "Wapas ja rahe hain...",
        safety: "Suraksha check ho rahi hai...",
        reminder: "Reminder lagaya ja raha hai...",
        pharmacy: "Dawayi ki dukan dhoond raha hoon...",
        demo: "Demo mode shuru ho raha hai...",
        language: "Bhasha badal rahi hai..."
    }
  },
  ur: {
    title: "Clarity Capsule",
    subtitle: "دوائی مددگار",
    subtitleDesc: "اپنی دوائی اور نسخے کو سمجھیں۔",
    gallery: "گیلری",
    camera: "تصویر لیں",
    video: "ویڈیو بنائیں",
    uploadHint: "دوائی یا نسخے کی تصویر لیں",
    analyzing: "جائزہ لے رہا ہوں...",
    analyzingSub: "تفصیلی جانچ جاری ہے...",
    back: "واپس",
    scanNew: "نئی تصویر",
    medicineName: "دوائی کا نام",
    usage: "استعمال",
    warning: "احتیاط",
    reminder: "یاد دہانی",
    detected: "پایا گیا",
    checkSafety: "حفاظت چیک",
    withOther: "دوسری دوائی کے ساتھ",
    safetyTitle: "حفاظت چیک",
    safetyDesc: "دوسری دوائی کا نام لکھیں:",
    typeHint: "مثلاً: اسپرین...",
    checkBtn: "چیک کریں",
    safe: "محفوظ",
    caution: "احتیاط کریں",
    errorTitle: "مسئلہ",
    tryAgain: "دوبارہ کوشش کریں",
    changeLang: "زبان تبدیل کریں",
    reminderModalTitle: "یاد دہانی کیسے لگائیں؟",
    googleCal: "گوگل کیلنڈر",
    systemCal: "موبائل کیلنڈر",
    cancel: "منسوخ کریں",
    reminderSuccess: "کیلنڈر کھل رہا ہے...",
    welcomeMessage: "السلام علیکم۔ میں سہارا AI ہوں۔ کیا میں دوا سمجھنے میں مدد کروں؟",
    guidancePrompt: "کیا آپ کے پاس پہلے سے تصویر موجود ہے؟ اسکرین کے نچلے حصے میں دبائیں (گیلری)۔ یا کیا آپ نئی تصویر لینا چاہتے ہیں؟ اسکرین کے اوپری حصے میں دبائیں (کیمرہ)۔",
    errorMessage: "معاف کیجئے، میں دوائی نہیں پہچان سکا۔",
    assistantActive: "سہارا AI فعال",
    tapToStart: "شروع کریں",
    tapToStartDesc: "آواز اسسٹنٹ فعال کریں",
    askAssistant: "سہارا سے پوچھیں",
    listening: "سن رہا ہوں...",
    askHint: "بولیں: 'کیا یہ محفوظ ہے؟'",
    answering: "جواب دے رہا ہوں...",
    prescriptionFound: "نسخہ مل گیا۔ براہ کرم انتظار کریں، میں تفصیلات پڑھ رہا ہوں۔۔۔",
    medicinesFound: "دوائیں ملیں",
    safetyAlert: "حفاظتی انتباہ",
    interactionDetected: "خطرہ پایا گیا",
    findPharmacy: "دواخانہ تلاش کریں",
    pharmacyTitle: "قریبی دواخانے",
    sources: "ذرائع",
    visualGuide: "تصویری رہنمائی",
    healthVideo: "ہیلتھ ویڈیو",
    affordability: "قیمت (اندازاً)",
    generating: "تیار ہو رہا ہے...",
    demoMode: "ڈیمو موڈ",
    demoHint: "تجزیہ کے لیے تصویر پر کلک کریں",
    aboutTitle: "ایپ کے بارے میں",
    aboutPurposeTitle: "مقصد",
    aboutPurposeDesc: "یہ ایپ بزرگوں اور کم نظر افراد کی مدد کے لیے بنائی گئی ہے تاکہ وہ AI کے ذریعے اپنی ادویات خود سمجھ سکیں۔",
    howToUseTitle: "استعمال کیسے کریں",
    howToUseDesc: "1. تصویر لینے کے لیے اسکرین کا اوپری حصہ دبائیں۔\n2. گیلری سے تصویر لینے کے لیے اسکرین کا نچلا حصہ دبائیں۔\n3. سہارا AI دوائی کا نام اور طریقہ استعمال بول کر بتائے گا۔",
    howItWorksTitle: "یہ کیسے کام کرتا ہے",
    howItWorksDesc: "ہم جدید Gemini AI کا استعمال کرتے ہیں جو تصویر دیکھ کر دوائی کی جانچ کرتا ہے اور حفاظت بتاتا ہے۔",
    loaderMessages: [
        "تصویر دیکھ رہا ہوں...",
        "لکھا ہوا پڑھ رہا ہوں، دوائی تلاش کر رہا ہوں...",
        "خوراک اور مقدار چیک کر رہا ہوں...",
        "حفاظتی جانچ جاری ہے...",
        "مشورہ: دوائی ہمیشہ پانی کے ساتھ لیں۔"
    ],
    // EMPATHY DRIVEN HUMOR
    humorMessages: [
        "آپ کی دوائی کو میں ایسے پڑھ رہا ہوں جیسے کوئی جاسوس کسی راز کو پڑھتا ہے! تھوڑا انتظار کریں۔",
        "کیا آپ جانتے ہیں، ایک انسان زندگی بھر میں 25,000 لیٹر تھوک پیدا کرتا ہے؟ خیر، میں دوائی دیکھ رہا ہوں!",
        "میری تو آنکھیں نہیں، مگر آپ کی دوائی مجھے صاف نظر آ رہی ہے! بس کچھ پل۔۔۔",
        "اگر دوائی گولی کھاتے ہوئے ہنسی آ جائے تو گولی کہیں اور نہ چلی جائے! میں آپ کی دوائی دیکھ رہا ہوں۔",
        "مصنوعی ذہانت تیز ہے، پر کبھی کبھی سوچنے میں وقت لگتا ہے۔ میں لگا ہوا ہوں!"
    ],
    perfectHold: "بالکل ٹھیک، ہلیں مت۔",
    questions: "کیا آپ کا کوئی سوال ہے؟ میں سن رہا ہوں۔",
    stillListening: "میں سن رہا ہوں؟",
    closing: "بند کر رہا ہوں...",
    // ZERO-SILENCE PROMPTS
    idlePrompts: [
        "میں آپ کے انتظار میں ہوں، اسکرین پر کہیں بھی کلک کریں۔",
        "کیمرے کے لیے اسکرین کا اوپری حصہ دبائیں۔",
        "اگر کوئی مدد چاہیے تو میں یہاں ہوں۔",
        "آپ اپنی دوائی کی جانچ کر سکتے ہیں۔"
    ],
    actionFeedback: {
        camera: "کیمرہ کھل رہا ہے...",
        gallery: "گیلری کھل رہی ہے...",
        video: "ویڈیو اسکینر چل رہا ہے...",
        back: "واپس جا رہے ہیں...",
        safety: "حفاظت چیک ہو رہی ہے...",
        reminder: "یاد دہانی لگائی جا رہی ہے...",
        pharmacy: "دواخانہ تلاش کر رہا ہوں...",
        demo: "ڈیمو موڈ شروع ہو رہا ہے...",
        language: "زبان تبدیل ہو رہی ہے..."
    }
  }
};

const getSupportedMimeType = () => {
    if (MediaRecorder.isTypeSupported('audio/webm')) return 'audio/webm';
    if (MediaRecorder.isTypeSupported('audio/mp4')) return 'audio/mp4';
    return 'audio/wav'; // Fallback
};

const App: React.FC = () => {
  const [hasStarted, setHasStarted] = useState(false);
  const [appState, setAppState] = useState<AppState>(AppState.IDLE);
  const [analysis, setAnalysis] = useState<PrescriptionAnalysis | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [language, setLanguage] = useState<Language>('en');
  const [showLangModal, setShowLangModal] = useState(false);
  const [showInteractionModal, setShowInteractionModal] = useState(false);
  const [secondMedicine, setSecondMedicine] = useState('');
  const [interactionResult, setInteractionResult] = useState<InteractionResult | null>(null);
  const [isCheckingInteraction, setIsCheckingInteraction] = useState(false);
  const [showReminderModal, setShowReminderModal] = useState(false);
  const [selectedMedicineIndex, setSelectedMedicineIndex] = useState<number>(0);
  const [showVoiceQAModal, setShowVoiceQAModal] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [userQuestion, setUserQuestion] = useState('');
  const [aiAnswer, setAiAnswer] = useState('');
  const [qaGrounding, setQaGrounding] = useState<GroundingMetadata | null>(null);
  const [isProcessingQA, setIsProcessingQA] = useState(false);
  const [selectedQaMedicineIndex, setSelectedQaMedicineIndex] = useState<number>(0);
  const [nearbyPharmacies, setNearbyPharmacies] = useState<string | null>(null);
  const [pharmacyGrounding, setPharmacyGrounding] = useState<GroundingMetadata | null>(null);
  const [loadingPharmacies, setLoadingPharmacies] = useState(false);
  const [visualGuideUrl, setVisualGuideUrl] = useState<string | null>(null);
  const [healthVideoUrl, setHealthVideoUrl] = useState<string | null>(null);
  const [isGeneratingMedia, setIsGeneratingMedia] = useState(false);
  const [pricing, setPricing] = useState<Array<{pharmacy: string, price: string}> | null>(null);
  const [showDemoModal, setShowDemoModal] = useState(false);
  const [showAboutModal, setShowAboutModal] = useState(false);
  
  // Custom Camera States
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hasTorch, setHasTorch] = useState(false);
  const [isTorchOn, setIsTorchOn] = useState(false);
  const [guidanceMessage, setGuidanceMessage] = useState<string>('');
  
  // Member System (Memory)
  const [scanHistory, setScanHistory] = useState<string[]>([]);
  
  // Loader Conversation State
  const [loaderStatus, setLoaderStatus] = useState<string>('');
  const loaderIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const inactivityTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const idleGuideIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const guidanceIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  
  // Repetition Features
  const lastSpokenRef = useRef<string>('');
  const lastActivityRef = useRef<number>(Date.now());
  const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);

  const galleryInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  
  // Audio Playback Context for Gemini TTS
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);
  
  // Fallback Browser TTS Refs
  const synth = useRef<SpeechSynthesis>(window.speechSynthesis);
  const welcomeSpokenRef = useRef(false);

  // STT Recorder
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const listeningTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retryListenCountRef = useRef<number>(0);

  const t = TRANSLATIONS[language];
  const isRTL = language === 'ur';

  // --- Haptic Feedback Helper ---
  const triggerHaptic = (pattern: 'tick' | 'success' | 'process') => {
      if (!navigator.vibrate) return;
      if (pattern === 'tick') navigator.vibrate(50);
      else if (pattern === 'success') navigator.vibrate([200, 100, 200]);
      else if (pattern === 'process') navigator.vibrate([50, 100, 50, 100]);
  };

  // --- 1. Auto Language & Timezone Detection ---
  useEffect(() => {
    const savedLang = localStorage.getItem('clarity_lang') as Language;
    if (savedLang && ['en', 'hi', 'ur'].includes(savedLang)) {
        setLanguage(savedLang);
    } else {
        try {
            const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
            if (tz === 'Asia/Karachi') {
                setLanguage('ur');
            } else if (tz === 'Asia/Calcutta' || tz === 'Asia/Kolkata') {
                setLanguage('hi');
            } else {
                setLanguage('en');
            }
        } catch (e) {
            setLanguage('en');
        }
    }
  }, []);

  // --- Auto Start Logic & Persistence ---
  useEffect(() => {
    const savedStarted = localStorage.getItem('clarity_has_started');
    if (savedStarted === 'true') {
        setHasStarted(true);
    } else {
        // Only run auto-start timer if NOT previously started
        if (!hasStarted) {
            const timer = setTimeout(() => {
                handleStartApp();
            }, 5000); 
            return () => clearTimeout(timer);
        }
    }
  }, []); // Run once on mount

  const handleStartApp = () => {
    setHasStarted(true);
    localStorage.setItem('clarity_has_started', 'true'); // Persist state
    audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({sampleRate: 24000});
  };

  // --- Persistence Logic ---
  useEffect(() => {
    const savedHistory = localStorage.getItem('clarity_scan_history');
    if (savedHistory) {
        try {
            setScanHistory(JSON.parse(savedHistory));
        } catch(e) {}
    }
  }, []);

  // --- Audio Utils ---
  const decodeAndPlayAudio = async (base64Audio: string, onComplete?: () => void) => {
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({sampleRate: 24000});
      }
      
      if (audioSourceRef.current) {
        audioSourceRef.current.stop();
      }

      const binaryString = atob(base64Audio);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }

      const pcmData = new Int16Array(bytes.buffer);
      const numChannels = 1;
      const sampleRate = 24000;
      
      const audioBuffer = audioContextRef.current.createBuffer(numChannels, pcmData.length, sampleRate);
      const channelData = audioBuffer.getChannelData(0);
      
      for (let i = 0; i < pcmData.length; i++) {
        channelData[i] = pcmData[i] / 32768.0;
      }

      const source = audioContextRef.current.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(audioContextRef.current.destination);
      
      source.onended = () => {
          setIsSpeaking(false);
          if (onComplete) onComplete();
      };
      
      audioSourceRef.current = source;
      setIsSpeaking(true);
      source.start(0);

    } catch (e) {
      setIsSpeaking(false);
      if (onComplete) onComplete();
    }
  };

  const stopAudio = () => {
    if (audioSourceRef.current) {
      try { audioSourceRef.current.stop(); } catch(e){}
    }
    synth.current.cancel();
    setIsSpeaking(false);
  };

  const speakTextBrowser = (text: string, onComplete?: () => void) => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.9;
    
    if (language === 'hi') utterance.lang = 'hi-IN';
    else if (language === 'ur') utterance.lang = 'ur-PK'; 
    else utterance.lang = 'en-US';

    if (language === 'ur' && !window.speechSynthesis.getVoices().some(v => v.lang === 'ur-PK')) {
         utterance.lang = 'hi-IN'; 
    }

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => {
        setIsSpeaking(false);
        if (onComplete) onComplete();
    };
    utterance.onerror = () => {
        setIsSpeaking(false);
        if (onComplete) onComplete();
    };
    synth.current.speak(utterance);
  };

  // --- Hybrid TTS Logic ---
  const speakText = useCallback(async (text: string, useGeminiAI = false, onComplete?: () => void) => {
    if (!hasStarted) return;
    
    lastSpokenRef.current = text; 
    lastActivityRef.current = Date.now(); 

    if (!useGeminiAI) {
      stopAudio(); // Interrupt current speech
      speakTextBrowser(text, onComplete);
      return;
    }

    try {
      const base64 = await generateGeminiTTS(text, language);
      if (base64) {
        stopAudio();
        decodeAndPlayAudio(base64, onComplete);
      } else {
        stopAudio();
        speakTextBrowser(text, onComplete);
      }
    } catch (e) {
      stopAudio();
      speakTextBrowser(text, onComplete);
    }
  }, [hasStarted, language]);

  // --- INSTANT ACTION FEEDBACK WRAPPER ---
  const handleAction = (feedbackKey: keyof typeof t.actionFeedback, action: () => void) => {
      // 1. Interrupt and Speak Feedback Immediately
      const feedbackText = t.actionFeedback[feedbackKey];
      stopAudio();
      speakTextBrowser(feedbackText); // Use Browser TTS for instant response
      
      // 2. Perform Action
      action();
  };

  const clearInactivityTimer = () => {
      lastActivityRef.current = Date.now();
      if (inactivityTimerRef.current) {
          clearTimeout(inactivityTimerRef.current);
          inactivityTimerRef.current = null;
      }
  };

  // --- 2. Idle Guidance Loop (Zero-Silence) ---
  useEffect(() => {
    if (!hasStarted) return;
    
    const resetActivity = () => { lastActivityRef.current = Date.now(); };
    window.addEventListener('mousemove', resetActivity);
    window.addEventListener('keydown', resetActivity);
    window.addEventListener('touchstart', resetActivity);

    // Loop to check for inactivity every second
    if (idleGuideIntervalRef.current) clearInterval(idleGuideIntervalRef.current);
    
    idleGuideIntervalRef.current = setInterval(() => {
        const idleTime = Date.now() - lastActivityRef.current;
        
        // If idle for more than 12 seconds and NOT analyzing (analyzing has its own loop)
        if (idleTime > 12000 && !isSpeaking && appState !== AppState.ANALYZING && !isListening) {
            // Pick a random idle prompt
            const prompts = t.idlePrompts;
            const randomPrompt = prompts[Math.floor(Math.random() * prompts.length)];
            
            // Speak it
            speakText(randomPrompt, false); 
            
            // Reset activity slightly so we don't spam immediately, but will trigger again in 12s
            lastActivityRef.current = Date.now(); 
        }
    }, 1000);

    return () => {
        window.removeEventListener('mousemove', resetActivity);
        window.removeEventListener('keydown', resetActivity);
        window.removeEventListener('touchstart', resetActivity);
        if (idleGuideIntervalRef.current) clearInterval(idleGuideIntervalRef.current);
    };
  }, [hasStarted, isSpeaking, appState, speakText, t, isListening]);

  // --- Voice Assistant Hooks ---
  useEffect(() => {
    if (!hasStarted) return;
    if (appState === AppState.IDLE && !welcomeSpokenRef.current) {
        speakText(t.welcomeMessage, false);
        welcomeSpokenRef.current = true;
    }
  }, [appState, hasStarted, language, speakText, t]);

  const handleLanguageChange = (lang: Language) => {
    stopAudio();
    clearInactivityTimer();
    setLanguage(lang);
    localStorage.setItem('clarity_lang', lang); 
    welcomeSpokenRef.current = false; 
    setShowLangModal(false);
  };

  // --- Conversational Loader with Empathy Humor ---
  const startLoaderConversation = () => {
    // Construct a playlist interleaving technical messages and jokes
    const statusMessages = t.loaderMessages;
    const humorMessages = [...t.humorMessages].sort(() => 0.5 - Math.random()); // Shuffle jokes
    
    const playlist: string[] = [];
    
    // Always start with the first status message (Scanning...)
    playlist.push(statusMessages[0]);
    
    // Interleave: Status -> Joke -> Status -> Joke
    // Using simple modulo logic to alternate
    const maxLen = Math.max(statusMessages.length, humorMessages.length);
    for (let i = 1; i < maxLen + 5; i++) { // +5 buffer
        if (i % 2 !== 0 && humorMessages.length > 0) {
            // Odd index: Pick a joke
            playlist.push(humorMessages[i % humorMessages.length]);
        } else {
            // Even index: Pick a status message (looping if needed, skipping index 0)
            const sIdx = (i % (statusMessages.length - 1)) + 1; 
            playlist.push(statusMessages[sIdx]);
        }
    }

    let step = 0;
    
    // Immediate start
    setLoaderStatus(playlist[0]);
    speakTextBrowser(playlist[0]);
    triggerHaptic('process');

    if (loaderIntervalRef.current) clearInterval(loaderIntervalRef.current);
    
    // Interval for subsequent messages
    loaderIntervalRef.current = setInterval(() => {
        step++;
        if (step < playlist.length) {
            setLoaderStatus(playlist[step]);
            speakTextBrowser(playlist[step]);
            triggerHaptic('process');
        } else {
             // If we run out (unlikely given analysis speed), just repeat the last one or stop
             if (loaderIntervalRef.current) clearInterval(loaderIntervalRef.current);
        }
    }, 4500); // Slightly longer gap to allow jokes to finish
  };

  const stopLoaderConversation = () => {
    if (loaderIntervalRef.current) clearInterval(loaderIntervalRef.current);
    stopAudio(); 
  };

  // --- Custom Camera & Torch Logic ---
  const startCamera = async () => {
    setIsCameraOpen(true);
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
            video: { facingMode: 'environment' } 
        });
        if (videoRef.current) {
            videoRef.current.srcObject = stream;
        }

        const track = stream.getVideoTracks()[0];
        const caps = track.getCapabilities();
        if ((caps as any).torch) {
            setHasTorch(true);
            try {
                await track.applyConstraints({ advanced: [{ torch: true } as any] });
                setIsTorchOn(true);
            } catch(e) { console.error("Torch error", e); }
        }

        if (guidanceIntervalRef.current) clearInterval(guidanceIntervalRef.current);
        guidanceIntervalRef.current = setInterval(async () => {
            if (!videoRef.current || !canvasRef.current) return;
            const ctx = canvasRef.current.getContext('2d');
            canvasRef.current.width = 300;
            canvasRef.current.height = 300;
            ctx?.drawImage(videoRef.current, 0, 0, 300, 300);
            const base64 = canvasRef.current.toDataURL('image/jpeg', 0.5).split(',')[1];
            
            const check = await checkFrameQuality(base64);
            if (check.detected) {
                setGuidanceMessage(check.message);
                if (check.message.includes("Perfect") || check.message.includes("hold")) {
                    // Short beep logic
                    const beep = new AudioContext();
                    const osc = beep.createOscillator();
                    const gain = beep.createGain();
                    osc.connect(gain);
                    gain.connect(beep.destination);
                    osc.frequency.value = 800;
                    gain.gain.value = 0.1;
                    osc.start();
                    setTimeout(() => osc.stop(), 100);
                    
                    speakTextBrowser(t.perfectHold);
                }
            } else {
                setGuidanceMessage("");
            }
        }, 1500);

    } catch (e) {
        console.error("Camera Error", e);
        setIsCameraOpen(false);
        speakText("Camera not available.");
    }
  };

  const stopCamera = () => {
      if (videoRef.current && videoRef.current.srcObject) {
          const stream = videoRef.current.srcObject as MediaStream;
          stream.getTracks().forEach(t => t.stop());
      }
      if (guidanceIntervalRef.current) clearInterval(guidanceIntervalRef.current);
      setIsCameraOpen(false);
  };

  const capturePhoto = () => {
      if (!videoRef.current || !canvasRef.current) return;
      triggerHaptic('tick'); 
      
      const ctx = canvasRef.current.getContext('2d');
      canvasRef.current.width = videoRef.current.videoWidth;
      canvasRef.current.height = videoRef.current.videoHeight;
      ctx?.drawImage(videoRef.current, 0, 0);
      
      canvasRef.current.toBlob(async (blob) => {
          if (!blob) return;
          stopCamera();
          
          setAppState(AppState.ANALYZING);
          startLoaderConversation();
          setErrorMessage('');
          setInteractionResult(null); 
          setSecondMedicine(''); 
          setVisualGuideUrl(null);
          setPricing(null);

          try {
              const base64Data = await fileToGenerativePart(new File([blob], "capture.jpg", { type: "image/jpeg" }));
              const response = await analyzeMedicineImage(base64Data, "image/jpeg", language, scanHistory);
              stopLoaderConversation();
              if (response.success && response.data) {
                  processAnalysisResult(response.data);
              } else {
                  setErrorMessage(response.error || t.errorTitle);
                  setAppState(AppState.ERROR);
                  speakText(t.errorMessage, false);
              }
          } catch(e) {
              stopLoaderConversation();
              setAppState(AppState.ERROR);
          }
      }, 'image/jpeg');
  };

  const processAnalysisResult = (data: PrescriptionAnalysis) => {
        setAnalysis(data);
        setAppState(AppState.SUCCESS);
        triggerHaptic('success');
        
        const newMedicines = data.medicines.map(m => m.medicineName);
        const updatedHistory = Array.from(new Set([...scanHistory, ...newMedicines])).slice(-15);
        setScanHistory(updatedHistory);
        localStorage.setItem('clarity_scan_history', JSON.stringify(updatedHistory));

        if (data.medicines[0]) {
            getMedicinePriceEstimate(data.medicines[0].medicineName, language).then(res => {
                if(res.success) setPricing(res.estimates);
            });
        }
        
        speakTextBrowser(t.prescriptionFound);

        let fullText = "";
        if (data.interactions && data.interactions.some(i => !i.isSafe)) {
           fullText += `${t.safetyAlert}. ${t.interactionDetected}. `;
        }
        if (data.medicines.length > 1) {
          fullText += `${t.medicinesFound}: ${data.medicines.length}. `;
        }
        
        data.medicines.forEach((med, index) => {
           if (data.medicines.length > 1) fullText += `${t.medicineName} ${index + 1}: ${med.medicineName}. `;
           else fullText += `${t.medicineName}: ${med.medicineName}. `;
           const usageText = med.speech || med.usage;
           fullText += `${usageText}. ${t.warning}: ${med.warning}. `;
        });

        // "Speak, Then Listen" Cycle - Auto Trigger
        speakText(fullText, true, () => {
             // Small pause then ask
             setTimeout(() => {
                 speakText(t.questions, false, () => {
                      // AUTO TRIGGER LISTENING
                      setSelectedQaMedicineIndex(0); 
                      setShowVoiceQAModal(true);
                      retryListenCountRef.current = 0; // Reset retry count
                      startRecording(true); // Auto mode
                 });
             }, 1000);
        });
  };

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>, isVideo = false) => {
    clearInactivityTimer();
    const file = event.target.files?.[0];
    if (!file) return;

    setAppState(AppState.ANALYZING);
    startLoaderConversation(); 
    
    setErrorMessage('');
    setInteractionResult(null); 
    setSecondMedicine(''); 
    setShowReminderModal(false);
    setVisualGuideUrl(null);
    setHealthVideoUrl(null);
    setPricing(null);

    try {
      const base64Data = await fileToGenerativePart(file);
      let response;
      if (isVideo) {
          response = await analyzeMedicineVideo(base64Data, file.type, language, scanHistory);
      } else {
          response = await analyzeMedicineImage(base64Data, file.type, language, scanHistory);
      }
      stopLoaderConversation(); 
      if (response.success && response.data) {
        processAnalysisResult(response.data);
      } else {
        const errorMsg = response.error || t.errorTitle;
        setErrorMessage(errorMsg);
        setAppState(AppState.ERROR);
        speakText(t.errorMessage, false);
      }
    } catch (err) {
      stopLoaderConversation();
      setErrorMessage("Connection Error.");
      setAppState(AppState.ERROR);
      speakText(t.errorMessage, false);
    }
  };

  const handleDemoAnalysis = async () => {
    setShowDemoModal(false);
    clearInactivityTimer();
    setAppState(AppState.ANALYZING);
    startLoaderConversation();
    setErrorMessage('');
    setInteractionResult(null); 
    setSecondMedicine(''); 
    setShowReminderModal(false);
    setVisualGuideUrl(null);
    setHealthVideoUrl(null);
    setPricing(null);
    await new Promise(resolve => setTimeout(resolve, 4000));
    stopLoaderConversation();

    const mockData: PrescriptionAnalysis = {
        medicines: [
            {
                medicineName: "Amoxycillin 500mg",
                usage: language === 'hi' ? "Din mein 2 baar khane ke baad lein." : language === 'ur' ? "دن میں 2 بار کھانے کے بعد لیں۔" : "Take twice daily after meals.",
                warning: language === 'hi' ? "Pura course complete karein." : language === 'ur' ? "پورا کورس مکمل کریں۔" : "Complete full course.",
                speech: language === 'hi' ? "Din mein do baar khane ke baad lein." : language === 'ur' ? "Din mein do baar khane ke baad lein." : "Take twice daily after meals.",
                frequency: "BD"
            }
        ],
        interactions: [{ isSafe: true, severity: "low", details: "Safe." }]
    };
    processAnalysisResult(mockData);
  };

  const resetApp = () => {
    handleAction('back', () => {
        stopLoaderConversation();
        stopAudio();
        stopCamera();
        stopRecording();
        setAppState(AppState.IDLE);
        setAnalysis(null);
        setErrorMessage('');
        setInteractionResult(null);
        setNearbyPharmacies(null);
        setShowInteractionModal(false);
        setShowReminderModal(false);
        setShowVoiceQAModal(false);
        welcomeSpokenRef.current = false; 
        setVisualGuideUrl(null);
        setHealthVideoUrl(null);
        setShowDemoModal(false);
        if (galleryInputRef.current) galleryInputRef.current.value = '';
        if (videoInputRef.current) videoInputRef.current.value = '';
    });
  };

  const handleInteractionCheck = async () => {
    handleAction('safety', async () => {
        const med = analysis?.medicines[0];
        if (!med?.medicineName || !secondMedicine) return;
        setIsCheckingInteraction(true);
        const result = await checkDrugInteraction(med.medicineName, secondMedicine, language);
        setIsCheckingInteraction(false);
        if (result.success && result.data) {
        setInteractionResult(result.data);
        speakText(result.data.details, false);
        }
    });
  };

  const handleFindPharmacies = () => {
    handleAction('pharmacy', () => {
        if (!navigator.geolocation) {
        alert("Geolocation is not supported");
        return;
        }
        setLoadingPharmacies(true);
        navigator.geolocation.getCurrentPosition(async (position) => {
        const { latitude, longitude } = position.coords;
        const result = await findNearbyPharmacies(latitude, longitude, language);
        setLoadingPharmacies(false);
        if (result.success && result.text) {
            setNearbyPharmacies(result.text);
            setPharmacyGrounding(result.grounding || null);
        }
        }, () => {
        setLoadingPharmacies(false);
        alert("Unable to retrieve your location");
        });
    });
  };
  
  const handleGenerateMedia = async (type: 'image' | 'video', medIndex: number) => {
      if (window.aistudio) {
        const hasKey = await window.aistudio.hasSelectedApiKey();
        if (!hasKey) { await window.aistudio.openSelectKey(); }
      }
      const med = analysis?.medicines[medIndex];
      if (!med) return;
      setIsGeneratingMedia(true);
      let res;
      if (type === 'image') res = await generateVisualGuide(med.medicineName, med.usage);
      else res = await generateHealthVideo(`How to use ${med.medicineName} safely`);
      
      if (!res.success && (res.error?.includes("403") || res.error?.includes("404"))) {
          if (window.aistudio) await window.aistudio.openSelectKey();
      }
      if (res.success) {
          if (type === 'image') setVisualGuideUrl(res.imageUrl || null);
          else setHealthVideoUrl(res.videoUrl || null);
      }
      setIsGeneratingMedia(false);
  };

  const handleVoiceCommand = (text: string): boolean => {
      const stopWords = /(stop|bas|band|ruk|exit|close|khatam|no|nahi|chodo|cancel)/i;
      if (stopWords.test(text)) {
          stopAudio();
          stopRecording();
          speakTextBrowser(t.closing); // "Closing..."
          setTimeout(() => resetApp(), 1000);
          return true;
      }
      return false;
  };

  const startRecording = async (isAuto = false) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = getSupportedMimeType();
      mediaRecorderRef.current = new MediaRecorder(stream, { mimeType });
      audioChunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (event) => {
        if (event.data.size > 0) {
            audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorderRef.current.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = async () => {
           const base64String = reader.result as string;
           const base64Data = base64String.split(',')[1];
           
           setIsListening(false);
           setIsProcessingQA(true);
           // Pass mimeType to transcribeAudio
           const transcribedText = await transcribeAudio(base64Data, mimeType, language);
           
           if (transcribedText && transcribedText.length > 1) {
             // 1. Check Voice Commands
             if (handleVoiceCommand(transcribedText)) {
                 setIsProcessingQA(false);
                 return;
             }

             // 2. Process Question
             setUserQuestion(transcribedText);
             if (analysis && analysis.medicines[selectedQaMedicineIndex]) {
                const result = await askMedicineQuestion(analysis.medicines[selectedQaMedicineIndex], transcribedText, language);
                if (result.success && result.answer) {
                  setAiAnswer(result.answer);
                  setQaGrounding(result.grounding || null);
                  speakText(result.answerSpeech || result.answer, true, () => {
                      // Optional: Continue loop?
                  }); 
                } else {
                  setAiAnswer("Sorry, I didn't get that.");
                }
             }
           } else {
             // SMART TIMEOUT LOGIC
             // If silence/no text detected
             if (isAuto && retryListenCountRef.current < 1) {
                 setIsProcessingQA(false);
                 speakTextBrowser(t.stillListening); // "Main sun raha hoon?"
                 retryListenCountRef.current += 1;
                 setTimeout(() => startRecording(true), 2000); // Restart listening
                 return;
             }
             
             setAiAnswer("Could not hear you properly.");
             // Don't speak error if auto-closing
             if (!isAuto) speakTextBrowser(t.errorMessage); 
             else setShowVoiceQAModal(false); // Close silently if auto-loop failed
           }
           setIsProcessingQA(false);
        };
      };
      
      mediaRecorderRef.current.start();
      setIsListening(true);
      setUserQuestion('');
      setAiAnswer('');
      setQaGrounding(null);

      // Auto-Stop Timer (5s window)
      if (listeningTimeoutRef.current) clearTimeout(listeningTimeoutRef.current);
      listeningTimeoutRef.current = setTimeout(() => {
          stopRecording();
      }, 5000);

    } catch (err) {
      console.error("Mic Error", err);
      if ((err as any).name === 'NotAllowedError' || (err as any).name === 'PermissionDeniedError') {
        speakTextBrowser("Please allow microphone access.");
      } else {
        speakTextBrowser("Microphone error.");
      }
    }
  };

  const stopRecording = () => {
    if (listeningTimeoutRef.current) clearTimeout(listeningTimeoutRef.current);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    // Also stop tracks
    if (mediaRecorderRef.current?.stream) {
        mediaRecorderRef.current.stream.getTracks().forEach(t => t.stop());
    }
  };

  const BackgroundDecoration = () => (
    <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
      <div 
        className="absolute inset-0 bg-cover bg-center bg-no-repeat transition-transform duration-[30s] ease-in-out transform scale-110"
        style={{ 
            backgroundImage: 'url("https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?q=80&w=2000&auto=format&fit=crop")',
            filter: 'blur(3px)', opacity: 0.7 
        }} 
      ></div>
      <div className="absolute inset-0 bg-gradient-to-br from-indigo-950/85 via-indigo-900/80 to-[#0a0c24]/90"></div>
    </div>
  );

  const AboutModal = () => (
      <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-indigo-950/95 backdrop-blur-md animate-fade-in text-indigo-900" onClick={() => setShowAboutModal(false)} dir={isRTL ? 'rtl' : 'ltr'}>
          <div className="bg-white w-full max-w-lg p-8 rounded-[2.5rem] shadow-2xl relative max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
             <button onClick={() => setShowAboutModal(false)} className={`absolute top-6 ${isRTL ? 'left-6' : 'right-6'} bg-gray-100 p-2 rounded-full hover:bg-gray-200`}><X className="w-6 h-6"/></button>
             <h3 className="text-3xl font-bold text-indigo-900 mb-6 text-center border-b border-indigo-100 pb-4">{t.aboutTitle}</h3>
             <div className="space-y-6">
                 <div><h4 className="flex items-center gap-2 text-xl font-bold text-gold-500 mb-2"><ShieldCheck className="w-6 h-6" /> {t.aboutPurposeTitle}</h4><p className="text-gray-600 leading-relaxed text-lg">{t.aboutPurposeDesc}</p></div>
                 <div><h4 className="flex items-center gap-2 text-xl font-bold text-gold-500 mb-2"><Camera className="w-6 h-6" /> {t.howToUseTitle}</h4><p className="text-gray-600 leading-relaxed text-lg whitespace-pre-line">{t.howToUseDesc}</p></div>
             </div>
          </div>
      </div>
  );

  const ReminderModal = () => (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-indigo-950/80 backdrop-blur-md animate-fade-in" dir={isRTL ? 'rtl' : 'ltr'}>
      <div className="bg-white w-full max-w-md p-8 rounded-[2.5rem] shadow-2xl relative">
        <button onClick={() => setShowReminderModal(false)} className={`absolute top-6 ${isRTL ? 'left-6' : 'right-6'} text-gray-400 hover:text-gray-600`}><X className="w-8 h-8" /></button>
        <div className="text-center mb-8 mt-2"><Bell className="w-12 h-12 text-indigo-600 mx-auto mb-4" /><h3 className="text-2xl font-bold text-indigo-900">{t.reminderModalTitle}</h3></div>
        <div className="space-y-4">
           <button onClick={() => handleAction('reminder', () => {
              const med = analysis?.medicines[selectedMedicineIndex];
              if(!med) return;
              const title = `Medicine: ${med.medicineName}`;
              const url = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&details=${encodeURIComponent(med.usage)}`;
              window.open(url, '_blank');
              setShowReminderModal(false);
           })} className="w-full p-4 bg-indigo-600 text-white rounded-xl font-bold flex items-center justify-center gap-2"><Calendar className="w-6 h-6" /> {t.googleCal}</button>
        </div>
      </div>
    </div>
  );

  const VoiceQAModal = () => (
    <div className="fixed inset-0 z-[150] flex items-end md:items-center justify-center p-0 md:p-4 bg-indigo-950/90 backdrop-blur-md animate-fade-in" dir={isRTL ? 'rtl' : 'ltr'}>
      <div className="bg-white w-full max-w-lg p-8 rounded-t-[2.5rem] md:rounded-[2.5rem] shadow-2xl relative min-h-[50vh] flex flex-col items-center">
        <button onClick={() => { setShowVoiceQAModal(false); stopAudio(); stopRecording(); }} className={`absolute top-6 ${isRTL ? 'left-6' : 'right-6'} bg-gray-100 p-2 rounded-full`}><X className="w-6 h-6" /></button>
        <div className="mb-8 text-center"><h4 className="text-lg font-bold text-indigo-900">{analysis?.medicines[selectedQaMedicineIndex]?.medicineName}</h4><p className="text-indigo-400 text-sm">{t.askAssistant}</p></div>
        <button 
          onMouseDown={() => startRecording(false)}
          onMouseUp={stopRecording}
          onTouchStart={() => startRecording(false)}
          onTouchEnd={stopRecording}
          // Visual Cue: Pulsing red ring when listening auto
          className={`w-24 h-24 rounded-full flex items-center justify-center transition-all ${isListening ? 'bg-red-500 scale-110 shadow-red-500/50 shadow-xl animate-pulse' : 'bg-gold-400 hover:bg-gold-500 shadow-xl'}`}
        ><Mic className={`w-10 h-10 ${isListening ? 'text-white' : 'text-indigo-900'}`} /></button>
        <p className="mt-4 text-gray-500 animate-pulse">{isListening ? t.listening : t.askHint}</p>
        {isProcessingQA && <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin mt-6" />}
        {userQuestion && !isListening && (
          <div className="w-full mt-6 space-y-4 max-h-[40vh] overflow-y-auto">
             <div className="bg-gray-100 p-4 rounded-2xl rounded-tr-none self-end ml-auto"><p className="text-gray-800">{userQuestion}</p></div>
             {aiAnswer && <div className="bg-indigo-600 p-5 rounded-2xl rounded-tl-none text-white shadow-lg"><p className="text-lg">{aiAnswer}</p></div>}
          </div>
        )}
      </div>
    </div>
  );

  const DemoModal = () => (
      <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-indigo-950/95 backdrop-blur-md animate-fade-in text-indigo-900" onClick={() => setShowDemoModal(false)} dir={isRTL ? 'rtl' : 'ltr'}>
          <div className="bg-white w-full max-w-lg p-8 rounded-[2.5rem] shadow-2xl relative" onClick={(e) => e.stopPropagation()}>
             <button onClick={() => setShowDemoModal(false)} className={`absolute top-6 ${isRTL ? 'left-6' : 'right-6'} bg-gray-100 p-2 rounded-full hover:bg-gray-200`}><X className="w-6 h-6"/></button>
             <h3 className="text-3xl font-bold text-indigo-900 mb-6 text-center border-b border-indigo-100 pb-4">{t.demoMode}</h3>
             <div className="flex flex-col items-center gap-6">
                 <div className="w-full h-48 bg-gray-100 rounded-2xl flex items-center justify-center border-2 border-dashed border-gray-300">
                     <ImageIcon className="w-16 h-16 text-gray-400" />
                 </div>
                 <p className="text-gray-600 text-center text-lg">{t.demoHint}</p>
                 <BigButton label={t.tapToStart} onClick={() => handleAction('demo', handleDemoAnalysis)} fullWidth />
             </div>
          </div>
      </div>
  );

  return (
    <main className="w-full relative min-h-screen selection:bg-gold-400 selection:text-indigo-900 text-white overflow-hidden font-sans">
      <BackgroundDecoration />
      {!hasStarted && (
        <div className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-indigo-950 p-6 animate-fade-in text-center" dir="ltr">
            <div className="bg-white/10 backdrop-blur-md p-8 rounded-[2.5rem] shadow-2xl border border-white/20 max-w-md w-full">
                <div className="w-24 h-24 bg-gold-400 rounded-full flex items-center justify-center mx-auto mb-8 shadow-lg animate-pulse"><Play className="w-10 h-10 text-indigo-900 fill-current ml-1" /></div>
                <h1 className="text-4xl font-bold text-white mb-4">{t.tapToStart}</h1>
                <BigButton label={t.tapToStart} onClick={handleStartApp} variant="primary" fullWidth />
            </div>
        </div>
      )}
      
      {hasStarted && (
        <>
          {showLangModal && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                <div className="bg-white p-8 rounded-3xl w-full max-w-sm text-indigo-900">
                    <button onClick={() => handleAction('language', () => handleLanguageChange('en'))} className="block w-full text-left p-4 hover:bg-gray-100 rounded-xl font-bold">English</button>
                    <button onClick={() => handleAction('language', () => handleLanguageChange('hi'))} className="block w-full text-left p-4 hover:bg-gray-100 rounded-xl font-bold">Hindi</button>
                    <button onClick={() => handleAction('language', () => handleLanguageChange('ur'))} className="block w-full text-left p-4 hover:bg-gray-100 rounded-xl font-bold">Urdu</button>
                </div>
            </div>
          )}

          {/* CUSTOM CAMERA INTERFACE */}
          {isCameraOpen && (
              <div className="fixed inset-0 z-[250] bg-black flex flex-col">
                  <video ref={videoRef} autoPlay playsInline muted className="flex-1 object-cover w-full h-full" />
                  <canvas ref={canvasRef} className="hidden" />
                  
                  {/* Guidance Overlay */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                       <div className={`w-64 h-64 border-4 rounded-3xl transition-colors duration-500 ${guidanceMessage ? 'border-green-400 shadow-[0_0_50px_rgba(74,222,128,0.5)]' : 'border-white/50'}`}></div>
                       {guidanceMessage && (
                           <div className="mt-8 bg-black/70 px-6 py-3 rounded-full backdrop-blur-md animate-bounce">
                               <p className="text-xl font-bold text-green-400 flex items-center gap-2"><CheckCircle className="w-6 h-6" /> {guidanceMessage}</p>
                           </div>
                       )}
                  </div>

                  {/* Camera Controls */}
                  <div className="absolute bottom-0 left-0 right-0 p-8 flex justify-between items-center bg-gradient-to-t from-black/90 to-transparent">
                      <button onClick={stopCamera} className="p-4 bg-white/20 rounded-full backdrop-blur-md hover:bg-white/30"><X className="w-8 h-8 text-white"/></button>
                      <button onClick={capturePhoto} className="w-24 h-24 bg-white rounded-full border-8 border-gray-300 shadow-2xl active:scale-95 transition-transform"></button>
                      <button onClick={() => {}} className="p-4 bg-white/20 rounded-full backdrop-blur-md hover:bg-white/30">
                          {isTorchOn ? <Zap className="w-8 h-8 text-yellow-400" /> : <ZapOff className="w-8 h-8 text-gray-400" />}
                      </button>
                  </div>
              </div>
          )}

          {appState === AppState.IDLE && !isCameraOpen && (
            <div className="flex flex-col h-screen w-full relative z-10" dir={isRTL ? 'rtl' : 'ltr'} onClick={clearInactivityTimer}>
                {/* Header Controls */}
                <div className="absolute top-6 left-6 z-20 flex items-center gap-2 px-4 py-2 rounded-full backdrop-blur-md bg-white/10" dir="ltr">
                    <Mic className={`w-5 h-5 ${isSpeaking ? 'text-gold-400 animate-pulse' : 'text-indigo-300'}`} />
                    <span className="text-sm font-medium text-indigo-200">{isSpeaking ? t.assistantActive : ""}</span>
                </div>
                
                <div className="absolute top-6 right-6 z-20 flex gap-3">
                    <button onClick={(e) => { e.stopPropagation(); setShowAboutModal(true); }} className="flex items-center justify-center w-10 h-10 bg-indigo-800 rounded-full shadow-lg border border-indigo-400/30 hover:bg-indigo-700 transition-colors"><Info className="w-5 h-5 text-gold-400" /></button>
                    <button onClick={(e) => { e.stopPropagation(); setShowDemoModal(true); }} className="flex items-center gap-2 bg-indigo-600 px-4 py-2 rounded-full backdrop-blur-md shadow-lg border border-indigo-400/30 hover:bg-indigo-500 transition-colors"><Beaker className="w-4 h-4 text-white" /> <span className="text-sm font-bold text-white hidden md:inline">Demo</span></button>
                    <button onClick={(e) => { e.stopPropagation(); setShowLangModal(true); }} className="flex items-center gap-2 bg-white/10 px-4 py-2 rounded-full backdrop-blur-md"><Globe className="w-5 h-5 text-gold-400" /> <span className="text-sm font-medium">{language.toUpperCase()}</span></button>
                </div>

                {/* Split Screen Universal Touch Zones */}
                <div className="flex flex-col h-full w-full">
                    {/* Top Half: Custom Camera Trigger */}
                    <button 
                        onClick={(e) => { e.stopPropagation(); handleAction('camera', startCamera); }}
                        className="flex-1 w-full bg-indigo-900/40 hover:bg-indigo-900/60 active:bg-indigo-800/80 transition-all flex flex-col items-center justify-center border-b border-white/10 group"
                    >
                        <div className="bg-gold-400 p-8 rounded-full shadow-2xl mb-6 group-hover:scale-110 transition-transform"><Camera className="w-16 h-16 text-indigo-900" /></div>
                        <h2 className="text-4xl md:text-5xl font-bold text-white">{t.camera}</h2>
                        <span className="text-indigo-200 mt-2 opacity-80">Tap Top Half</span>
                    </button>

                    {/* Bottom Half: Gallery */}
                    <button 
                        onClick={(e) => { e.stopPropagation(); handleAction('gallery', () => galleryInputRef.current?.click()); }}
                        className="flex-1 w-full bg-white/5 hover:bg-white/10 active:bg-white/20 transition-all flex flex-col items-center justify-center group"
                    >
                        <div className="bg-white/10 p-6 rounded-full border border-white/20 mb-6 group-hover:scale-110 transition-transform"><ImageIcon className="w-12 h-12 text-white" /></div>
                        <h2 className="text-3xl md:text-4xl font-semibold text-indigo-100">{t.gallery}</h2>
                         <span className="text-indigo-300 mt-2 opacity-60">Tap Bottom Half</span>
                    </button>
                    
                     {/* Video Option */}
                     <button 
                        onClick={(e) => { e.stopPropagation(); handleAction('video', () => videoInputRef.current?.click()); }}
                        className="absolute bottom-6 right-6 bg-white/10 hover:bg-white/20 p-4 rounded-full backdrop-blur-md border border-white/10 z-20"
                        title={t.video}
                     ><Video className="w-6 h-6 text-indigo-200" /></button>
                </div>
            </div>
          )}

          {appState === AppState.ANALYZING && <Loader status={loaderStatus} />}

          {appState === AppState.SUCCESS && (
            <div className="flex flex-col min-h-screen w-full max-w-7xl mx-auto p-4 md:p-8 pb-32 animate-fade-in space-y-8 z-10 relative" dir={isRTL ? 'rtl' : 'ltr'}>
                <div className="flex items-center justify-between bg-indigo-950/20 p-2 rounded-2xl">
                    <button onClick={resetApp} className="text-white flex items-center gap-2 p-3 hover:bg-white/10 rounded-xl"><RotateCcw /> {t.back}</button>
                    <div className="flex gap-4">
                        <button onClick={() => handleFindPharmacies()} className="flex items-center gap-2 bg-indigo-600 px-4 py-2 rounded-full"><MapPin className="w-4 h-4" /> <span className="hidden md:inline">{t.findPharmacy}</span></button>
                        <button onClick={() => isSpeaking ? stopAudio() : speakText('Replaying...', false)} className="bg-white/10 p-3 rounded-full">{isSpeaking ? <VolumeX /> : <Volume2 />}</button>
                    </div>
                </div>

                {/* Medicines List */}
                <div className="grid grid-cols-1 gap-8">
                    {analysis?.medicines.map((med, index) => (
                        <div key={index} className="grid grid-cols-1 lg:grid-cols-12 gap-6 pb-8 border-b border-indigo-500/30 last:border-0 opacity-0 animate-fade-in" style={{ animationDelay: `${index * 200}ms`, animationFillMode: 'forwards' }}>
                            <div className="lg:col-span-8 space-y-6">
                                <div className="bg-white text-indigo-900 p-8 rounded-[2.5rem] text-center shadow-2xl transform transition-transform hover:scale-[1.01]">
                                    <h2 className="text-3xl font-bold">{med.medicineName}</h2>
                                    {index === 0 && pricing && (
                                        <div className="mt-4 pt-4 border-t border-gray-200">
                                            <div className="text-sm uppercase text-gray-500 font-bold mb-2">{t.affordability}</div>
                                            <div className="flex justify-center gap-4">
                                                {pricing.map((p, i) => (
                                                    <div key={i} className="text-center"><span className="block text-xs text-gray-400">{p.pharmacy}</span><span className="block font-bold text-green-600">{language === 'en' ? '$' : language === 'ur' ? '₨ ' : '₹'}{p.price.replace(/[^0-9.]/g, '')}</span></div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                                <div className="flex gap-4">
                                    <button onClick={() => { setSelectedQaMedicineIndex(index); setShowVoiceQAModal(true); }} className="flex-1 bg-gold-400 p-6 rounded-[2rem] flex items-center justify-between text-indigo-900 font-bold hover:bg-gold-500 transition-all"><div className="flex items-center gap-4"><Mic className="w-6 h-6" /> <span>{t.askAssistant}</span></div></button>
                                    <button onClick={() => handleGenerateMedia('image', index)} className="bg-indigo-700/50 p-6 rounded-[2rem] hover:bg-indigo-600 transition-all text-white" disabled={isGeneratingMedia}><Eye className="w-6 h-6" /></button>
                                    <button onClick={() => handleGenerateMedia('video', index)} className="bg-indigo-700/50 p-6 rounded-[2rem] hover:bg-indigo-600 transition-all text-white" disabled={isGeneratingMedia}><Film className="w-6 h-6" /></button>
                                </div>
                                <div className="grid md:grid-cols-2 gap-6">
                                    <div className="bg-white/95 text-indigo-900 p-6 rounded-[2rem]"><span className="text-xs font-bold uppercase text-indigo-400 block mb-2">{t.usage}</span><p className="text-xl font-medium">{med.usage}</p></div>
                                    <div className="bg-white/95 text-indigo-900 p-6 rounded-[2rem] border-l-8 border-gold-400"><span className="text-xs font-bold uppercase text-indigo-400 block mb-2">{t.warning}</span><p className="text-xl font-medium">{med.warning}</p></div>
                                </div>
                            </div>
                            <div className="lg:col-span-4 space-y-6">
                                <button onClick={() => { setSelectedMedicineIndex(index); setShowReminderModal(true); }} className="w-full bg-indigo-600 text-white p-6 rounded-[2rem] flex items-center justify-between"><span>{t.reminder}</span> <Bell /></button>
                                <button onClick={() => setShowInteractionModal(true)} className="w-full bg-white text-indigo-900 p-6 rounded-[2rem] flex items-center justify-between border-2 border-transparent hover:border-gold-400"><span>{t.checkSafety}</span> <Search /></button>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Media Display */}
                {(visualGuideUrl || healthVideoUrl || isGeneratingMedia) && (
                    <div className="fixed bottom-0 left-0 right-0 p-6 bg-indigo-950/90 backdrop-blur-xl border-t border-white/10 animate-slide-up z-50 rounded-t-[2.5rem]">
                        <div className="max-w-4xl mx-auto flex items-center gap-6">
                            <button onClick={() => {setVisualGuideUrl(null); setHealthVideoUrl(null);}} className="absolute top-4 right-4 bg-black/20 p-2 rounded-full"><X/></button>
                            {isGeneratingMedia && <div className="text-center w-full"><RefreshCw className="w-8 h-8 animate-spin mx-auto mb-2 text-gold-400" />{t.generating}</div>}
                            {visualGuideUrl && <img src={visualGuideUrl} alt="Visual Guide" className="h-48 rounded-2xl border-4 border-gold-400 mx-auto" />}
                            {healthVideoUrl && <div className="w-full max-w-md mx-auto"><video controls src={healthVideoUrl} className="w-full rounded-2xl border-4 border-gold-400" autoPlay /></div>}
                        </div>
                    </div>
                )}
            </div>
          )}

          {appState === AppState.ERROR && (
             <div className="flex flex-col min-h-screen items-center justify-center p-8 text-center animate-fade-in z-10 relative">
                <div className="bg-red-500/10 border border-red-500/30 p-10 rounded-[2.5rem] w-full backdrop-blur-md shadow-2xl">
                    <AlertTriangle className="mx-auto text-red-400 mb-6 w-20 h-20" />
                    <h2 className="text-3xl font-semibold text-white mb-4">{t.errorTitle}</h2>
                    <p className="text-xl text-red-100 mb-8">{errorMessage}</p>
                    <BigButton label={t.tryAgain} icon={<RotateCcw />} onClick={resetApp} variant="danger" fullWidth />
                </div>
             </div>
          )}

          {/* Hidden Inputs */}
          <input type="file" accept="image/*" ref={galleryInputRef} onChange={(e) => handleFileSelect(e, false)} className="hidden" />
          <input type="file" accept="video/*" ref={videoInputRef} onChange={(e) => handleFileSelect(e, true)} className="hidden" />
          
          {/* Modals */}
          {showReminderModal && <ReminderModal />}
          {showVoiceQAModal && <VoiceQAModal />}
          {showDemoModal && <DemoModal />}
          {showAboutModal && <AboutModal />}
          
          {/* Interaction Modal */}
          {showInteractionModal && (
            <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-indigo-950/80 backdrop-blur-sm">
                <div className="bg-white text-indigo-900 w-full max-w-lg p-8 rounded-[2.5rem] relative">
                    <button onClick={() => setShowInteractionModal(false)} className="absolute top-6 right-6 p-2 bg-gray-100 rounded-full"><X /></button>
                    <h3 className="text-2xl font-bold mb-4">{t.safetyTitle}</h3>
                    <div className="flex gap-2 mb-6">
                        <input type="text" placeholder={t.typeHint} value={secondMedicine} onChange={(e) => setSecondMedicine(e.target.value)} className="flex-1 bg-gray-100 p-4 rounded-xl" />
                        <button onClick={handleInteractionCheck} disabled={!secondMedicine || isCheckingInteraction} className="bg-indigo-600 text-white px-6 rounded-xl font-bold">{isCheckingInteraction ? '...' : t.checkBtn}</button>
                    </div>
                    {interactionResult && (
                        <div className={`p-6 rounded-2xl ${interactionResult.isSafe ? 'bg-green-100 text-green-900' : 'bg-red-50 text-red-900'}`}><h4 className="font-bold text-xl mb-1">{interactionResult.isSafe ? t.safe : t.caution}</h4><p>{interactionResult.details}</p></div>
                    )}
                </div>
            </div>
          )}
        </>
      )}
    </main>
  );
};

export default App;
