import { useState, useCallback, useMemo, useEffect } from "react";

// ─── Types ────────────────────────────────────────────────────────────────────

type HabitType = "positive" | "negative";
type Frequency = "daily" | "weekly" | "monthly";

type Habit = {
  id: string;
  name: string;
  icon: string;
  colorIdx?: number;
  type: HabitType;
  frequency: Frequency;
  weekDay?: number;
  monthDay?: number;
  target?: number;
  unit?: string;
  completedDates: string[];
  progressLog?: Record<string, number>;
  createdAt: string;
};

type GymLogEntry = {
  id: string;
  date: string;
  splitId?: string;
  dayId?: string;
  sets: GymSetEntry[];
  comment?: string;
};

type GymCardioEntry = {
  id: string;
  date: string;
  machine: string;
  minutes: number;
  kilometers: number;
  calories: number;
};

type GymSetEntry = {
  id: string;
  weight: number;
  reps: number;
  completed: boolean;
};

type GymExercise = {
  id: string;
  name: string;
  muscleGroup?: string;
  sets: number;
  reps: number;
  unit: string;
  comment?: string;
  logs: GymLogEntry[];
};

type GymDay = {
  id: string;
  name: string;
  exercises: GymExercise[];
  submissions?: string[];
  cardio?: GymCardioEntry[];
};

type GymSplit = {
  id: string;
  name: string;
  days: GymDay[];
};

type DeenSubtask = { id: string; name: string; arabic: string; text?: string; repetitions?: number; source?: string };
type DeenItem = {
  id: string;
  name: string;
  arabic: string;
  category: "prayer" | "adkhar" | "quran";
  frequency: "daily" | "weekly";
  weekDay?: number;
  subtasks: DeenSubtask[];
};

// ─── Constants ────────────────────────────────────────────────────────────────

const HABIT_ICONS = ["🌿", "📖", "💧", "🏃", "🧘", "✍️", "🎨", "🎵", "🌅", "🍎", "💪", "🧠", "🚴", "🥗", "😴", "☀️", "🌙", "⭐", "🔥", "🎯", "✅", "🧹", "🛏️", "🚰", "🍳", "🥦", "🍎", "☕", "🧼", "💊", "🏋️", "⚽", "🚶", "🚲", "🏊", "📝", "💻", "📚", "🎓", "🎸", "🎮", "🧩", "🧠", "❤️", "🙏", "🕌", "🌱", "🌳", "🐾", "💰", "🛒", "📱", "🔕", "⏰", "🗓️"];
const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const DEEN_ITEMS: DeenItem[] = [
  {
    id: "fajr", name: "Fajr", arabic: "الفجر", category: "prayer", frequency: "daily",
    subtasks: [
      { id: "fajr-sunnah", name: "2 Sunnah (before)", arabic: "ركعتا الفجر" },
      { id: "fajr-fard", name: "Fard · 2 rak'ah", arabic: "فرض الفجر" },
      { id: "fajr-adkhar", name: "Post-prayer adkhar", arabic: "أذكار بعد الصلاة" },
    ],
  },
  {
    id: "dhuhr", name: "Dhuhr", arabic: "الظهر", category: "prayer", frequency: "daily",
    subtasks: [
      { id: "dhuhr-sunnah-before", name: "4 Sunnah (before)", arabic: "سنة الظهر القبلية" },
      { id: "dhuhr-fard", name: "Fard · 4 rak'ah", arabic: "فرض الظهر" },
      { id: "dhuhr-sunnah-after", name: "2 Sunnah (after)", arabic: "سنة الظهر البعدية" },
      { id: "dhuhr-adkhar", name: "Post-prayer adkhar", arabic: "أذكار بعد الصلاة" },
    ],
  },
  {
    id: "asr", name: "Asr", arabic: "العصر", category: "prayer", frequency: "daily",
    subtasks: [
      { id: "asr-sunnah-before", name: "4 Sunnah (before)", arabic: "سنة العصر القبلية" },
      { id: "asr-fard", name: "Fard · 4 rak'ah", arabic: "فرض العصر" },
      { id: "asr-adkhar", name: "Post-prayer adkhar", arabic: "أذكار بعد الصلاة" },
    ],
  },
  {
    id: "maghrib", name: "Maghrib", arabic: "المغرب", category: "prayer", frequency: "daily",
    subtasks: [
      { id: "maghrib-fard", name: "Fard · 3 rak'ah", arabic: "فرض المغرب" },
      { id: "maghrib-sunnah-after", name: "2 Sunnah (after)", arabic: "سنة المغرب البعدية" },
      { id: "maghrib-adkhar", name: "Post-prayer adkhar", arabic: "أذكار بعد الصلاة" },
    ],
  },
  {
    id: "isha", name: "Isha", arabic: "العشاء", category: "prayer", frequency: "daily",
    subtasks: [
      { id: "isha-fard", name: "Fard · 4 rak'ah", arabic: "فرض العشاء" },
      { id: "isha-sunnah-after", name: "2 Sunnah (after)", arabic: "سنة العشاء البعدية" },
      { id: "isha-witr", name: "Witr", arabic: "الوتر" },
      { id: "isha-adkhar", name: "Post-prayer adkhar", arabic: "أذكار بعد الصلاة" },
    ],
  },
  {
    id: "sabah", name: "Morning Adkhar", arabic: "أذكار الصباح", category: "adkhar", frequency: "daily",
    subtasks: [
      { id: "sabah-ayat", name: "آية الكرسي", arabic: "القرآن الكريم", text: "اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَنْ ذَا الَّذِي يَشْفَعُ عِنْدَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ", source: "سورة البقرة 255" },
      { id: "sabah-ikhlas", name: "سورة الإخلاص", arabic: "قُلْ هُوَ اللَّهُ أَحَدٌ", text: "قُلْ هُوَ اللَّهُ أَحَدٌ ۝ اللَّهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُنْ لَهُ كُفُوًا أَحَدٌ", repetitions: 3, source: "سورة الإخلاص" },
      { id: "sabah-falaq", name: "سورة الفلق", arabic: "قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ", text: "قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝ مِنْ شَرِّ مَا خَلَقَ ۝ وَمِنْ شَرِّ غَاسِقٍ إِذَا وَقَبَ ۝ وَمِنْ شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ ۝ وَمِنْ شَرِّ حَاسِدٍ إِذَا حَسَدَ", repetitions: 3, source: "سورة الفلق" },
      { id: "sabah-nas", name: "سورة الناس", arabic: "قُلْ أَعُوذُ بِرَبِّ النَّاسِ", text: "قُلْ أَعُوذُ بِرَبِّ النَّاسِ ۝ مَلِكِ النَّاسِ ۝ إِلَٰهِ النَّاسِ ۝ مِنْ شَرِّ الْوَسْوَاسِ الْخَنَّاسِ ۝ الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ ۝ مِنَ الْجِنَّةِ وَالنَّاسِ", repetitions: 3, source: "سورة الناس" },
      { id: "sabah-morning", name: "أصبحنا وأصبح الملك لله", arabic: "أصبحنا وأصبح الملك لله", text: "أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ. رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذَا الْيَوْمِ وَخَيْرَ مَا بَعْدَهُ، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَذَا الْيَوْمِ وَشَرِّ مَا بَعْدَهُ. رَبِّ أَعُوذُ بِكَ مِنَ الْكَسَلِ وَسُوءِ الْكِبَرِ، رَبِّ أَعُوذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ", source: "صحيح مسلم" },
      { id: "sabah-bismillah", name: "بسم الله الذي لا يضر", arabic: "بسم الله الذي لا يضر", text: "بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ", repetitions: 3, source: "سنن أبي داود والترمذي" },
      { id: "sabah-raditu", name: "رضيت بالله ربًا", arabic: "رضيت بالله ربًا", text: "رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيًّا", repetitions: 3, source: "سنن أبي داود والترمذي" },
      { id: "sabah-istighfar", name: "سيد الاستغفار", arabic: "اللهم أنت ربي", text: "اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ لَكَ بِذَنْبِي فَاغْفِرْ لِي، فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ", source: "صحيح البخاري" },
      { id: "sabah-subhan", name: "سبحان الله وبحمده", arabic: "سبحان الله وبحمده", text: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ", repetitions: 100, source: "صحيح مسلم" },
      { id: "sabah-tawhid", name: "كلمة التوحيد", arabic: "لا إله إلا الله وحده", text: "لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ", repetitions: 10, source: "صحيح البخاري ومسلم" },
      { id: "sabah-became", name: "اللهم بك أصبحنا", arabic: "اللهم بك أصبحنا", text: "اللَّهُمَّ بِكَ أَصْبَحْنَا، وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ النُّشُورُ", source: "سنن الترمذي" },
      { id: "sabah-witness", name: "اللهم إني أصبحت أشهدك", arabic: "اللهم إني أصبحت أشهدك", text: "اللَّهُمَّ إِنِّي أَصْبَحْتُ أُشْهِدُكَ، وَأُشْهِدُ حَمَلَةَ عَرْشِكَ، وَمَلَائِكَتَكَ، وَجَمِيعَ خَلْقِكَ، أَنَّكَ أَنْتَ اللَّهُ لَا إِلَهَ إِلَّا أَنْتَ، وَحْدَكَ لَا شَرِيكَ لَكَ، وَأَنَّ مُحَمَّدًا عَبْدُكَ وَرَسُولُكَ", repetitions: 4, source: "سنن أبي داود" },
      { id: "sabah-ni3ma", name: "ما أصبح بي من نعمة", arabic: "اللهم ما أصبح بي من نعمة", text: "اللَّهُمَّ مَا أَصْبَحَ بِي مِنْ نِعْمَةٍ أَوْ بِأَحَدٍ مِنْ خَلْقِكَ، فَمِنْكَ وَحْدَكَ لَا شَرِيكَ لَكَ، فَلَكَ الْحَمْدُ وَلَكَ الشُّكْرُ", source: "سنن أبي داود" },
      { id: "sabah-health", name: "اللهم عافني في بدني", arabic: "اللهم عافني في بدني", text: "اللَّهُمَّ عَافِنِي فِي بَدَنِي، اللَّهُمَّ عَافِنِي فِي سَمْعِي، اللَّهُمَّ عَافِنِي فِي بَصَرِي، لَا إِلَهَ إِلَّا أَنْتَ. اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْكُفْرِ وَالْفَقْرِ، وَأَعُوذُ بِكَ مِنْ عَذَابِ الْقَبْرِ، لَا إِلَهَ إِلَّا أَنْتَ", repetitions: 3, source: "سنن أبي داود" },
      { id: "sabah-hasbi", name: "حسبي الله", arabic: "حسبي الله لا إله إلا هو", text: "حَسْبِيَ اللَّهُ لَا إِلَهَ إِلَّا هُوَ، عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ", repetitions: 7, source: "سنن أبي داود" },
      { id: "sabah-forgiveness", name: "العفو والعافية", arabic: "اللهم إني أسألك العفو والعافية", text: "اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ فِي الدُّنْيَا وَالْآخِرَةِ، اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ فِي دِينِي وَدُنْيَايَ وَأَهْلِي وَمَالِي، اللَّهُمَّ اسْتُرْ عَوْرَاتِي، وَآمِنْ رَوْعَاتِي، اللَّهُمَّ احْفَظْنِي مِنْ بَيْنِ يَدَيَّ، وَمِنْ خَلْفِي، وَعَنْ يَمِينِي، وَعَنْ شِمَالِي، وَمِنْ فَوْقِي، وَأَعُوذُ بِعَظَمَتِكَ أَنْ أُغْتَالَ مِنْ تَحْتِي", source: "سنن أبي داود وابن ماجه" },
      { id: "sabah-istighfar100", name: "أستغفر الله وأتوب إليه", arabic: "أستغفر الله وأتوب إليه", text: "أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ", repetitions: 100, source: "صحيح البخاري ومسلم" },
    ],
  },
  {
    id: "masa", name: "Evening Adkhar", arabic: "أذكار المساء", category: "adkhar", frequency: "daily",
    subtasks: [
      { id: "masa-ayat", name: "آية الكرسي", arabic: "القرآن الكريم", text: "اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَنْ ذَا الَّذِي يَشْفَعُ عِنْدَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ", source: "سورة البقرة 255" },
      { id: "masa-ikhlas", name: "سورة الإخلاص", arabic: "قُلْ هُوَ اللَّهُ أَحَدٌ", text: "قُلْ هُوَ اللَّهُ أَحَدٌ ۝ اللَّهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُنْ لَهُ كُفُوًا أَحَدٌ", repetitions: 3, source: "سورة الإخلاص" },
      { id: "masa-falaq", name: "سورة الفلق", arabic: "قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ", text: "قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝ مِنْ شَرِّ مَا خَلَقَ ۝ وَمِنْ شَرِّ غَاسِقٍ إِذَا وَقَبَ ۝ وَمِنْ شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ ۝ وَمِنْ شَرِّ حَاسِدٍ إِذَا حَسَدَ", repetitions: 3, source: "سورة الفلق" },
      { id: "masa-nas", name: "سورة الناس", arabic: "قُلْ أَعُوذُ بِرَبِّ النَّاسِ", text: "قُلْ أَعُوذُ بِرَبِّ النَّاسِ ۝ مَلِكِ النَّاسِ ۝ إِلَٰهِ النَّاسِ ۝ مِنْ شَرِّ الْوَسْوَاسِ الْخَنَّاسِ ۝ الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ ۝ مِنَ الْجِنَّةِ وَالنَّاسِ", repetitions: 3, source: "سورة الناس" },
      { id: "masa-evening", name: "أمسينا وأمسى الملك لله", arabic: "أمسينا وأمسى الملك لله", text: "أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ. رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذِهِ اللَّيْلَةِ وَخَيْرَ مَا بَعْدَهَا، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَذِهِ اللَّيْلَةِ وَشَرِّ مَا بَعْدَهَا", source: "صحيح مسلم" },
      { id: "masa-bismillah", name: "بسم الله الذي لا يضر", arabic: "بسم الله الذي لا يضر", text: "بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ", repetitions: 3, source: "سنن أبي داود والترمذي" },
      { id: "masa-raditu", name: "رضيت بالله ربًا", arabic: "رضيت بالله ربًا", text: "رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيًّا", repetitions: 3, source: "سنن أبي داود والترمذي" },
      { id: "masa-subhan", name: "سبحان الله وبحمده", arabic: "سبحان الله وبحمده", text: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ", repetitions: 100, source: "صحيح مسلم" },
      { id: "masa-became", name: "اللهم بك أمسينا", arabic: "اللهم بك أمسينا", text: "اللَّهُمَّ بِكَ أَمْسَيْنَا، وَبِكَ أَصْبَحْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ الْمَصِيرُ", source: "سنن الترمذي" },
      { id: "masa-istighfar", name: "سيد الاستغفار", arabic: "اللهم أنت ربي", text: "اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ لَكَ بِذَنْبِي فَاغْفِرْ لِي، فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ", source: "صحيح البخاري" },
      { id: "masa-hasbi", name: "حسبي الله", arabic: "حسبي الله لا إله إلا هو", text: "حَسْبِيَ اللَّهُ لَا إِلَهَ إِلَّا هُوَ، عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ", repetitions: 7, source: "سنن أبي داود" },
      { id: "masa-istighfar100", name: "أستغفر الله وأتوب إليه", arabic: "أستغفر الله وأتوب إليه", text: "أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ", repetitions: 100, source: "صحيح البخاري ومسلم" },
    ],
  },
  {
    id: "nawm", name: "Sleep Adkhar", arabic: "أذكار النوم", category: "adkhar", frequency: "daily",
    subtasks: [
      { id: "nawm-ayat", name: "آية الكرسي", arabic: "القرآن الكريم", text: "اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَنْ ذَا الَّذِي يَشْفَعُ عِنْدَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ", source: "سورة البقرة 255" },
      { id: "nawm-baqarah", name: "آخر آيتين من سورة البقرة", arabic: "آمَنَ الرَّسُولُ", text: "آمَنَ الرَّسُولُ بِمَا أُنْزِلَ إِلَيْهِ مِنْ رَبِّهِ وَالْمُؤْمِنُونَ ۚ كُلٌّ آمَنَ بِاللَّهِ وَمَلَائِكَتِهِ وَكُتُبِهِ وَرُسُلِهِ لَا نُفَرِّقُ بَيْنَ أَحَدٍ مِنْ رُسُلِهِ ۚ وَقَالُوا سَمِعْنَا وَأَطَعْنَا ۖ غُفْرَانَكَ رَبَّنَا وَإِلَيْكَ الْمَصِيرُ ۝ لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا ۚ لَهَا مَا كَسَبَتْ وَعَلَيْهَا مَا اكْتَسَبَتْ ۗ رَبَّنَا لَا تُؤَاخِذْنَا إِنْ نَسِينَا أَوْ أَخْطَأْنَا ۚ رَبَّنَا وَلَا تَحْمِلْ عَلَيْنَا إِصْرًا كَمَا حَمَلْتَهُ عَلَى الَّذِينَ مِنْ قَبْلِنَا ۚ رَبَّنَا وَلَا تُحَمِّلْنَا مَا لَا طَاقَةَ لَنَا بِهِ ۖ وَاعْفُ عَنَّا وَاغْفِرْ لَنَا وَارْحَمْنَا ۚ أَنْتَ مَوْلَانَا فَانْصُرْنَا عَلَى الْقَوْمِ الْكَافِرِينَ", source: "سورة البقرة 285-286" },
      { id: "nawm-ikhlas", name: "سورة الإخلاص", arabic: "قُلْ هُوَ اللَّهُ أَحَدٌ", text: "قُلْ هُوَ اللَّهُ أَحَدٌ ۝ اللَّهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُنْ لَهُ كُفُوًا أَحَدٌ", repetitions: 3, source: "سورة الإخلاص" },
      { id: "nawm-falaq", name: "سورة الفلق", arabic: "قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ", text: "قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝ مِنْ شَرِّ مَا خَلَقَ ۝ وَمِنْ شَرِّ غَاسِقٍ إِذَا وَقَبَ ۝ وَمِنْ شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ ۝ وَمِنْ شَرِّ حَاسِدٍ إِذَا حَسَدَ", repetitions: 3, source: "سورة الفلق" },
      { id: "nawm-nas", name: "سورة الناس", arabic: "قُلْ أَعُوذُ بِرَبِّ النَّاسِ", text: "قُلْ أَعُوذُ بِرَبِّ النَّاسِ ۝ مَلِكِ النَّاسِ ۝ إِلَٰهِ النَّاسِ ۝ مِنْ شَرِّ الْوَسْوَاسِ الْخَنَّاسِ ۝ الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ ۝ مِنَ الْجِنَّةِ وَالنَّاسِ", repetitions: 3, source: "سورة الناس" },
      { id: "nawm-name", name: "باسمك اللهم أموت وأحيا", arabic: "باسمك اللهم أموت وأحيا", text: "بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا", source: "صحيح البخاري" },
      { id: "nawm-tasbih", name: "تسبيح النوم", arabic: "سبحان الله والحمد لله والله أكبر", text: "سُبْحَانَ اللَّهِ", repetitions: 33, source: "صحيح البخاري ومسلم" },
      { id: "nawm-hamd", name: "تحميد النوم", arabic: "الحمد لله", text: "الْحَمْدُ لِلَّهِ", repetitions: 33, source: "صحيح البخاري ومسلم" },
      { id: "nawm-takbir", name: "تكبير النوم", arabic: "الله أكبر", text: "اللَّهُ أَكْبَرُ", repetitions: 34, source: "صحيح البخاري ومسلم" },
    ],
  },
  {
    id: "kahf", name: "Surah Al-Kahf", arabic: "سورة الكهف", category: "quran", frequency: "weekly", weekDay: 5,
    subtasks: [{ id: "kahf-main", name: "Read Surah Al-Kahf", arabic: "قراءة سورة الكهف" }],
  },
];

// completions: subtaskKey (`deenItemId:subtaskId`) → string[] of dates
const EMPTY_DEEN_COMPLETIONS: Record<string, string[]> = Object.fromEntries(
  DEEN_ITEMS.flatMap((item) =>
    item.subtasks.map((st) => [`${item.id}:${st.id}`, []])
  )
);

// ─── Helpers ──────────────────────────────────────────────────────────────────

function dateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function back(n: number): string[] {
  return Array.from({ length: n }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - i);
    return dateKey(d);
  });
}

function today(): string {
  return dateKey(new Date());
}

function getStreak(dates: string[]): number {
  const sorted = [...dates].sort((a, b) => b.localeCompare(a));
  let streak = 0;
  const cur = new Date(today());
  for (const d of sorted) {
    if (d === dateKey(cur)) {
      streak++;
      cur.setDate(cur.getDate() - 1);
    } else break;
  }
  return streak;
}

function getWeekDates(): string[] {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return dateKey(d);
  });
}

function getLast14(): string[] {
  return Array.from({ length: 14 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (13 - i));
    return dateKey(d);
  });
}

function isHabitDue(habit: Habit, date: string): boolean {
  if (habit.frequency === "daily") return true;
  const d = new Date(date);
  if (habit.frequency === "weekly") return d.getDay() === (habit.weekDay ?? 0);
  if (habit.frequency === "monthly") return d.getDate() === (habit.monthDay ?? 1);
  return false;
}

function completedGymSets(exercise: GymExercise): GymSetEntry[] {
  return exercise.logs.flatMap((log) => log.sets).filter((set) => set.completed && set.weight > 0 && set.reps > 0);
}

function gymExerciseBest(exercise: GymExercise): number {
  return completedGymSets(exercise).reduce((max, set) => Math.max(max, set.weight), 0);
}

function gymExerciseVolume(exercise: GymExercise): number {
  return completedGymSets(exercise).reduce((total, set) => total + set.weight * set.reps, 0);
}

function TabIcon({ tab }: { tab: "habits" | "gym" | "deen" | "analysis" }) {
  const common = { width: 16, height: 16, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  if (tab === "habits") return <svg {...common} aria-hidden="true"><path d="M12 20C7 18 4 14 4 9c4.5-.4 7.3 1.4 8 5.2C12.7 10.4 15.5 8.6 20 9c0 5-3 9-8 11Z" /><path d="M12 20V9" /></svg>;
  if (tab === "gym") return <svg {...common} aria-hidden="true"><path d="M6 4v16M18 4v16M3 8v8M21 8v8M6 12h12M3 12h3M18 12h3" /></svg>;
  if (tab === "deen") return <svg {...common} aria-hidden="true"><path d="M4 20h16M6 20V9l6-5 6 5v11M9 20v-5h6v5M4 9h16" /><path d="M17 4v4M15 6h4" /></svg>;
  return <svg {...common} aria-hidden="true"><path d="M4 19V5M4 19h17M8 15l3-4 3 2 5-7" /><path d="M16 6h3v3" /></svg>;
}

// ─── Main App ─────────────────────────────────────────────────────────────────

const HABITS_STORAGE_KEY = "daily-rituals-habits";
const GYM_STORAGE_KEY = "daily-rituals-gym-splits";
const DEEN_STORAGE_KEY = "daily-rituals-deen";
const DEEN_COUNTS_STORAGE_KEY = "daily-rituals-deen-counts";
const THEME_STORAGE_KEY = "daily-rituals-theme";
const USER_NAME_STORAGE_KEY = "daily-rituals-user-name";
const PREFERENCES_STORAGE_KEY = "daily-rituals-preferences";

type AppPreferences = { gymEnabled: boolean; deenEnabled: boolean; color: "sage" | "coral" | "ocean" };
const DEFAULT_PREFERENCES: AppPreferences = { gymEnabled: true, deenEnabled: true, color: "sage" };

function loadPreferences(): AppPreferences {
  try {
    return { ...DEFAULT_PREFERENCES, ...(JSON.parse(localStorage.getItem(PREFERENCES_STORAGE_KEY) ?? "{}") as Partial<AppPreferences>) };
  } catch { return DEFAULT_PREFERENCES; }
}

function createDefaultGymSplits(): GymSplit[] {
  return [
    {
      id: "ppl",
      name: "PPL",
      days: [
        {
          id: "push",
          name: "Push",
          exercises: [
            { id: "bench", name: "Bench Press", sets: 4, reps: 6, unit: "kg", logs: [] },
            { id: "incline", name: "Incline DB Press", sets: 3, reps: 8, unit: "kg", logs: [] },
            { id: "shoulder", name: "Overhead Press", sets: 4, reps: 6, unit: "kg", logs: [] },
          ],
        },
        {
          id: "pull",
          name: "Pull",
          exercises: [
            { id: "pullup", name: "Pull Ups", sets: 4, reps: 8, unit: "reps", logs: [] },
            { id: "row", name: "Barbell Row", sets: 4, reps: 6, unit: "kg", logs: [] },
            { id: "curl", name: "Dumbbell Curl", sets: 3, reps: 10, unit: "kg", logs: [] },
          ],
        },
        {
          id: "legs",
          name: "Legs",
          exercises: [
            { id: "squat", name: "Back Squat", sets: 5, reps: 5, unit: "kg", logs: [] },
            { id: "dl", name: "Deadlift", sets: 3, reps: 5, unit: "kg", logs: [] },
            { id: "legpress", name: "Leg Press", sets: 3, reps: 10, unit: "kg", logs: [] },
          ],
        },
      ],
    },
  ];
}

function loadStoredHabits(): Habit[] {
  try {
    const stored = localStorage.getItem(HABITS_STORAGE_KEY);
    return stored ? (JSON.parse(stored) as Habit[]) : [];
  } catch {
    return [];
  }
}

function loadStoredGym(): GymSplit[] {
  try {
    const stored = localStorage.getItem(GYM_STORAGE_KEY);
    if (!stored) return createDefaultGymSplits();
    const parsed = JSON.parse(stored) as GymSplit[];
    return parsed.map((split) => ({
      ...split,
      days: split.days.map((day) => ({
        ...day,
        submissions: day.submissions ?? [],
        cardio: day.cardio ?? [],
        exercises: day.exercises.map((exercise) => ({
          ...exercise,
          logs: exercise.logs.map((log) => ({
            ...log,
            sets: Array.isArray(log.sets)
              ? log.sets
              : Array.from({ length: Number(log.sets) || 1 }, (_, index) => ({ id: `set-${log.id}-${index}`, weight: Number((log as unknown as { weight?: number }).weight) || 0, reps: Number((log as unknown as { reps?: number }).reps) || exercise.reps, completed: true })),
          })),
        })),
      })),
    }));
  } catch {
    return createDefaultGymSplits();
  }
}

function loadStoredDeen(): Record<string, string[]> {
  try {
    const stored = localStorage.getItem(DEEN_STORAGE_KEY);
    return stored ? (JSON.parse(stored) as Record<string, string[]>) : EMPTY_DEEN_COMPLETIONS;
  } catch {
    return EMPTY_DEEN_COMPLETIONS;
  }
}

function loadStoredDeenCounts(): Record<string, number> {
  try {
    const stored = localStorage.getItem(DEEN_COUNTS_STORAGE_KEY);
    return stored ? (JSON.parse(stored) as Record<string, number>) : {};
  } catch { return {}; }
}

export default function App() {
  const [habits, setHabits] = useState<Habit[]>(() => loadStoredHabits());
  const [gymSplits, setGymSplits] = useState<GymSplit[]>(() => loadStoredGym());
  const [deenCompletions, setDeenCompletions] = useState<Record<string, string[]>>(() => loadStoredDeen());
  const [deenCounts, setDeenCounts] = useState<Record<string, number>>(() => loadStoredDeenCounts());
  const [tab, setTab] = useState<"habits" | "gym" | "deen" | "analysis">("habits");
  const [showAdd, setShowAdd] = useState(false);
  const [selectedDate, setSelectedDate] = useState(() => today());
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem(THEME_STORAGE_KEY) !== "light");
  const [userName, setUserName] = useState(() => localStorage.getItem(USER_NAME_STORAGE_KEY) ?? "");
  const [nameInput, setNameInput] = useState("");
  const [preferences, setPreferences] = useState<AppPreferences>(() => loadPreferences());
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    localStorage.setItem(HABITS_STORAGE_KEY, JSON.stringify(habits));
  }, [habits]);

  useEffect(() => {
    localStorage.setItem(GYM_STORAGE_KEY, JSON.stringify(gymSplits));
  }, [gymSplits]);

  useEffect(() => {
    localStorage.setItem(DEEN_STORAGE_KEY, JSON.stringify(deenCompletions));
  }, [deenCompletions]);
  useEffect(() => {
    localStorage.setItem(DEEN_COUNTS_STORAGE_KEY, JSON.stringify(deenCounts));
  }, [deenCounts]);

  useEffect(() => {
    document.documentElement.dataset.theme = darkMode ? "dark" : "light";
    localStorage.setItem(THEME_STORAGE_KEY, darkMode ? "dark" : "light");
  }, [darkMode]);

  useEffect(() => {
    if (userName) localStorage.setItem(USER_NAME_STORAGE_KEY, userName);
  }, [userName]);

  useEffect(() => { localStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(preferences)); }, [preferences]);
  useEffect(() => {
    if ((tab === "gym" && !preferences.gymEnabled) || (tab === "deen" && !preferences.deenEnabled)) setTab("habits");
  }, [preferences.deenEnabled, preferences.gymEnabled, tab]);

  const toggleHabit = useCallback((id: string, date: string) => {
    setHabits((prev) =>
      prev.map((h) =>
        h.id !== id ? h : {
          ...h,
          completedDates: h.completedDates.includes(date)
            ? h.completedDates.filter((d) => d !== date)
            : [...h.completedDates, date],
        }
      )
    );
  }, []);

  const logProgress = useCallback((id: string, date: string, value: number) => {
    setHabits((prev) =>
      prev.map((h) =>
        h.id !== id ? h : {
          ...h,
          progressLog: { ...(h.progressLog ?? {}), [date]: value },
          completedDates: value >= (h.target ?? 1) && !h.completedDates.includes(date)
            ? [...h.completedDates, date]
            : value < (h.target ?? 1)
              ? h.completedDates.filter((d) => d !== date)
              : h.completedDates,
        }
      )
    );
  }, []);

  const deleteHabit = useCallback((id: string) => {
    setHabits((prev) => prev.filter((h) => h.id !== id));
  }, []);

  const updateHabit = useCallback((id: string, changes: Partial<Habit>) => {
    setHabits((prev) => prev.map((habit) => habit.id === id ? { ...habit, ...changes } : habit));
  }, []);

  const addHabit = useCallback((h: Omit<Habit, "id" | "completedDates" | "createdAt">) => {
    setHabits((prev) => [...prev, { ...h, id: Date.now().toString(), completedDates: [], createdAt: today() }]);
    setShowAdd(false);
  }, []);

  const addGymSplit = useCallback(() => {
    setGymSplits((prev) => [
      ...prev,
      {
        id: `split-${Date.now()}`,
        name: `Split ${prev.length + 1}`,
        days: [
          { id: `day-${Date.now()}-a`, name: "Day 1", exercises: [] },
          { id: `day-${Date.now()}-b`, name: "Day 2", exercises: [] },
        ],
      },
    ]);
  }, []);

  const updateGymSplit = useCallback((updater: (prev: GymSplit[]) => GymSplit[]) => {
    setGymSplits((prev) => updater(prev));
  }, []);

  const toggleDeen = useCallback((key: string, date: string) => {
    setDeenCompletions((prev) => {
      const cur = prev[key] ?? [];
      return {
        ...prev,
        [key]: cur.includes(date) ? cur.filter((d) => d !== date) : [...cur, date],
      };
    });
  }, []);

  const countDeen = useCallback((key: string, date: string, repetitions: number) => {
    const countKey = `${key}:${date}`;
    const current = deenCounts[countKey] ?? 0;
    const next = current >= repetitions ? 0 : current + 1;
    setDeenCounts((prev) => {
      return { ...prev, [countKey]: next };
    });
    setDeenCompletions((prev) => {
      const dates = prev[key] ?? [];
      const complete = next >= repetitions;
      if (complete && !dates.includes(date)) return { ...prev, [key]: [...dates, date] };
      if (!complete && dates.includes(date)) return { ...prev, [key]: dates.filter((item) => item !== date) };
      return prev;
    });
  }, [deenCounts]);

  const t = today();
  const selectedDateObject = new Date(`${selectedDate}T12:00:00`);
  const dateLabel = `${DAY_LABELS[selectedDateObject.getDay()]}, ${MONTH_NAMES[selectedDateObject.getMonth()]} ${selectedDateObject.getDate()}`;
  const dueToday = habits.filter((h) => isHabitDue(h, selectedDate));
  const doneToday = dueToday.filter((h) => h.completedDates.includes(selectedDate)).length;
  const pct = dueToday.length > 0 ? Math.round((doneToday / dueToday.length) * 100) : 0;
  const greeting = new Date().getHours() < 12 ? "Good morning" : new Date().getHours() < 18 ? "Good afternoon" : new Date().getHours() < 22 ? "Good evening" : "Good night";
  const visibleTabs: Array<"habits" | "gym" | "deen" | "analysis"> = ["habits", ...(preferences.gymEnabled ? ["gym" as const] : []), ...(preferences.deenEnabled ? ["deen" as const] : []), "analysis"];

  return (
    <div className="app-frame min-h-screen w-full" style={{ "--primary": preferences.color === "coral" ? "#B9573F" : preferences.color === "ocean" ? "#2E6675" : "#2D4A3E", "--accent": preferences.color === "coral" ? "#D47A5E" : preferences.color === "ocean" ? "#4A8C9B" : "#C4603A", "--theme-wash": preferences.color === "coral" ? "rgba(180, 87, 63, 0.14)" : preferences.color === "ocean" ? "rgba(46, 102, 117, 0.14)" : "rgba(72, 140, 103, 0.14)", background: "radial-gradient(circle at 50% -10%, var(--theme-wash), transparent 34%), var(--background)" } as React.CSSProperties}>
      <div className="app-shell mx-auto flex min-h-screen w-full max-w-md flex-col px-3 pb-24 pt-4 sm:px-4">
        {/* Header */}
        <header className="app-header mb-4 rounded-[28px] border p-4 shadow-[0_18px_40px_rgba(28,26,21,0.08)]" style={{ background: "var(--card)", borderColor: "var(--border)" }}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-medium tracking-[0.18em] uppercase" style={{ color: "var(--foreground)" }}>{selectedDateObject.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}</p>
              <h1 className="font-display mt-1 text-3xl leading-none" style={{ color: "var(--foreground)" }}>{selectedDate === t ? `${greeting}${userName ? `, ${userName}` : ""}` : dateLabel}</h1>
            </div>
            <button onClick={() => setShowSettings(true)} aria-label="Open settings" title="Settings" className="flex h-9 w-9 items-center justify-center rounded-full border text-lg" style={{ backgroundColor: "var(--primary)", borderColor: "var(--primary)", color: "var(--primary-foreground)" }}>⚙</button>
          </div>

          <DateNavigator selectedDate={selectedDate} currentDate={t} onSelect={setSelectedDate} />

          {tab === "habits" && <div className="app-progress mt-4 flex items-end justify-between gap-3">
            <div className="flex items-end gap-2">
              <span className="font-display text-5xl leading-none font-light" style={{ color: "var(--primary)" }}>{pct}</span>
              <span className="pb-1 text-sm" style={{ color: "var(--muted-foreground)" }}>%</span>
            </div>
            <div className="text-right">
              <p className="text-base font-semibold" style={{ color: "var(--foreground)" }}>{doneToday}/{dueToday.length}</p>
              <p className="text-xs" style={{ color: "var(--muted-foreground)" }}>{selectedDate === t ? "done today" : "done this day"}</p>
            </div>
          </div>}

          {tab === "habits" && <div className="mt-3 h-2.5 overflow-hidden rounded-full" style={{ backgroundColor: "rgba(255,255,255,0.18)" }}>
            <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, backgroundColor: "var(--primary)" }} />
          </div>}
        </header>

        {/* Tabs */}
        <div className="app-nav mb-4 flex gap-1 rounded-full border p-1 shadow-sm" style={{ backgroundColor: "rgba(255,255,255,0.22)", borderColor: "var(--border)" }}>
          {visibleTabs.map((v) => (
            <button
              key={v}
              onClick={() => setTab(v)}
              className={`app-nav-tab flex-1 rounded-full px-2 py-2 text-[10px] font-medium transition-all capitalize ${tab === v ? "app-nav-tab-active" : ""}`}
            >
              <TabIcon tab={v} />
              <span>{v === "deen" ? "Deen" : v === "analysis" ? "Stats" : v === "gym" ? "Gym" : "Habits"}</span>
            </button>
          ))}
        </div>

        {tab === "habits" && (
          <HabitsTab
            habits={habits}
            today={selectedDate}
            onToggle={toggleHabit}
            onLogProgress={logProgress}
            onDelete={deleteHabit}
            showAdd={showAdd}
            setShowAdd={setShowAdd}
            onAdd={addHabit}
            onSelectDate={setSelectedDate}
            onEdit={updateHabit}
          />
        )}
        {tab === "gym" && preferences.gymEnabled && (
          <GymTab splits={gymSplits} onChange={setGymSplits} onAddSplit={addGymSplit} today={selectedDate} />
        )}
        {tab === "deen" && preferences.deenEnabled && (
          <DeenTab today={selectedDate} completions={deenCompletions} counts={deenCounts} onToggle={toggleDeen} onCount={countDeen} habitProgress={pct} />
        )}
        {tab === "analysis" && (
          <AnalysisTab habits={habits} gymSplits={gymSplits} deenCompletions={deenCompletions} today={t} />
        )}
      </div>
      {!userName && <Onboarding nameInput={nameInput} setNameInput={setNameInput} onComplete={(name, next) => { setUserName(name); setPreferences(next); }} />}
      {showSettings && <PreferencesModal preferences={preferences} darkMode={darkMode} onClose={() => setShowSettings(false)} onTheme={() => setDarkMode(!darkMode)} onSave={setPreferences} />}
    </div>
  );
}

function Onboarding({ nameInput, setNameInput, onComplete }: { nameInput: string; setNameInput: (value: string) => void; onComplete: (name: string, preferences: AppPreferences) => void }) {
  const [step, setStep] = useState<1 | 2>(1);
  const [next, setNext] = useState<AppPreferences>(DEFAULT_PREFERENCES);
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 px-4"><div className="w-full max-w-sm rounded-2xl border p-5 shadow-2xl" style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}>
    {step === 1 ? <><p className="font-display text-2xl" style={{ color: "var(--foreground)" }}>Welcome</p><p className="mt-1 text-sm" style={{ color: "var(--muted-foreground)" }}>What should we call you?</p><input value={nameInput} onChange={(e) => setNameInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && nameInput.trim()) setStep(2); }} autoFocus placeholder="Your name" className="mt-4 w-full rounded-lg border px-3 py-2.5 text-sm outline-none" style={{ backgroundColor: "var(--background)", borderColor: "var(--border)", color: "var(--foreground)" }} /><button onClick={() => nameInput.trim() && setStep(2)} className="mt-3 w-full rounded-lg py-2.5 text-sm font-medium" style={{ backgroundColor: "var(--primary)", color: "var(--primary-foreground)" }}>Continue</button></> : <><p className="font-display text-2xl" style={{ color: "var(--foreground)" }}>Make it yours</p><p className="mt-1 text-sm" style={{ color: "var(--muted-foreground)" }}>Choose your space and what belongs in your day.</p><div className="mt-4 grid grid-cols-2 gap-2"><button onClick={() => setNext({ ...next, color: "sage" })} className="rounded-lg border py-3 text-sm" style={{ backgroundColor: next.color === "sage" ? "#DCEBDD" : "var(--muted)", borderColor: "var(--border)" }}>Sage</button><button onClick={() => setNext({ ...next, color: "coral" })} className="rounded-lg border py-3 text-sm" style={{ backgroundColor: next.color === "coral" ? "#F2D1C7" : "var(--muted)", borderColor: "var(--border)" }}>Coral</button></div><label className="mt-4 flex items-center justify-between rounded-lg p-3 text-sm" style={{ backgroundColor: "var(--muted)", color: "var(--foreground)" }}>Gym section<input type="checkbox" checked={next.gymEnabled} onChange={(e) => setNext({ ...next, gymEnabled: e.target.checked })} /></label><label className="mt-2 flex items-center justify-between rounded-lg p-3 text-sm" style={{ backgroundColor: "var(--muted)", color: "var(--foreground)" }}>Deen section<input type="checkbox" checked={next.deenEnabled} onChange={(e) => setNext({ ...next, deenEnabled: e.target.checked })} /></label><button onClick={() => onComplete(nameInput.trim(), next)} className="mt-4 w-full rounded-lg py-2.5 text-sm font-medium" style={{ backgroundColor: "var(--primary)", color: "var(--primary-foreground)" }}>Start my rituals</button></>}</div></div>;
}

function PreferencesModal({ preferences, darkMode, onClose, onTheme, onSave }: { preferences: AppPreferences; darkMode: boolean; onClose: () => void; onTheme: () => void; onSave: (next: AppPreferences) => void }) {
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 px-4"><div className="w-full max-w-sm rounded-2xl border p-5 shadow-2xl" style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}><div className="flex items-center justify-between"><p className="font-display text-2xl" style={{ color: "var(--foreground)" }}>Settings</p><button onClick={onClose} aria-label="Close settings" className="text-xl" style={{ color: "var(--muted-foreground)" }}>×</button></div><div className="mt-4 space-y-2"><button onClick={onTheme} className="flex w-full items-center justify-between rounded-lg p-3 text-sm" style={{ backgroundColor: "var(--muted)", color: "var(--foreground)" }}>Appearance <span>{darkMode ? "Dark" : "Light"}</span></button><div className="grid grid-cols-3 gap-2">{(["sage", "coral", "ocean"] as const).map((color) => <button key={color} onClick={() => onSave({ ...preferences, color })} className="rounded-lg border py-2 text-xs capitalize" style={{ backgroundColor: preferences.color === color ? "var(--primary)" : "var(--muted)", color: preferences.color === color ? "var(--primary-foreground)" : "var(--muted-foreground)", borderColor: "var(--border)" }}>{color}</button>)}</div><label className="flex items-center justify-between rounded-lg p-3 text-sm" style={{ backgroundColor: "var(--muted)", color: "var(--foreground)" }}>Gym section<input type="checkbox" checked={preferences.gymEnabled} onChange={(e) => onSave({ ...preferences, gymEnabled: e.target.checked })} /></label><label className="flex items-center justify-between rounded-lg p-3 text-sm" style={{ backgroundColor: "var(--muted)", color: "var(--foreground)" }}>Deen section<input type="checkbox" checked={preferences.deenEnabled} onChange={(e) => onSave({ ...preferences, deenEnabled: e.target.checked })} /></label></div><button onClick={onClose} className="mt-4 w-full rounded-lg py-2.5 text-sm font-medium" style={{ backgroundColor: "var(--primary)", color: "var(--primary-foreground)" }}>Done</button></div></div>;
}

// ─── Habits Tab ───────────────────────────────────────────────────────────────

function HabitsTab({
  habits, today, onToggle, onLogProgress, onDelete,
  showAdd, setShowAdd, onAdd, onSelectDate, onEdit,
}: {
  habits: Habit[]; today: string;
  onToggle: (id: string, date: string) => void;
  onLogProgress: (id: string, date: string, value: number) => void;
  onDelete: (id: string) => void;
  showAdd: boolean; setShowAdd: (v: boolean) => void;
  onAdd: (h: Omit<Habit, "id" | "completedDates" | "createdAt">) => void; onSelectDate: (date: string) => void;
  onEdit: (id: string, changes: Partial<Habit>) => void;
}) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [weekView, setWeekView] = useState(false);
  const weekDates = useMemo(getWeekDates, []);

  const due = habits.filter((h) => isHabitDue(h, today));
  const pending = due.filter((h) => !h.completedDates.includes(today));
  const done = due.filter((h) => h.completedDates.includes(today));
  const notDue = habits.filter((h) => !isHabitDue(h, today));

  return (
    <div className="flex-1 flex flex-col gap-2">
      <div className="habit-summary grid grid-cols-3 gap-2 mb-2">
        <div className="habit-stat"><span className="habit-stat-value">{getStreak(habits.flatMap((habit) => habit.completedDates))}</span><span className="habit-stat-label">Streak</span></div>
        <div className="habit-stat"><span className="habit-stat-value">{Math.round(due.length ? (done.length / due.length) * 100 : 0)}%</span><span className="habit-stat-label">Today</span></div>
        <div className="habit-stat"><span className="habit-stat-value">{habits.filter((habit) => habit.completedDates.length > 0).length}</span><span className="habit-stat-label">Active</span></div>
      </div>
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium tracking-widest uppercase" style={{ color: "var(--muted-foreground)" }}>
          {due.length} due today
        </span>
        <div className="flex gap-1 p-0.5 rounded-md" style={{ backgroundColor: "var(--muted)" }}>
          {(["list", "week"] as const).map((v) => (
            <button
              key={v}
              onClick={() => setWeekView(v === "week")}
              className="px-3 py-1 rounded text-xs font-medium transition-all"
              style={(v === "week") === weekView
                ? { backgroundColor: "var(--card)", color: "var(--foreground)" }
                : { color: "var(--muted-foreground)" }}
            >
              {v === "list" ? "List" : "Week"}
            </button>
          ))}
        </div>
      </div>

      {!weekView ? (
        <>
          {pending.length > 0 && (
            <div className="flex items-center justify-between px-1 pb-1 pt-1">
              <span className="text-[10px] font-medium tracking-[0.18em] uppercase" style={{ color: "var(--muted-foreground)" }}>Due today</span>
            </div>
          )}
          {pending.map((h) => (
            <div key={h.id}>
            <HabitRow habit={h} today={today} expanded={expandedId === h.id} onEdit={() => setEditingId(editingId === h.id ? null : h.id)}
              onExpand={() => setExpandedId(expandedId === h.id ? null : h.id)}
              onToggle={() => onToggle(h.id, today)}
              onLogProgress={(v) => onLogProgress(h.id, today, v)}
              onDelete={() => onDelete(h.id)} onSelectDate={onSelectDate} />
            {editingId === h.id && <HabitEditor habit={h} onSave={(changes) => { onEdit(h.id, changes); setEditingId(null); }} onCancel={() => setEditingId(null)} />}
            </div>
          ))}
          {done.length > 0 && (
            <>
              <p className="text-xs font-medium tracking-widest uppercase mt-3 mb-1" style={{ color: "var(--muted-foreground)" }}>Completed</p>
              {done.map((h) => (
                <div key={h.id}>
                <HabitRow habit={h} today={today} completed expanded={expandedId === h.id} onEdit={() => setEditingId(editingId === h.id ? null : h.id)}
                  onExpand={() => setExpandedId(expandedId === h.id ? null : h.id)}
                  onToggle={() => onToggle(h.id, today)}
                  onLogProgress={(v) => onLogProgress(h.id, today, v)}
                  onDelete={() => onDelete(h.id)} onSelectDate={onSelectDate} />
                {editingId === h.id && <HabitEditor habit={h} onSave={(changes) => { onEdit(h.id, changes); setEditingId(null); }} onCancel={() => setEditingId(null)} />}
                </div>
              ))}
            </>
          )}
          {notDue.length > 0 && (
            <>
              <p className="text-xs font-medium tracking-widest uppercase mt-3 mb-1" style={{ color: "var(--muted-foreground)" }}>Not due today</p>
              {notDue.map((h) => (
                <div key={h.id}>
                <HabitRow habit={h} today={today} notDue expanded={expandedId === h.id} onEdit={() => setEditingId(editingId === h.id ? null : h.id)}
                  onExpand={() => setExpandedId(expandedId === h.id ? null : h.id)}
                  onToggle={() => onToggle(h.id, today)}
                  onLogProgress={(v) => onLogProgress(h.id, today, v)}
                  onDelete={() => onDelete(h.id)} onSelectDate={onSelectDate} />
                {editingId === h.id && <HabitEditor habit={h} onSave={(changes) => { onEdit(h.id, changes); setEditingId(null); }} onCancel={() => setEditingId(null)} />}
                </div>
              ))}
            </>
          )}
          {habits.length === 0 && (
            <div className="flex-1 flex flex-col items-center justify-center py-16 text-center">
              <span className="text-5xl mb-4">🌿</span>
              <p className="font-display text-xl" style={{ color: "var(--foreground)" }}>No habits yet</p>
              <p className="text-sm mt-1" style={{ color: "var(--muted-foreground)" }}>Add your first daily ritual below</p>
            </div>
          )}
        </>
      ) : (
        <WeekGrid habits={habits}    weekDates={weekDates} today={today} onToggle={onToggle} />
      )}

      {/* Add habit */}
      <div className="mt-4">
        {!showAdd ? (
          <button
            onClick={() => setShowAdd(true)}
            aria-label="Add new habit"
            className="fixed bottom-20 right-5 z-30 flex h-14 w-14 items-center justify-center rounded-full text-2xl font-light shadow-lg transition-transform hover:scale-105"
            style={{ backgroundColor: "var(--primary)", color: "var(--primary-foreground)" }}
          >
            +
          </button>
        ) : null}
      </div>
      {showAdd && <div className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-black/45 px-4 py-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowAdd(false); }}><div className="max-h-[82vh] w-full max-w-sm overflow-y-auto rounded-[22px] shadow-2xl"><AddHabitForm onAdd={onAdd} onCancel={() => setShowAdd(false)} /></div></div>}
    </div>
  );
}

function HabitRow({
  habit, today, expanded, completed = false, notDue = false,
  onExpand, onToggle, onLogProgress, onDelete, onSelectDate, onEdit,
}: {
  habit: Habit; today: string; expanded: boolean;
  completed?: boolean; notDue?: boolean;
  onExpand: () => void; onToggle: () => void;
  onLogProgress: (v: number) => void; onDelete: () => void; onSelectDate?: (date: string) => void; onEdit: () => void;
}) {
  const streak = getStreak(habit.completedDates);
  const progressColor = "var(--primary)";
  const isNeg = habit.type === "negative";
  const hasTarget = habit.target != null;
  const progress = habit.progressLog?.[today] ?? 0;

  return (
    <div className="rounded-[22px] border border-[rgba(28,26,21,0.06)] shadow-[0_10px_24px_rgba(28,26,21,0.04)] transition-all duration-200"
      style={{ backgroundColor: "var(--card)", borderColor: expanded ? "var(--primary)" : "var(--border)", opacity: notDue ? 0.6 : completed ? 0.78 : 1 }}>
      <div className="flex items-center gap-3 px-3.5 py-3">
        {/* Checkbox / toggle */}
        <button onClick={notDue ? undefined : onToggle}
          className="flex-shrink-0 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all"
          style={completed
            ? { backgroundColor: isNeg ? "#C4603A" : "var(--primary)", borderColor: isNeg ? "#C4603A" : "var(--primary)" }
            : { borderColor: "var(--border)", backgroundColor: "transparent" }}>
          {completed && (
            <svg width="12" height="9" viewBox="0 0 12 9" fill="none">
              <path d="M1 4L4.5 7.5L11 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </button>

        <span className="text-xl">{habit.icon}</span>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <p className="font-medium text-[15px] leading-tight truncate" style={{
              color: "var(--foreground)",
              textDecorationLine: completed ? "line-through" : "none",
              textDecorationColor: "var(--muted-foreground)",
            }}>
              {habit.name}
            </p>
            {isNeg && <span className="text-xs px-1.5 py-0.5 rounded-full flex-shrink-0" style={{ backgroundColor: "#FEE2E2", color: "#991B1B" }}>break</span>}
            {habit.frequency !== "daily" && (
              <span className="text-xs px-1.5 py-0.5 rounded-full flex-shrink-0" style={{ backgroundColor: "var(--muted)", color: "var(--muted-foreground)" }}>
                {habit.frequency}
              </span>
            )}
          </div>
          {hasTarget && !notDue && (
            <div className="mt-1.5 flex items-center gap-2">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full" style={{ backgroundColor: "var(--border)" }}>
                <div className="h-full rounded-full transition-all" style={{ width: `${Math.min(100, (progress / (habit.target ?? 1)) * 100)}%`, backgroundColor: progressColor }} />
              </div>
              <span className="flex-shrink-0 text-[11px]" style={{ color: "var(--muted-foreground)" }}>{progress}/{habit.target} {habit.unit}</span>
            </div>
          )}
        </div>

        {streak > 1 && (
          <span className="text-xs font-medium px-2 py-0.5 rounded-full flex-shrink-0" style={{ backgroundColor: "var(--muted)", color: "var(--muted-foreground)" }}>
            🔥{streak}
          </span>
        )}

        <button onClick={onEdit} className="flex-shrink-0 rounded-lg px-2 py-1 text-[10px] font-medium" style={{ backgroundColor: "var(--muted)", color: "var(--muted-foreground)" }}>Edit</button>
        <button onClick={onExpand} className="flex-shrink-0 w-6 h-6 flex items-center justify-center" style={{ color: "var(--muted-foreground)" }}>
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d={expanded ? "M3 9L7 5L11 9" : "M3 5L7 9L11 5"} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      {expanded && (
        <div className="border-t px-3.5 pb-3.5 pt-3" style={{ borderColor: "var(--border)" }}>
          {hasTarget && !notDue && (
            <div className="mb-2 mt-0.5">
              <p className="mb-2 text-[10px] font-medium tracking-[0.18em] uppercase" style={{ color: "var(--muted-foreground)" }}>Log today's progress</p>
              <div className="flex items-center gap-3">
                <button onClick={() => onLogProgress(Math.max(0, progress - 1))}
                  className="w-8 h-8 rounded-lg flex items-center justify-center font-medium transition-colors"
                  style={{ backgroundColor: "var(--muted)", color: "var(--foreground)" }}>−</button>
                <div className="flex-1 text-center">
                  <span className="font-display text-2xl" style={{ color: "var(--primary)" }}>{progress}</span>
                  <span className="text-sm ml-1" style={{ color: "var(--muted-foreground)" }}>/ {habit.target} {habit.unit}</span>
                </div>
                <button onClick={() => onLogProgress(progress + 1)}
                  className="w-8 h-8 rounded-lg flex items-center justify-center font-medium transition-colors"
                  style={{ backgroundColor: "var(--primary)", color: "var(--primary-foreground)" }}>+</button>
              </div>
            </div>
          )}
          <MiniCalendar completedDates={habit.completedDates} today={today} colorBg="var(--primary)" onSelectDate={onSelectDate} />
          <div className="mt-3 flex gap-2">
            <div className="flex-1 rounded-xl p-2.5 text-center" style={{ backgroundColor: "var(--muted)" }}>
              <p className="font-display text-2xl font-light" style={{ color: "var(--primary)" }}>{streak}</p>
              <p className="mt-0.5 text-[11px]" style={{ color: "var(--muted-foreground)" }}>day streak</p>
            </div>
            <div className="flex-1 rounded-xl p-2.5 text-center" style={{ backgroundColor: "var(--muted)" }}>
              <p className="font-display text-2xl font-light" style={{ color: "var(--primary)" }}>{habit.completedDates.length}</p>
              <p className="mt-0.5 text-[11px]" style={{ color: "var(--muted-foreground)" }}>total days</p>
            </div>
            <button onClick={onDelete} className="rounded-xl px-3 py-2 text-[11px] font-medium" style={{ backgroundColor: "#FEE2E2", color: "#991B1B" }}>
              Delete
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function WeekGrid({ habits, weekDates, today, onToggle }: {
  habits: Habit[]; weekDates: string[]; today: string;
  onToggle: (id: string, date: string) => void;
}) {
  return (
    <div className="rounded-xl border overflow-hidden" style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}>
      <div className="flex border-b" style={{ borderColor: "var(--border)" }}>
        <div className="flex-1 px-4 py-3 text-xs font-medium tracking-widest uppercase" style={{ color: "var(--muted-foreground)" }}>Habit</div>
        {weekDates.map((date) => {
          const d = new Date(date);
          const isToday = date === today;
          return (
            <div key={date} className="w-10 flex flex-col items-center justify-center py-3 gap-0.5" style={{ borderLeft: "1px solid var(--border)" }}>
              <span className="text-xs" style={{ color: "var(--muted-foreground)" }}>{DAY_LABELS[d.getDay()][0]}</span>
              <span className="text-xs font-semibold w-5 h-5 rounded-full flex items-center justify-center"
                style={isToday ? { backgroundColor: "var(--primary)", color: "var(--primary-foreground)" } : { color: "var(--foreground)" }}>
                {d.getDate()}
              </span>
            </div>
          );
        })}
      </div>
      {habits.map((habit, idx) => (
        <div key={habit.id} className="flex items-center"
          style={{ borderBottom: idx < habits.length - 1 ? "1px solid var(--border)" : "none" }}>
          <div className="flex-1 px-4 py-3 flex items-center gap-2 min-w-0">
            <span className="text-base">{habit.icon}</span>
            <span className="text-sm font-medium truncate" style={{ color: "var(--foreground)" }}>{habit.name}</span>
          </div>
          {weekDates.map((date) => {
            const done = habit.completedDates.includes(date);
            const due = isHabitDue(habit, date);
            const future = date > today;
            return (
              <div key={date} className="w-10 flex items-center justify-center py-3" style={{ borderLeft: "1px solid var(--border)" }}>
                {due ? (
                  <button onClick={() => !future && onToggle(habit.id, date)}
                    className="w-5 h-5 rounded-full flex items-center justify-center transition-all"
                    style={{ backgroundColor: done ? "var(--primary)" : "var(--muted)", opacity: future ? 0.35 : 1 }}>
                    {done && <svg width="8" height="6" viewBox="0 0 8 6" fill="none"><path d="M1 3L3 5L7 1" stroke="white" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                  </button>
                ) : (
                  <span style={{ color: "var(--border)" }}>—</span>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

// ─── Add Habit Form ───────────────────────────────────────────────────────────

function HabitEditor({ habit, onSave, onCancel }: { habit: Habit; onSave: (changes: Partial<Habit>) => void; onCancel: () => void }) {
  const [name, setName] = useState(habit.name);
  const [icon, setIcon] = useState(habit.icon);
  const [type, setType] = useState<HabitType>(habit.type);
  const [frequency, setFrequency] = useState<Frequency>(habit.frequency);
  const [weekDay, setWeekDay] = useState(habit.weekDay ?? 1);
  const [monthDay, setMonthDay] = useState(habit.monthDay ?? 1);
  const [target, setTarget] = useState(habit.target?.toString() ?? "");
  const [unit, setUnit] = useState(habit.unit ?? "");

  const save = () => {
    if (!name.trim()) return;
    onSave({ name: name.trim(), icon, type, frequency, weekDay: frequency === "weekly" ? weekDay : undefined, monthDay: frequency === "monthly" ? monthDay : undefined, target: target ? Number(target) : undefined, unit: target ? unit.trim() || undefined : undefined });
  };

  return <div className="rounded-xl border p-4" style={{ backgroundColor: "var(--card)", borderColor: "var(--primary)" }}><div className="flex items-center justify-between mb-3"><p className="font-display text-lg" style={{ color: "var(--foreground)" }}>Edit habit</p><button onClick={onCancel} className="text-xs" style={{ color: "var(--muted-foreground)" }}>Cancel</button></div><div className="flex gap-1.5 flex-wrap mb-3">{HABIT_ICONS.map((item) => <button key={item} onClick={() => setIcon(item)} className="w-8 h-8 rounded-lg text-base" style={icon === item ? { backgroundColor: "var(--primary)" } : { backgroundColor: "var(--muted)" }}>{item}</button>)}</div><input value={name} onChange={(e) => setName(e.target.value)} className="mb-3 w-full rounded-lg border px-3 py-2 text-sm outline-none" style={{ backgroundColor: "var(--background)", borderColor: "var(--border)", color: "var(--foreground)" }} /><div className="grid grid-cols-2 gap-2 mb-3">{(["positive", "negative"] as const).map((item) => <button key={item} onClick={() => setType(item)} className="rounded-lg py-2 text-xs font-medium" style={type === item ? { backgroundColor: item === "positive" ? "var(--primary)" : "#C4603A", color: "white" } : { backgroundColor: "var(--muted)", color: "var(--muted-foreground)" }}>{item === "positive" ? "✦ Build" : "✕ Break"}</button>)}</div><div className="flex gap-2 mb-3">{(["daily", "weekly", "monthly"] as const).map((item) => <button key={item} onClick={() => setFrequency(item)} className="flex-1 rounded-lg py-2 text-xs font-medium capitalize" style={frequency === item ? { backgroundColor: "var(--primary)", color: "var(--primary-foreground)" } : { backgroundColor: "var(--muted)", color: "var(--muted-foreground)" }}>{item}</button>)}</div>{frequency === "weekly" && <select value={weekDay} onChange={(e) => setWeekDay(Number(e.target.value))} className="mb-3 w-full rounded-lg border px-3 py-2 text-sm" style={{ backgroundColor: "var(--background)", borderColor: "var(--border)", color: "var(--foreground)" }}>{DAY_LABELS.map((day, index) => <option key={day} value={index}>{day}</option>)}</select>}{frequency === "monthly" && <input value={monthDay} onChange={(e) => setMonthDay(Number(e.target.value))} type="number" min={1} max={31} className="mb-3 w-full rounded-lg border px-3 py-2 text-sm" style={{ backgroundColor: "var(--background)", borderColor: "var(--border)", color: "var(--foreground)" }} /> }<div className="flex gap-2 mb-4"><input value={target} onChange={(e) => setTarget(e.target.value)} type="number" min={1} placeholder="Target" className="w-24 rounded-lg border px-3 py-2 text-sm" style={{ backgroundColor: "var(--background)", borderColor: "var(--border)", color: "var(--foreground)" }} /><input value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="Unit" className="flex-1 rounded-lg border px-3 py-2 text-sm" style={{ backgroundColor: "var(--background)", borderColor: "var(--border)", color: "var(--foreground)" }} /></div><button onClick={save} className="w-full rounded-lg py-2.5 text-sm font-medium" style={{ backgroundColor: "var(--primary)", color: "var(--primary-foreground)" }}>Save changes</button></div>;
}

function AddHabitForm({ onAdd, onCancel }: {
  onAdd: (h: Omit<Habit, "id" | "completedDates" | "createdAt">) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("🌿");
  const [type, setType] = useState<HabitType>("positive");
  const [frequency, setFrequency] = useState<Frequency>("daily");
  const [weekDay, setWeekDay] = useState(1);
  const [monthDay, setMonthDay] = useState(1);
  const [target, setTarget] = useState("");
  const [unit, setUnit] = useState("");

  const submit = () => {
    if (!name.trim()) return;
    onAdd({
      name: name.trim(), icon, type, frequency,
      ...(frequency === "weekly" ? { weekDay } : {}),
      ...(frequency === "monthly" ? { monthDay } : {}),
      ...(target ? { target: parseInt(target), unit: unit.trim() || undefined } : {}),
      progressLog: target ? {} : undefined,
    });
  };

  return (
    <div className="rounded-xl border p-4" style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}>
      <div className="mb-3 flex items-center justify-between"><p className="font-display text-lg" style={{ color: "var(--foreground)" }}>New habit</p><button onClick={onCancel} aria-label="Close new habit" className="text-xl leading-none" style={{ color: "var(--muted-foreground)" }}>×</button></div>

      {/* Icon picker */}
      <div className="mb-3 grid max-h-20 grid-cols-8 gap-1.5 overflow-y-auto pr-1">
        {HABIT_ICONS.map((ic) => (
          <button key={ic} onClick={() => setIcon(ic)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-base transition-all"
            style={icon === ic ? { backgroundColor: "var(--primary)" } : { backgroundColor: "var(--muted)" }}>
            {ic}
          </button>
        ))}
      </div>

      {/* Name */}
      <input type="text" placeholder="Habit name..." value={name} onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && submit()}
        className="mb-3 w-full rounded-lg border px-3 py-2 text-sm outline-none"
        style={{ backgroundColor: "var(--background)", borderColor: "var(--border)", color: "var(--foreground)" }}
        autoFocus />

      {/* Type */}
      <div className="mb-3">
        <label className="text-xs font-medium tracking-widest uppercase mb-2 block" style={{ color: "var(--muted-foreground)" }}>Type</label>
        <div className="flex gap-2">
          {(["positive", "negative"] as const).map((t) => (
            <button key={t} onClick={() => setType(t)}
              className="flex-1 py-2 rounded-lg text-sm font-medium border transition-all capitalize"
              style={type === t
                ? { backgroundColor: t === "positive" ? "var(--primary)" : "#C4603A", color: "white", borderColor: "transparent" }
                : { backgroundColor: "var(--muted)", color: "var(--muted-foreground)", borderColor: "transparent" }}>
              {t === "positive" ? "✦ Build" : "✕ Break"}
            </button>
          ))}
        </div>
        <p className="text-xs mt-1.5" style={{ color: "var(--muted-foreground)" }}>
          {type === "positive" ? "Track a habit you want to build." : "Track a habit you want to break — check it when you resist."}
        </p>
      </div>

      {/* Frequency */}
      <div className="mb-3">
        <label className="text-xs font-medium tracking-widest uppercase mb-2 block" style={{ color: "var(--muted-foreground)" }}>Frequency</label>
        <div className="flex gap-2">
          {(["daily", "weekly", "monthly"] as const).map((f) => (
            <button key={f} onClick={() => setFrequency(f)}
              className="flex-1 py-2 rounded-lg text-sm font-medium transition-all capitalize"
              style={frequency === f
                ? { backgroundColor: "var(--primary)", color: "var(--primary-foreground)" }
                : { backgroundColor: "var(--muted)", color: "var(--muted-foreground)" }}>
              {f}
            </button>
          ))}
        </div>
        {frequency === "weekly" && (
          <select value={weekDay} onChange={(e) => setWeekDay(Number(e.target.value))}
            className="mt-2 w-full px-3 py-2 rounded-lg text-sm border outline-none"
            style={{ backgroundColor: "var(--background)", borderColor: "var(--border)", color: "var(--foreground)" }}>
            {DAY_LABELS.map((d, i) => <option key={i} value={i}>{d}</option>)}
          </select>
        )}
        {frequency === "monthly" && (
          <input type="number" min={1} max={31} value={monthDay} onChange={(e) => setMonthDay(Number(e.target.value))}
            placeholder="Day of month (1–31)"
            className="mt-2 w-full px-3 py-2 rounded-lg text-sm border outline-none"
            style={{ backgroundColor: "var(--background)", borderColor: "var(--border)", color: "var(--foreground)" }} />
        )}
      </div>

      {/* Target */}
      <div className="mb-4">
        <label className="text-xs font-medium tracking-widest uppercase mb-2 block" style={{ color: "var(--muted-foreground)" }}>Target <span style={{ color: "var(--border)" }}>(optional)</span></label>
        <div className="flex gap-2">
          <input type="number" min={1} placeholder="e.g. 8" value={target} onChange={(e) => setTarget(e.target.value)}
            className="w-24 px-3 py-2 rounded-lg text-sm border outline-none"
            style={{ backgroundColor: "var(--background)", borderColor: "var(--border)", color: "var(--foreground)" }} />
          <input type="text" placeholder="unit (e.g. glasses, min)" value={unit} onChange={(e) => setUnit(e.target.value)}
            className="flex-1 px-3 py-2 rounded-lg text-sm border outline-none"
            style={{ backgroundColor: "var(--background)", borderColor: "var(--border)", color: "var(--foreground)" }} />
        </div>
      </div>

      <div className="flex gap-2">
        <button onClick={submit}
          className="flex-1 py-2.5 rounded-lg text-sm font-medium hover:opacity-90 transition-opacity"
          style={{ backgroundColor: "var(--primary)", color: "var(--primary-foreground)" }}>
          Add habit
        </button>
        <button onClick={onCancel}
          className="px-4 py-2.5 rounded-lg text-sm font-medium"
          style={{ backgroundColor: "var(--muted)", color: "var(--muted-foreground)" }}>
          Cancel
        </button>
      </div>
    </div>
  );
}

// ─── Gym Tab ────────────────────────────────────────────────────────────────

function AddExerciseForm({ onAdd }: { onAdd: (draft: { name: string; muscleGroup: string; sets: number; reps: number; unit: string; comment: string }) => void }) {
  const [name, setName] = useState("");
  const [sets, setSets] = useState("4");
  const [reps, setReps] = useState("8");
  const [unit, setUnit] = useState("kg");
  const [muscleGroup, setMuscleGroup] = useState("");
  const [comment, setComment] = useState("");
  const submit = () => {
    if (!name.trim()) return;
    onAdd({ name: name.trim(), sets: Number(sets) || 1, reps: Number(reps) || 1, unit: unit.trim() || "kg", comment: comment.trim(), muscleGroup });
    setName(""); setComment("");
  };
  return (
    <div className="rounded-xl border p-3" style={{ backgroundColor: "var(--setup-background)", borderColor: "var(--setup-border)" }}>
      <p className="mb-2 text-[10px] font-medium tracking-[0.18em] uppercase" style={{ color: "var(--setup-accent)" }}>Assign new exercise</p>
      <div className="space-y-2">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Exercise name" className="w-full rounded-lg border px-3 py-2 text-sm outline-none" style={{ backgroundColor: "var(--card)", borderColor: "var(--setup-border)", color: "var(--foreground)" }} />
        <div className="grid grid-cols-3 gap-2">
          <input value={sets} onChange={(e) => setSets(e.target.value)} type="number" min={1} placeholder="Sets" className="rounded-lg border px-2 py-2 text-sm outline-none" style={{ backgroundColor: "var(--card)", borderColor: "var(--setup-border)", color: "var(--foreground)" }} />
          <input value={reps} onChange={(e) => setReps(e.target.value)} type="number" min={1} placeholder="Reps" className="rounded-lg border px-2 py-2 text-sm outline-none" style={{ backgroundColor: "var(--card)", borderColor: "var(--setup-border)", color: "var(--foreground)" }} />
          <input value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="kg" className="rounded-lg border px-2 py-2 text-sm outline-none" style={{ backgroundColor: "var(--card)", borderColor: "var(--setup-border)", color: "var(--foreground)" }} />
        </div>
        <input value={muscleGroup} onChange={(e) => setMuscleGroup(e.target.value)} placeholder="Muscle group (optional)" className="w-full rounded-lg border px-3 py-2 text-sm outline-none" style={{ backgroundColor: "var(--card)", borderColor: "var(--setup-border)", color: "var(--foreground)" }} />
        <input value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Form note, stronger side, or cue (optional)" className="w-full rounded-lg border px-3 py-2 text-sm outline-none" style={{ backgroundColor: "var(--card)", borderColor: "var(--setup-border)", color: "var(--foreground)" }} />
        <button onClick={submit} className="w-full rounded-lg py-2 text-sm font-medium" style={{ backgroundColor: "var(--setup-accent)", color: "var(--primary-foreground)" }}>Assign to this day</button>
      </div>
    </div>
  );
}

function GymExerciseEditor({ exercise, onSave, onDelete }: { exercise: GymExercise; onSave: (changes: Partial<GymExercise>) => void; onDelete: () => void }) {
  const [name, setName] = useState(exercise.name);
  const [sets, setSets] = useState(String(exercise.sets));
  const [reps, setReps] = useState(String(exercise.reps));
  const [unit, setUnit] = useState(exercise.unit);
  const [muscleGroup, setMuscleGroup] = useState(exercise.muscleGroup ?? "");
  const [comment, setComment] = useState(exercise.comment ?? "");

  return (
    <div className="gym-editor-card rounded-xl border p-3" style={{ borderColor: "var(--border)", backgroundColor: "var(--background)" }}>
      <p className="mb-3 text-[10px] font-medium tracking-[0.18em] uppercase" style={{ color: "var(--muted-foreground)" }}>Edit assigned exercise</p>
      <div className="space-y-2">
        <input value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-lg border px-3 py-2 text-sm outline-none" style={{ backgroundColor: "var(--card)", borderColor: "var(--border)", color: "var(--foreground)" }} />
        <div className="grid grid-cols-3 gap-2">
          <input value={sets} onChange={(e) => setSets(e.target.value)} type="number" min={1} aria-label="Assigned sets" className="rounded-lg border px-2 py-2 text-sm outline-none" style={{ backgroundColor: "var(--card)", borderColor: "var(--border)", color: "var(--foreground)" }} />
          <input value={reps} onChange={(e) => setReps(e.target.value)} type="number" min={1} aria-label="Assigned reps" className="rounded-lg border px-2 py-2 text-sm outline-none" style={{ backgroundColor: "var(--card)", borderColor: "var(--border)", color: "var(--foreground)" }} />
          <input value={unit} onChange={(e) => setUnit(e.target.value)} aria-label="Weight unit" className="rounded-lg border px-2 py-2 text-sm outline-none" style={{ backgroundColor: "var(--card)", borderColor: "var(--border)", color: "var(--foreground)" }} />
        </div>
        <input value={muscleGroup} onChange={(e) => setMuscleGroup(e.target.value)} placeholder="Muscle group" aria-label="Muscle group" className="w-full rounded-lg border px-3 py-2 text-sm outline-none" style={{ backgroundColor: "var(--card)", borderColor: "var(--border)", color: "var(--foreground)" }} />
        <textarea value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Important note for future sessions" rows={2} className="w-full resize-none rounded-lg border px-3 py-2 text-sm outline-none" style={{ backgroundColor: "var(--card)", borderColor: "var(--border)", color: "var(--foreground)" }} />
        <div className="flex gap-2"><button onClick={() => onSave({ name: name.trim() || exercise.name, muscleGroup: muscleGroup || undefined, sets: Number(sets) || exercise.sets, reps: Number(reps) || exercise.reps, unit: unit.trim() || exercise.unit, comment: comment.trim() })} className="flex-1 rounded-lg py-2 text-sm font-medium" style={{ backgroundColor: "var(--primary)", color: "var(--primary-foreground)" }}>Save changes</button><button onClick={onDelete} className="rounded-lg px-3 py-2 text-sm font-medium" style={{ backgroundColor: "#FEE2E2", color: "#991B1B" }}>Remove</button></div>
      </div>
    </div>
  );
}

function GymExerciseCard({ exercise, today, onSave }: { exercise: GymExercise; today: string; onSave: (exerciseId: string, sets: GymSetEntry[], comment: string) => void }) {
  const session = exercise.logs.find((log) => log.date === today);
  const previous = exercise.logs.filter((log) => log.date < today).at(-1);
  const previousNotes = exercise.logs.filter((log) => log.date < today && log.comment?.trim()).sort((a, b) => b.date.localeCompare(a.date));
  const best = gymExerciseBest(exercise);
  const initialSets = session?.sets ?? Array.from({ length: exercise.sets }, (_, index) => ({ id: `set-${exercise.id}-${index}`, weight: previous?.sets[index]?.weight ?? best, reps: previous?.sets[index]?.reps ?? exercise.reps, completed: false }));
  const [sets, setSets] = useState(initialSets);
  const [comment, setComment] = useState(session?.comment ?? "");
  const [showSavedNotes, setShowSavedNotes] = useState(false);
  useEffect(() => { setSets(initialSets); setComment(session?.comment ?? ""); }, [today, exercise.id, exercise.sets, exercise.comment, session?.id]);
  const done = sets.length > 0 && sets.every((set) => set.completed);
  return (
    <div className="gym-exercise-card rounded-xl border p-3" style={{ borderColor: done ? "var(--primary)" : "var(--border)", backgroundColor: "var(--background)" }}>
      <div className="mb-3 flex items-start justify-between gap-2">
        <div className="min-w-0"><div className="flex flex-wrap items-center gap-1.5"><p className="text-sm font-medium" style={{ color: "var(--foreground)" }}>{exercise.name}</p>{exercise.muscleGroup && <span className="rounded-full px-2 py-0.5 text-[10px] font-medium" style={{ backgroundColor: "var(--muted)", color: "var(--muted-foreground)" }}>{exercise.muscleGroup}</span>}</div><p className="text-[11px]" style={{ color: "var(--muted-foreground)" }}>{done ? "Exercise complete" : `${sets.filter((set) => set.completed).length}/${sets.length} sets complete`} · Best {best || 0} {exercise.unit}</p>{exercise.comment && <p className="mt-1 text-xs" style={{ color: "var(--foreground)" }}><strong>Important note:</strong> {exercise.comment}</p>}</div>
      </div>
      <div className="space-y-2">
        {sets.map((set, index) => (
          <div key={set.id} className="grid grid-cols-[auto_1fr_1fr_auto] items-end gap-2 rounded-lg p-2" style={{ backgroundColor: "var(--card)" }}>
            <span className="pb-2 text-xs font-medium" style={{ color: "var(--muted-foreground)" }}>Set {index + 1}</span>
            <label className="text-[10px] uppercase" style={{ color: "var(--muted-foreground)" }}>Weight<input value={set.weight || ""} onChange={(e) => setSets(sets.map((item, i) => i === index ? { ...item, weight: Number(e.target.value) } : item))} type="number" step="0.5" className="mt-1 w-full rounded-md border px-2 py-1.5 text-sm outline-none" style={{ backgroundColor: "var(--background)", borderColor: "var(--border)", color: "var(--foreground)" }} /></label>
            <label className="text-[10px] uppercase" style={{ color: "var(--muted-foreground)" }}>Reps<input value={set.reps || ""} onChange={(e) => setSets(sets.map((item, i) => i === index ? { ...item, reps: Number(e.target.value) } : item))} type="number" min={1} className="mt-1 w-full rounded-md border px-2 py-1.5 text-sm outline-none" style={{ backgroundColor: "var(--background)", borderColor: "var(--border)", color: "var(--foreground)" }} /></label>
            <button onClick={() => setSets(sets.map((item, i) => i === index ? { ...item, completed: !item.completed } : item))} className="mb-1 flex h-7 w-7 items-center justify-center rounded-full border-2" style={set.completed ? { backgroundColor: "var(--primary)", borderColor: "var(--primary)" } : { borderColor: "var(--border)" }}>{set.completed && <span className="text-xs text-white">✓</span>}</button>
          </div>
        ))}
      </div>
      <textarea value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Session note: form, balance, or how this felt" rows={2} className="mt-3 w-full resize-none rounded-lg border px-3 py-2 text-sm outline-none" style={{ backgroundColor: "var(--card)", borderColor: "var(--border)", color: "var(--foreground)" }} />
      <div className="mt-2 flex items-center justify-between gap-2"><div className="min-w-0 text-[11px]" style={{ color: "var(--muted-foreground)" }}>{session?.comment ? <span><strong style={{ color: "var(--foreground)" }}>Saved note:</strong> {session.comment}</span> : <span>No note added for this session</span>}</div><button onClick={() => onSave(exercise.id, sets, comment)} className="rounded-lg px-3 py-2 text-xs font-medium" style={{ backgroundColor: done ? "var(--accent)" : "var(--primary)", color: "var(--primary-foreground)" }}>{done ? "Submit Exercise" : "Save sets"}</button></div>
      {previousNotes.length > 0 && <div className="mt-3 border-t pt-2" style={{ borderColor: "var(--border)" }}><button onClick={() => setShowSavedNotes(!showSavedNotes)} className="flex w-full items-center justify-between text-left text-xs font-medium" style={{ color: "var(--foreground)" }}><span>Saved notes ({previousNotes.length})</span><span>{showSavedNotes ? "▴" : "▾"}</span></button>{showSavedNotes && <div className="mt-2 space-y-2">{previousNotes.map((note) => <div key={note.id} className="rounded-lg p-2" style={{ backgroundColor: "var(--card)" }}><p className="text-[10px] font-medium uppercase tracking-wide" style={{ color: "var(--muted-foreground)" }}>{note.date || "Date unavailable"}</p><p className="mt-1 text-xs" style={{ color: "var(--foreground)" }}>{note.comment}</p></div>)}</div>}</div>}
    </div>
  );
}

function GymDayAnalysis({ day, today }: { day: GymDay; today: string }) {
  const sessions = day.exercises.flatMap((exercise) => exercise.logs.filter((log) => log.date === today));
  const completed = day.exercises.length > 0 && day.exercises.every((exercise) => exercise.logs.some((log) => log.date === today && log.sets.length > 0 && log.sets.every((set) => set.completed)));
  const volume = sessions.reduce((sum, log) => sum + log.sets.filter((set) => set.completed).reduce((setSum, set) => setSum + set.weight * set.reps, 0), 0);
  const completedSets = sessions.reduce((sum, log) => sum + log.sets.filter((set) => set.completed).length, 0);
  const completedExercises = day.exercises.filter((exercise) => exercise.logs.some((log) => log.date === today && log.sets.length > 0 && log.sets.every((set) => set.completed))).length;
  return <div className="rounded-xl border p-4" style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}><div className="flex items-center justify-between"><p className="font-display text-base" style={{ color: "var(--foreground)" }}>Day analysis</p><span className="text-xs font-medium" style={{ color: completed ? "var(--primary)" : "var(--muted-foreground)" }}>{completed ? "Complete" : `${completedExercises}/${day.exercises.length} exercises complete`}</span></div><div className="mt-3 grid grid-cols-3 gap-2 text-center"><div><p className="font-display text-xl" style={{ color: "var(--primary)" }}>{volume.toLocaleString()}</p><p className="text-[10px]" style={{ color: "var(--muted-foreground)" }}>volume</p></div><div><p className="font-display text-xl" style={{ color: "var(--primary)" }}>{completedSets}</p><p className="text-[10px]" style={{ color: "var(--muted-foreground)" }}>sets done</p></div><div><p className="font-display text-xl" style={{ color: "var(--primary)" }}>{day.exercises.length}</p><p className="text-[10px]" style={{ color: "var(--muted-foreground)" }}>planned</p></div></div></div>;
}

function GymCardioScreen({ day, today, onSave, onBack }: { day: GymDay; today: string; onSave: (entry: GymCardioEntry) => void; onBack: () => void }) {
  const existing = day.cardio?.find((entry) => entry.date === today);
  const [machine, setMachine] = useState(existing?.machine ?? "");
  const [minutes, setMinutes] = useState(String(existing?.minutes ?? ""));
  const [kilometers, setKilometers] = useState(String(existing?.kilometers ?? ""));
  const [calories, setCalories] = useState(String(existing?.calories ?? ""));
  const save = () => onSave({ id: existing?.id ?? `cardio-${Date.now()}`, date: today, machine: machine.trim() || "Unknown machine", minutes: Number(minutes) || 0, kilometers: Number(kilometers) || 0, calories: Number(calories) || 0 });
  return <div className="rounded-[22px] border p-4" style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}><div className="mb-4 flex items-center justify-between"><div><p className="font-display text-xl" style={{ color: "var(--foreground)" }}>Cardio session</p><p className="text-xs" style={{ color: "var(--muted-foreground)" }}>{day.name} · {today}</p></div><button onClick={onBack} className="rounded-lg px-3 py-2 text-xs font-medium" style={{ backgroundColor: "var(--muted)", color: "var(--muted-foreground)" }}>Back to workout</button></div><div className="space-y-3"><input value={machine} onChange={(e) => setMachine(e.target.value)} placeholder="Machine used" className="w-full rounded-lg border px-3 py-2 text-sm outline-none" style={{ backgroundColor: "var(--background)", borderColor: "var(--border)", color: "var(--foreground)" }} /><div className="grid grid-cols-3 gap-2"><input value={minutes} onChange={(e) => setMinutes(e.target.value)} type="number" min={0} placeholder="Minutes" className="rounded-lg border px-2 py-2 text-sm outline-none" style={{ backgroundColor: "var(--background)", borderColor: "var(--border)", color: "var(--foreground)" }} /><input value={kilometers} onChange={(e) => setKilometers(e.target.value)} type="number" min={0} step="0.1" placeholder="Km" className="rounded-lg border px-2 py-2 text-sm outline-none" style={{ backgroundColor: "var(--background)", borderColor: "var(--border)", color: "var(--foreground)" }} /><input value={calories} onChange={(e) => setCalories(e.target.value)} type="number" min={0} placeholder="Calories" className="rounded-lg border px-2 py-2 text-sm outline-none" style={{ backgroundColor: "var(--background)", borderColor: "var(--border)", color: "var(--foreground)" }} /></div><button onClick={save} className="w-full rounded-lg py-2.5 text-sm font-medium" style={{ backgroundColor: "var(--primary)", color: "var(--primary-foreground)" }}>Save cardio</button></div></div>;
}

function GymHistory({ splits, selectedSplitId, selectedDayId }: { splits: GymSplit[]; selectedSplitId: string; selectedDayId: string }) {
  const [scope, setScope] = useState<"all" | "split" | "day">("day");
  const selectedSplit = splits.find((split) => split.id === selectedSplitId);
  const selectedDay = selectedSplit?.days.find((day) => day.id === selectedDayId);
  const records = splits.flatMap((split) => split.days.map((day) => ({ split, day, dates: Array.from(new Set([...(day.submissions ?? []), ...(day.cardio ?? []).map((entry) => entry.date), ...day.exercises.flatMap((exercise) => exercise.logs.map((log) => log.date))])) })))
    .filter(({ split, day }) => scope === "all" || (scope === "split" && split.id === selectedSplitId) || (scope === "day" && split.id === selectedSplitId && day.id === selectedDayId))
    .flatMap(({ split, day, dates }) => dates.map((date) => ({ split, day, date }))).sort((a, b) => b.date.localeCompare(a.date));

  return <div className="rounded-xl border p-4" style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}>
    <div className="mb-3 flex items-center justify-between gap-2"><div><p className="font-display text-base" style={{ color: "var(--foreground)" }}>Workout history</p><p className="text-xs" style={{ color: "var(--muted-foreground)" }}>{scope === "all" ? "Every split and workout day" : scope === "split" ? `${selectedSplit?.name ?? "Selected split"} history` : `${selectedSplit?.name ?? "Split"} · ${selectedDay?.name ?? "Selected day"}`}</p></div><span className="text-xs" style={{ color: "var(--muted-foreground)" }}>{records.length} session{records.length === 1 ? "" : "s"}</span></div>
    <div className="mb-4 grid grid-cols-3 gap-1 rounded-lg p-1" style={{ backgroundColor: "var(--muted)" }}>{(["all", "split", "day"] as const).map((item) => <button key={item} onClick={() => setScope(item)} className="rounded-md py-2 text-xs font-medium capitalize" style={scope === item ? { backgroundColor: "var(--card)", color: "var(--foreground)" } : { color: "var(--muted-foreground)" }}>{item === "all" ? "All workouts" : item === "split" ? "This split" : "This day"}</button>)}</div>
    {records.length === 0 ? <p className="rounded-lg p-4 text-sm" style={{ backgroundColor: "var(--muted)", color: "var(--muted-foreground)" }}>No saved workout sessions in this view yet.</p> : <div className="space-y-3">{records.map(({ split, day, date }) => { const exerciseLogs = day.exercises.map((exercise) => ({ exercise, log: exercise.logs.find((log) => log.date === date) })).filter((item) => item.log); const cardio = day.cardio?.find((entry) => entry.date === date); return <div key={`${split.id}-${day.id}-${date}`} className="overflow-hidden rounded-lg border" style={{ borderColor: "var(--border)" }}><div className="flex items-center justify-between px-3 py-2" style={{ backgroundColor: "var(--muted)" }}><div><p className="text-sm font-medium" style={{ color: "var(--foreground)" }}>{split.name} · {day.name}</p><p className="text-[11px]" style={{ color: "var(--muted-foreground)" }}>{date}</p></div>{cardio && <span className="text-[10px]" style={{ color: "var(--primary)" }}>Cardio included</span>}</div><div className="overflow-x-auto"><table className="w-full min-w-[560px] text-left text-xs"><thead><tr className="border-b" style={{ borderColor: "var(--border)", color: "var(--muted-foreground)" }}><th className="px-3 py-2 font-medium">Exercise</th><th className="px-3 py-2 font-medium">Sets</th><th className="px-3 py-2 font-medium">Comments</th></tr></thead><tbody>{exerciseLogs.map(({ exercise, log }) => <tr key={exercise.id} className="border-b last:border-0" style={{ borderColor: "var(--border)" }}><td className="px-3 py-2 align-top font-medium" style={{ color: "var(--foreground)" }}>{exercise.name}</td><td className="px-3 py-2 align-top" style={{ color: "var(--foreground)" }}>{log!.sets.filter((set) => set.completed).map((set, index) => <div key={set.id}>#{index + 1} {set.weight} {exercise.unit} × {set.reps}</div>)}</td><td className="px-3 py-2 align-top" style={{ color: "var(--muted-foreground)" }}>{log!.comment || "—"}</td></tr>)}</tbody></table></div>{cardio && <p className="border-t px-3 py-2 text-xs" style={{ borderColor: "var(--border)", color: "var(--muted-foreground)" }}>Cardio: {cardio.machine}, {cardio.minutes} min, {cardio.kilometers} km, {cardio.calories} cal</p>}</div>})}</div>}
  </div>;
}

function GymTab({ splits, onChange, onAddSplit, today }: {
  splits: GymSplit[];
  onChange: (next: GymSplit[]) => void;
  onAddSplit: () => void;
  today: string;
}) {
  const [selectedSplitId, setSelectedSplitId] = useState<string>(splits[0]?.id ?? "");
  const [selectedDayId, setSelectedDayId] = useState<string>(splits[0]?.days[0]?.id ?? "");
  const [editingDay, setEditingDay] = useState(false);
  const [showCardio, setShowCardio] = useState(false);
  const selectedSplit = splits.find((split) => split.id === selectedSplitId) ?? splits[0];
  const selectedDay = selectedSplit?.days.find((day) => day.id === selectedDayId) ?? selectedSplit?.days[0];
  const completedExercises = selectedDay?.exercises.filter((exercise) => exercise.logs.some((log) => log.date === today && log.sets.length > 0 && log.sets.every((set) => set.completed))).length ?? 0;
  const workoutPct = selectedDay?.exercises.length ? Math.round((completedExercises / selectedDay.exercises.length) * 100) : 0;

  useEffect(() => {
    if (!selectedSplit && splits[0]) setSelectedSplitId(splits[0].id);
    if (splits[0] && !splits.some((split) => split.id === selectedSplitId)) setSelectedSplitId(splits[0].id);
  }, [selectedSplitId, splits, selectedSplit]);
  useEffect(() => { if (selectedSplit && !selectedSplit.days.some((day) => day.id === selectedDayId)) setSelectedDayId(selectedSplit.days[0]?.id ?? ""); }, [selectedDayId, selectedSplit]);

  const updateSplit = (nextSplit: GymSplit) => {
    onChange(splits.map((split) => (split.id === nextSplit.id ? nextSplit : split)));
  };

  const addDay = () => {
    if (!selectedSplit) return;
    updateSplit({
      ...selectedSplit,
      days: [...selectedSplit.days, { id: `day-${Date.now()}`, name: `Day ${selectedSplit.days.length + 1}`, exercises: [] }],
    });
  };

  const addExerciseToDay = (dayId: string, draft: { name: string; muscleGroup: string; sets: number; reps: number; unit: string; comment: string }) => {
    if (!selectedSplit) return;
    updateSplit({
      ...selectedSplit,
      days: selectedSplit.days.map((day) =>
        day.id !== dayId ? day : {
          ...day,
          exercises: [...day.exercises, { id: `ex-${Date.now()}`, name: draft.name, muscleGroup: draft.muscleGroup || undefined, sets: draft.sets, reps: draft.reps, unit: draft.unit, comment: draft.comment, logs: [] }],
        }
      ),
    });
  };

  const updateExercise = (dayId: string, exerciseId: string, changes: Partial<GymExercise>) => {
    if (!selectedSplit) return;
    updateSplit({
      ...selectedSplit,
      days: selectedSplit.days.map((day) => day.id !== dayId ? day : {
        ...day,
        exercises: day.exercises.map((exercise) => exercise.id !== exerciseId ? exercise : { ...exercise, ...changes }),
      }),
    });
  };

  const logExercise = (dayId: string, exerciseId: string, loggedSets: GymSetEntry[], comment: string) => {
    if (!selectedSplit) return;
    updateSplit({
      ...selectedSplit,
      days: selectedSplit.days.map((day) => day.id !== dayId ? day : {
        ...day,
        exercises: day.exercises.map((exercise) => {
          if (exercise.id !== exerciseId) return exercise;
          const entry: GymLogEntry = { id: `log-${Date.now()}`, date: today, splitId: selectedSplit.id, dayId, sets: loggedSets, comment };
          const nextLogs = [...exercise.logs.filter((log) => log.date !== today), entry].sort((a, b) => a.date.localeCompare(b.date));
          return { ...exercise, logs: nextLogs };
        }),
      }),
    });
  };

  const deleteExercise = (dayId: string, exerciseId: string) => {
    if (!selectedSplit) return;
    updateSplit({
      ...selectedSplit,
      days: selectedSplit.days.map((day) => day.id !== dayId ? day : {
        ...day,
        exercises: day.exercises.filter((exercise) => exercise.id !== exerciseId),
      }),
    });
  };

  const deleteDay = (dayId: string) => {
    if (!selectedSplit || selectedSplit.days.length <= 1) return;
    updateSplit({
      ...selectedSplit,
      days: selectedSplit.days.filter((day) => day.id !== dayId),
    });
  };

  const renameSplit = (splitId: string) => {
    const nextName = window.prompt("Split name:", splits.find((split) => split.id === splitId)?.name ?? "PPL");
    if (!nextName) return;
    onChange(splits.map((split) => split.id === splitId ? { ...split, name: nextName.trim() || split.name } : split));
  };

  const deleteSplit = (splitId: string) => {
    const split = splits.find((item) => item.id === splitId);
    if (!split || !window.confirm(`Delete ${split.name} and all its workout history?`)) return;
    onChange(splits.filter((item) => item.id !== splitId));
  };

  const submitDay = () => {
    if (!selectedSplit || !selectedDay) return;
    updateSplit({ ...selectedSplit, days: selectedSplit.days.map((day) => day.id === selectedDay.id ? { ...day, submissions: Array.from(new Set([...(day.submissions ?? []), today])) } : day) });
  };

  const saveCardio = (entry: GymCardioEntry) => {
    if (!selectedSplit || !selectedDay) return;
    updateSplit({ ...selectedSplit, days: selectedSplit.days.map((day) => day.id === selectedDay.id ? { ...day, cardio: [...(day.cardio ?? []).filter((item) => item.date !== today), entry] } : day) });
    setShowCardio(false);
  };

  return (
    <div className="gym-surface flex-1 flex flex-col">
      <div className="gym-panel rounded-xl border p-3" style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}>
        <div className="flex items-center gap-2 overflow-x-auto">
          {splits.map((split) => (
            <button key={split.id} onClick={() => setSelectedSplitId(split.id)} className="whitespace-nowrap rounded-full px-3 py-2 text-xs font-medium" style={selectedSplit?.id === split.id ? { backgroundColor: "var(--primary)", color: "var(--primary-foreground)" } : { backgroundColor: "var(--muted)", color: "var(--muted-foreground)" }}>
              {split.name}
            </button>
          ))}
          <button onClick={onAddSplit} className="rounded-full px-3 py-2 text-xs font-medium" style={{ backgroundColor: "var(--muted)", color: "var(--muted-foreground)" }}>+ Split</button>
        </div>
      </div>

      {selectedSplit ? (
        <>
          {showCardio && selectedDay ? <GymCardioScreen day={selectedDay} today={today} onSave={saveCardio} onBack={() => setShowCardio(false)} /> : <>
          <div className="gym-panel-header">
            <p className="font-display text-2xl" style={{ color: "var(--foreground)" }}>{selectedSplit.name}</p>
            <div className="gym-actions"><button onClick={() => renameSplit(selectedSplit.id)} className="gym-action rounded-lg px-2.5 py-1.5 text-xs font-medium" style={{ backgroundColor: "var(--muted)", color: "var(--muted-foreground)" }}>Rename</button><button onClick={() => deleteSplit(selectedSplit.id)} className="gym-action rounded-lg px-2.5 py-1.5 text-xs font-medium" style={{ backgroundColor: "#FEE2E2", color: "#991B1B" }}>Delete split</button></div>
          </div>

          <div className="gym-day-tabs">{selectedSplit.days.map((day) => <button key={day.id} onClick={() => setSelectedDayId(day.id)} className="whitespace-nowrap rounded-lg px-3 py-2 text-xs font-medium" style={selectedDay?.id === day.id ? { backgroundColor: "var(--primary)", color: "var(--primary-foreground)" } : { backgroundColor: "var(--muted)", color: "var(--muted-foreground)" }}>{day.name}</button>)}<button onClick={addDay} className="whitespace-nowrap rounded-lg border border-dashed px-3 py-2 text-xs font-medium" style={{ borderColor: "var(--border)", color: "var(--muted-foreground)" }}>+ Add day</button></div>
          {selectedDay && <div className="gym-panel rounded-[22px] border p-3" style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}>
            <div className="gym-panel-header mb-3"><div><p className="font-display text-xl" style={{ color: "var(--foreground)" }}>{selectedDay.name}</p><p className="text-xs" style={{ color: "var(--muted-foreground)" }}>Workout session · {today}</p></div><div className="gym-actions"><button onClick={() => setEditingDay(!editingDay)} className="gym-action rounded-lg px-2.5 py-1.5 text-[11px] font-medium" style={{ backgroundColor: "var(--muted)", color: "var(--muted-foreground)" }}>{editingDay ? "Done editing" : "Edit exercises"}</button>{editingDay && <button onClick={() => { const name = window.prompt("Day name:", selectedDay.name); if (name?.trim()) updateSplit({ ...selectedSplit, days: selectedSplit.days.map((day) => day.id === selectedDay.id ? { ...day, name: name.trim() } : day) }); }} className="gym-action rounded-lg px-2.5 py-1.5 text-[11px] font-medium" style={{ backgroundColor: "var(--muted)", color: "var(--muted-foreground)" }}>Rename</button>}{editingDay && selectedSplit.days.length > 1 && <button onClick={() => deleteDay(selectedDay.id)} className="gym-action rounded-lg px-2.5 py-1.5 text-[11px] font-medium" style={{ backgroundColor: "#FEE2E2", color: "#991B1B" }}>Delete</button>}</div></div>
            <div className="mb-3 rounded-lg p-2.5" style={{ backgroundColor: "var(--muted)" }}><div className="flex items-center justify-between text-xs"><span style={{ color: "var(--muted-foreground)" }}>Workout day progress</span><strong style={{ color: "var(--primary)" }}>{completedExercises}/{selectedDay.exercises.length}</strong></div><div className="mt-1.5 h-1.5 overflow-hidden rounded-full" style={{ backgroundColor: "var(--border)" }}><div className="h-full rounded-full" style={{ width: `${workoutPct}%`, backgroundColor: "var(--primary)" }} /></div></div>
            <div className="space-y-3">{editingDay && <AddExerciseForm onAdd={(draft) => addExerciseToDay(selectedDay.id, draft)} />}{selectedDay.exercises.length === 0 ? <p className="text-sm" style={{ color: "var(--muted-foreground)" }}>No exercises assigned to this day yet.</p> : selectedDay.exercises.map((exercise) => editingDay ? <GymExerciseEditor key={exercise.id} exercise={exercise} onSave={(changes) => updateExercise(selectedDay.id, exercise.id, changes)} onDelete={() => deleteExercise(selectedDay.id, exercise.id)} /> : <GymExerciseCard key={exercise.id} exercise={exercise} today={today} onSave={(id, sets, comment) => logExercise(selectedDay.id, id, sets, comment)} />)}</div>
          </div>}
          {selectedDay && <div className="gym-actions justify-start"><button onClick={() => setShowCardio(true)} className="gym-action rounded-lg px-3 py-2 text-xs font-medium" style={{ backgroundColor: "var(--accent)", color: "var(--accent-foreground)" }}>Cardio</button><button onClick={submitDay} className="gym-action rounded-lg px-3 py-2 text-xs font-medium" style={{ backgroundColor: "var(--primary)", color: "var(--primary-foreground)" }}>{selectedDay.submissions?.includes(today) ? "Day submitted" : "Submit workout day"}</button></div>}
          {selectedDay && <GymDayAnalysis day={selectedDay} today={today} />}
          <GymHistory splits={splits} selectedSplitId={selectedSplit.id} selectedDayId={selectedDay?.id ?? ""} />

          </>}
        </>
      ) : (
        <div className="rounded-xl border border-dashed p-8 text-center" style={{ borderColor: "var(--border)", backgroundColor: "var(--card)" }}>
          <p className="font-display text-xl" style={{ color: "var(--foreground)" }}>No split yet</p>
          <p className="text-sm mt-1" style={{ color: "var(--muted-foreground)" }}>Create your first split to plan your training.</p>
        </div>
      )}
    </div>
  );
}

// ─── Deen Tab ─────────────────────────────────────────────────────────────────

function DeenTab({ today, completions, counts, onToggle, onCount, habitProgress }: {
  today: string;
  completions: Record<string, string[]>;
  counts: Record<string, number>;
  onToggle: (key: string, date: string) => void;
  onCount: (key: string, date: string, repetitions: number) => void;
  habitProgress: number;
}) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const [selectedAdhkar, setSelectedAdhkar] = useState<DeenItem | null>(null);
  const todayDow = new Date(today).getDay();

  const prayers = DEEN_ITEMS.filter((i) => i.category === "prayer");
  const adkhar = DEEN_ITEMS.filter((i) => i.category === "adkhar");
  const quran = DEEN_ITEMS.filter((i) => i.category === "quran");

  const totalSubtasks = DEEN_ITEMS.filter((i) => i.frequency === "daily" || (i.frequency === "weekly" && i.weekDay === todayDow))
    .flatMap((i) => i.subtasks).length;
  const doneSubtasks = DEEN_ITEMS.filter((i) => i.frequency === "daily" || (i.frequency === "weekly" && i.weekDay === todayDow))
    .flatMap((i) => i.subtasks)
    .filter((st) => {
      const item = DEEN_ITEMS.find((di) => di.subtasks.includes(st))!;
      return (completions[`${item.id}:${st.id}`] ?? []).includes(today);
    }).length;
  const deenPct = totalSubtasks > 0 ? Math.round((doneSubtasks / totalSubtasks) * 100) : 0;

  const isFridayToday = todayDow === 5;

  if (selectedAdhkar) {
    return <AdhkarDetailScreen item={selectedAdhkar} today={today} completions={completions} counts={counts} onToggle={onToggle} onCount={onCount} onBack={() => setSelectedAdhkar(null)} />;
  }

  return (
    <div className="flex-1 flex flex-col gap-4">
      {/* Deen header */}
      <div className="rounded-xl p-4 border" style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}>
        <div className="flex items-center justify-between">
          <div>
            <p className="font-display text-xl" style={{ color: "var(--foreground)" }}>Deen</p>
            <p className="text-xs mt-0.5" style={{ color: "var(--muted-foreground)" }}>
              {doneSubtasks} of {totalSubtasks} completed today
            </p>
          </div>
          <div className="relative w-14 h-14">
            <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56">
              <circle cx="28" cy="28" r="22" fill="none" stroke="var(--border)" strokeWidth="4" />
              <circle cx="28" cy="28" r="22" fill="none" stroke="var(--primary)" strokeWidth="4"
                strokeDasharray={`${2 * Math.PI * 22}`}
                strokeDashoffset={`${2 * Math.PI * 22 * (1 - deenPct / 100)}`}
                strokeLinecap="round" style={{ transition: "stroke-dashoffset 0.7s" }} />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center font-display text-sm font-medium" style={{ color: "var(--primary)" }}>
              {deenPct}%
            </span>
          </div>
        </div>
        <div className="mt-3 border-t pt-3" style={{ borderColor: "var(--border)" }}><div className="flex items-center justify-between text-xs"><span style={{ color: "var(--muted-foreground)" }}>Habit progress · {today}</span><strong style={{ color: "var(--primary)" }}>{habitProgress}%</strong></div><div className="mt-1.5 h-1.5 overflow-hidden rounded-full" style={{ backgroundColor: "var(--muted)" }}><div className="h-full rounded-full" style={{ width: `${habitProgress}%`, backgroundColor: "var(--primary)" }} /></div></div>
      </div>

      {/* Prayers */}
      <div>
        <p className="text-xs font-medium tracking-widest uppercase mb-2" style={{ color: "var(--muted-foreground)" }}>الصلوات الخمس · Five Daily Prayers</p>
        <div className="flex flex-col gap-2">
          {prayers.map((item) => (
            <DeenCard key={item.id} item={item} today={today} completions={completions}
              expanded={expanded === item.id}
              onExpand={() => setExpanded(expanded === item.id ? null : item.id)}
              onToggle={onToggle} />
          ))}
        </div>
      </div>

      {/* Adkhar */}
      <div>
        <p className="text-xs font-medium tracking-widest uppercase mb-2" style={{ color: "var(--muted-foreground)" }}>الأذكار · Daily Adkhar</p>
        <div className="flex flex-col gap-2">
          {adkhar.map((item) => {
            const doneCount = item.subtasks.filter((st) => (completions[`${item.id}:${st.id}`] ?? []).includes(today)).length;
            return <button key={item.id} onClick={() => setSelectedAdhkar(item)} className="w-full rounded-xl border p-4 text-left transition-colors" style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}><span className="flex items-center gap-3"><span className="text-xl">{item.id === "sabah" ? "🌅" : item.id === "masa" ? "🌆" : "😴"}</span><span className="min-w-0 flex-1"><span className="block text-sm font-medium" style={{ color: "var(--foreground)" }}>{item.name}</span><span className="mt-0.5 block text-xs" style={{ color: "var(--muted-foreground)", fontFamily: "serif" }}>{item.arabic}</span></span><span className="text-xs" style={{ color: doneCount === item.subtasks.length ? "var(--primary)" : "var(--muted-foreground)" }}>{doneCount}/{item.subtasks.length}</span><span aria-hidden="true" style={{ color: "var(--muted-foreground)" }}>›</span></span></button>;
          })}
        </div>
      </div>

      {/* Quran */}
      <div>
        <p className="text-xs font-medium tracking-widest uppercase mb-2" style={{ color: "var(--muted-foreground)" }}>القرآن الكريم · Quran</p>
        {quran.map((item) => {
          const isFriday = item.weekDay === 5;
          const isAvailable = !isFriday || isFridayToday;
          return (
            <div key={item.id} className="rounded-xl border overflow-hidden" style={{ backgroundColor: "var(--card)", borderColor: "var(--border)", opacity: isAvailable ? 1 : 0.55 }}>
              <div className="flex items-center gap-3 px-4 py-4">
                <span className="text-2xl">📖</span>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm" style={{ color: "var(--foreground)" }}>{item.name}</p>
                  <p className="text-xs mt-0.5" style={{ color: "var(--muted-foreground)", fontFamily: "serif" }}>{item.arabic}</p>
                  {!isAvailable && (
                    <p className="text-xs mt-1" style={{ color: "var(--muted-foreground)" }}>Due on Fridays</p>
                  )}
                </div>
                {isAvailable && (() => {
                  const key = `${item.id}:${item.subtasks[0].id}`;
                  const done = (completions[key] ?? []).includes(today);
                  return (
                    <button onClick={() => onToggle(key, today)}
                      className="w-7 h-7 rounded-full border-2 flex items-center justify-center transition-all flex-shrink-0"
                      style={done
                        ? { backgroundColor: "var(--primary)", borderColor: "var(--primary)" }
                        : { borderColor: "var(--border)" }}>
                      {done && <svg width="10" height="8" viewBox="0 0 10 8" fill="none"><path d="M1 4L3.5 6.5L9 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                    </button>
                  );
                })()}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function AdhkarDetailScreen({ item, today, completions, counts, onToggle, onCount, onBack }: { item: DeenItem; today: string; completions: Record<string, string[]>; counts: Record<string, number>; onToggle: (key: string, date: string) => void; onCount: (key: string, date: string, repetitions: number) => void; onBack: () => void }) {
  const completed = item.subtasks.filter((st) => (completions[`${item.id}:${st.id}`] ?? []).includes(today)).length;
  const arabicTitle = item.id === "sabah" ? "أذكار الصباح" : item.id === "masa" ? "أذكار المساء" : "أذكار النوم";
  return <div dir="rtl" className="flex flex-1 flex-col gap-4">
    <header dir="ltr" className="flex items-center gap-3 border-b pb-4" style={{ borderColor: "var(--border)" }}>
      <button onClick={onBack} aria-label="Back to daily adhkar" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border text-xl" style={{ borderColor: "var(--border)", color: "var(--foreground)" }}>‹</button>
      <div dir="rtl" className="min-w-0 flex-1 text-center"><h2 className="font-display text-2xl" style={{ color: "var(--foreground)" }}>{arabicTitle}</h2><p className="mt-1 text-sm" style={{ color: "var(--muted-foreground)" }}>{completed} / {item.subtasks.length} مكتمل</p></div>
      <span className="h-10 w-10 shrink-0" aria-hidden="true" />
    </header>
    <div className="flex flex-col gap-3">
      {item.subtasks.map((subtask) => {
        const key = `${item.id}:${subtask.id}`;
        const done = (completions[key] ?? []).includes(today);
        const total = subtask.repetitions ?? 1;
        const current = Math.min(total, counts[`${key}:${today}`] ?? (done ? total : 0));
        const remaining = total - current;
        const handlePress = () => subtask.repetitions ? onCount(key, today, total) : onToggle(key, today);
        return <article key={subtask.id} dir="rtl" className="overflow-hidden rounded-[22px] border p-4 shadow-[0_10px_24px_rgba(0,0,0,0.18)]" style={{ backgroundColor: "#20241f", borderColor: done ? "var(--primary)" : "#30362f" }}><div className="text-right"><p className="text-[19px] leading-[2]" style={{ color: "#F1F0E9", textDecorationLine: done ? "line-through" : "none", textDecorationColor: "rgba(241,240,233,0.55)" }}>{subtask.text ?? subtask.arabic}</p></div><button onClick={handlePress} className="relative mt-3 flex min-h-14 w-full items-center justify-center rounded-[15px] px-12 text-base font-medium transition-opacity hover:opacity-90" style={{ backgroundColor: done ? "var(--primary)" : "#1233F4", color: "#E8E7DF" }}><span>{done ? "مكتمل" : total > 1 ? `${remaining} متبقية` : "مرة واحدة"}</span>{done && <span className="absolute right-5 text-xl leading-none">✓</span>}</button></article>;
      })}
    </div>
  </div>;
}

function DeenCard({ item, today, completions, expanded, onExpand, onToggle }: {
  item: DeenItem; today: string; completions: Record<string, string[]>;
  expanded: boolean; onExpand: () => void;
  onToggle: (key: string, date: string) => void;
}) {
  const doneCount = item.subtasks.filter((st) => (completions[`${item.id}:${st.id}`] ?? []).includes(today)).length;
  const total = item.subtasks.length;
  const allDone = doneCount === total;

  const PRAYER_EMOJIS: Record<string, string> = { fajr: "🌄", dhuhr: "☀️", asr: "🌤", maghrib: "🌇", isha: "🌙" };
  const ADKHAR_EMOJIS: Record<string, string> = { sabah: "🌅", masa: "🌆", nawm: "😴" };

  const emoji = PRAYER_EMOJIS[item.id] ?? ADKHAR_EMOJIS[item.id] ?? "📿";

  return (
    <div className="rounded-xl border transition-all" style={{ backgroundColor: "var(--card)", borderColor: expanded ? "var(--primary)" : "var(--border)" }}>
      <div className="flex items-center gap-3 px-4 py-3.5 cursor-pointer" onClick={onExpand}>
        <button aria-label={allDone ? `Clear all ${item.name}` : `Complete all ${item.name}`} onClick={(event) => { event.stopPropagation(); item.subtasks.forEach((st) => { const key = `${item.id}:${st.id}`; const done = (completions[key] ?? []).includes(today); if (allDone === done) onToggle(key, today); }); }} className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full border-2 transition-all" style={allDone ? { backgroundColor: "var(--primary)", borderColor: "var(--primary)" } : { borderColor: "var(--border)" }}>
          {allDone && <svg width="8" height="6" viewBox="0 0 8 6" fill="none"><path d="M1 3L3 5L7 1" stroke="white" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg>}
        </button>
        <span className="text-xl">{emoji}</span>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-sm" style={{ color: "var(--foreground)" }}>{item.name}</p>
          <p className="text-xs mt-0.5" style={{ color: "var(--muted-foreground)", fontFamily: "serif" }}>{item.arabic}</p>
        </div>
        {/* Mini progress */}
        <div className="flex gap-1 items-center flex-shrink-0">
          {item.subtasks.map((st) => {
            const done = (completions[`${item.id}:${st.id}`] ?? []).includes(today);
            return (
              <div key={st.id} className="w-2 h-2 rounded-full transition-all"
                style={{ backgroundColor: done ? "var(--primary)" : "var(--border)" }} />
            );
          })}
          <span className="text-xs ml-1" style={{ color: allDone ? "var(--primary)" : "var(--muted-foreground)" }}>
            {doneCount}/{total}
          </span>
        </div>
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{ color: "var(--muted-foreground)", flexShrink: 0 }}>
          <path d={expanded ? "M3 9L7 5L11 9" : "M3 5L7 9L11 5"} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>

      {expanded && (
        <div className="border-t" style={{ borderColor: "var(--border)" }}>
          {item.subtasks.map((st, i) => {
            const key = `${item.id}:${st.id}`;
            const done = (completions[key] ?? []).includes(today);
            return (
              <div key={st.id} className="flex items-center gap-3 px-4 py-3 cursor-pointer"
                style={{ borderBottom: i < item.subtasks.length - 1 ? "1px solid var(--border)" : "none" }}
                onClick={() => onToggle(key, today)}>
                <div className="w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all"
                  style={done ? { backgroundColor: "var(--primary)", borderColor: "var(--primary)" } : { borderColor: "var(--border)" }}>
                  {done && <svg width="8" height="6" viewBox="0 0 8 6" fill="none"><path d="M1 3L3 5L7 1" stroke="white" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                </div>
                <div className="flex-1">
                  <p className="text-sm" style={{ color: "var(--foreground)", textDecorationLine: done ? "line-through" : "none", textDecorationColor: "var(--muted-foreground)" }}>
                    {st.name}
                  </p>
                  <p className="text-xs mt-0.5" style={{ color: "var(--muted-foreground)", fontFamily: "serif" }}>{st.arabic}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Analysis Tab ─────────────────────────────────────────────────────────────

function AnalysisTab({ habits, gymSplits, deenCompletions, today }: {
  habits: Habit[]; gymSplits: GymSplit[]; deenCompletions: Record<string, string[]>; today: string;
}) {
  const last14 = useMemo(getLast14, []);
  const weekDates = useMemo(getWeekDates, []);
  const [selectedSplitId, setSelectedSplitId] = useState(gymSplits[0]?.id ?? "");
  const selectedSplit = gymSplits.find((split) => split.id === selectedSplitId) ?? gymSplits[0];
  const [selectedDayId, setSelectedDayId] = useState(selectedSplit?.days[0]?.id ?? "");
  const selectedDay = selectedSplit?.days.find((day) => day.id === selectedDayId) ?? selectedSplit?.days[0];

  useEffect(() => {
    if (!selectedSplit && gymSplits[0]) setSelectedSplitId(gymSplits[0].id);
    if (selectedSplit && !selectedSplit.days.some((day) => day.id === selectedDayId)) setSelectedDayId(selectedSplit.days[0]?.id ?? "");
  }, [gymSplits, selectedSplit, selectedDayId]);

  const bestStreak = habits.reduce((max, h) => Math.max(max, getStreak(h.completedDates)), 0);
  const allStreaks = habits.map((h) => ({ name: h.name, icon: h.icon, streak: getStreak(h.completedDates), total: h.completedDates.length }));

  const gymExercises = gymSplits.flatMap((split) => split.days.flatMap((day) => day.exercises.map((exercise) => ({
    split: split.name,
    day: day.name,
    name: exercise.name,
    unit: exercise.unit,
    heaviest: gymExerciseBest(exercise),
    latest: exercise.logs.at(-1)?.sets.filter((set) => set.completed).at(-1)?.weight ?? 0,
    volume: gymExerciseVolume(exercise),
    logs: [...exercise.logs].sort((a, b) => a.date.localeCompare(b.date)),
  }))));

  const gymThisWeekAvg = weekDates.filter((d) => d <= today).length > 0
    ? Math.round(
      weekDates.filter((d) => d <= today).reduce((sum, d) => {
        const logged = gymExercises.filter((exercise) => exercise.logs.some((log) => log.date === d && log.sets.some((set) => set.completed))).length;
        return sum + (gymExercises.length > 0 ? logged / gymExercises.length : 0) * 100;
      }, 0) / Math.max(1, weekDates.filter((d) => d <= today).length)
    )
    : 0;
  const gymBestStreak = gymExercises.length > 0 ? Math.max(0, ...gymExercises.map((exercise) => getStreak(exercise.logs.map((log) => log.date)))) : 0;
  const gymTopLifts = [...gymExercises].sort((a, b) => b.heaviest - a.heaviest).slice(0, 4);
  const bestLift = gymExercises.reduce<(typeof gymExercises)[number] | undefined>((best, exercise) => !best || exercise.heaviest > best.heaviest ? exercise : best, undefined);
  const bestByUnit = gymExercises.reduce<Record<string, number>>((best, exercise) => ({ ...best, [exercise.unit]: Math.max(best[exercise.unit] ?? 0, exercise.heaviest) }), {});
  const daySessions = selectedDay ? Array.from(new Set(selectedDay.exercises.flatMap((exercise) => exercise.logs.map((log) => log.date)))).sort() : [];
  const daySessionData = daySessions.map((date) => ({
    date,
    volume: selectedDay?.exercises.reduce((total, exercise) => total + (exercise.logs.find((log) => log.date === date)?.sets.filter((set) => set.completed).reduce((sum, set) => sum + set.weight * set.reps, 0) ?? 0), 0) ?? 0,
  }));
  const maxSessionVolume = Math.max(1, ...daySessionData.map((session) => session.volume));
  const selectedExerciseProgress = selectedDay?.exercises.map((exercise) => ({
    ...exercise,
    sessions: exercise.logs.filter((log) => log.sets.some((set) => set.completed)).map((log) => ({ date: log.date, best: Math.max(...log.sets.filter((set) => set.completed).map((set) => set.weight)), volume: log.sets.filter((set) => set.completed).reduce((sum, set) => sum + set.weight * set.reps, 0) })),
  })) ?? [];
  const thisWeekAvg = weekDates.length > 0 ? Math.round(
    weekDates.filter((d) => d <= today).reduce((sum, d) => {
      const due = habits.filter((h) => isHabitDue(h, d));
      if (!due.length) return sum;
      return sum + due.filter((h) => h.completedDates.includes(d)).length / due.length;
    }, 0) / Math.max(1, weekDates.filter((d) => d <= today).length) * 100
  ) : 0;

  // Per-day completion rate for bar chart
  const dailyRates = last14.map((date) => {
    const due = habits.filter((h) => isHabitDue(h, date));
    if (!due.length) return { date, pct: 0, label: "" };
    const done = due.filter((h) => h.completedDates.includes(date)).length;
    const d = new Date(date);
    return { date, pct: Math.round((done / due.length) * 100), label: `${d.getDate()}` };
  });

  // Deen stats
  const totalDeenKeys = Object.keys(deenCompletions).length;
  const deenCompletedToday = Object.entries(deenCompletions).filter(([, dates]) => dates.includes(today)).length;
  const deenWeekPct = weekDates.filter((d) => d <= today).length > 0
    ? Math.round(
      weekDates.filter((d) => d <= today).reduce((sum, d) => {
        const done = Object.values(deenCompletions).filter((dates) => dates.includes(d)).length;
        return sum + (totalDeenKeys > 0 ? done / totalDeenKeys : 0);
      }, 0) / Math.max(1, weekDates.filter((d) => d <= today).length) * 100
    ) : 0;

  const sortedByStreak = [...allStreaks].sort((a, b) => b.streak - a.streak);
  const sortedByTotal = [...allStreaks].sort((a, b) => b.total - a.total);

  return (
    <div className="flex-1 flex flex-col gap-5">
      {/* Summary row */}
      <div className="grid grid-cols-2 gap-3">
        {[
          { label: "This week", value: `${thisWeekAvg}%`, sub: "habit avg" },
          { label: "Best streak", value: `${bestStreak}d`, sub: "habit streak" },
          { label: "Gym avg", value: `${gymThisWeekAvg}%`, sub: "week progress" },
          { label: "Gym streak", value: `${gymBestStreak}d`, sub: "best run" },
        ].map((s) => (
          <div key={s.label} className="rounded-xl p-4 border text-center" style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}>
            <p className="font-display text-3xl font-light" style={{ color: "var(--primary)" }}>{s.value}</p>
            <p className="text-xs mt-1" style={{ color: "var(--muted-foreground)" }}>{s.sub}</p>
          </div>
        ))}
      </div>

      {/* 14-day bar chart */}
      <div className="rounded-xl p-5 border" style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}>
        <p className="font-display text-base mb-4" style={{ color: "var(--foreground)" }}>Habit completion · last 14 days</p>
        <div className="flex items-end gap-1.5 h-28">
          {dailyRates.map((d) => {
            const isToday = d.date === today;
            const isFuture = d.date > today;
            return (
              <div key={d.date} className="flex-1 flex flex-col items-center gap-1">
                <div className="w-full flex items-end justify-center" style={{ height: "88px" }}>
                  <div
                    className="w-full rounded-t-md transition-all duration-500"
                    style={{
                      height: isFuture ? "4px" : `${Math.max(4, d.pct * 0.88)}px`,
                      backgroundColor: isToday ? "var(--accent)" : isFuture ? "var(--border)" : "var(--primary)",
                      opacity: isFuture ? 0.3 : 1,
                    }}
                    title={`${d.pct}%`}
                  />
                </div>
                <span className="text-xs" style={{ color: isToday ? "var(--accent)" : "var(--muted-foreground)", fontWeight: isToday ? 600 : 400 }}>
                  {d.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Gym progress */}
      {gymExercises.length > 0 && (
        <div className="rounded-xl p-5 border" style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}>
          <div className="flex items-center justify-between mb-4">
            <p className="font-display text-base" style={{ color: "var(--foreground)" }}>🏋️ Strength journey</p>
            <span className="font-display text-2xl font-light" style={{ color: "var(--primary)" }}>{bestLift ? `${bestLift.heaviest} ${bestLift.unit}` : "0"}</span>
          </div>
          <div className="space-y-2">
            {gymTopLifts.map((exercise, index) => (
              <div key={`${exercise.name}-${index}`}>
                <div className="mb-1 flex items-center justify-between text-xs" style={{ color: "var(--muted-foreground)" }}>
                  <span>{exercise.name}</span>
                  <span>{exercise.heaviest} {exercise.unit}</span>
                </div>
                <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: "var(--muted)" }}>
                  <div className="h-full rounded-full" style={{ width: `${Math.min(100, (exercise.heaviest / Math.max(1, bestByUnit[exercise.unit])) * 100)}%`, backgroundColor: "var(--primary)" }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* <div className="rounded-xl border overflow-hidden" style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}>
        <p className="font-display text-base px-5 py-4 border-b" style={{ color: "var(--foreground)", borderColor: "var(--border)" }}>Split day analysis</p>
        {gymSplits.flatMap((split) => split.days.map((day) => {
          const sessions = day.exercises.flatMap((exercise) => exercise.logs);
          const volume = sessions.reduce((sum, log) => sum + log.sets.filter((set) => set.completed).reduce((setSum, set) => setSum + set.weight * set.reps, 0), 0);
          const dates = new Set(sessions.map((session) => session.date));
          const completed = day.exercises.length > 0 && day.exercises.every((exercise) => exercise.logs.some((log) => log.sets.length > 0 && log.sets.every((set) => set.completed)));
          return { key: `${split.id}-${day.id}`, label: `${split.name} · ${day.name}`, volume, completed, sessions: dates.size };
        })).map((day, index, days) => (
          <div key={day.key} className="flex items-center gap-3 px-5 py-3" style={{ borderBottom: index < days.length - 1 ? "1px solid var(--border)" : "none" }}>
            <div className="flex-1 min-w-0"><p className="text-sm font-medium truncate" style={{ color: "var(--foreground)" }}>{day.label}</p><p className="text-[11px]" style={{ color: "var(--muted-foreground)" }}>{day.sessions} logged session{day.sessions === 1 ? "" : "s"} · {day.volume.toLocaleString()} volume</p></div>
            <span className="text-xs font-medium" style={{ color: day.completed ? "var(--primary)" : "var(--muted-foreground)" }}>{day.completed ? "Complete" : "In progress"}</span>
          </div>
        ))}
      </div> */}

      {selectedSplit && selectedDay && (
        <div className="rounded-xl border p-5" style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}>
          <div className="mb-4"><p className="font-display text-base" style={{ color: "var(--foreground)" }}>Workout growth</p><p className="mt-1 text-xs" style={{ color: "var(--muted-foreground)" }}>Compare each session for one split day.</p></div>
          <div className="grid grid-cols-2 gap-2">
            <select value={selectedSplit.id} onChange={(e) => { setSelectedSplitId(e.target.value); const next = gymSplits.find((split) => split.id === e.target.value); setSelectedDayId(next?.days[0]?.id ?? ""); }} className="rounded-lg border px-3 py-2 text-sm outline-none" style={{ backgroundColor: "var(--background)", borderColor: "var(--border)", color: "var(--foreground)" }}>{gymSplits.map((split) => <option key={split.id} value={split.id}>{split.name}</option>)}</select>
            <select value={selectedDay.id} onChange={(e) => setSelectedDayId(e.target.value)} className="rounded-lg border px-3 py-2 text-sm outline-none" style={{ backgroundColor: "var(--background)", borderColor: "var(--border)", color: "var(--foreground)" }}>{selectedSplit.days.map((day) => <option key={day.id} value={day.id}>{day.name}</option>)}</select>
          </div>
          <div className="mt-5"><div className="mb-2 flex items-center justify-between"><p className="text-xs font-medium" style={{ color: "var(--foreground)" }}>Volume by session</p><span className="text-[10px]" style={{ color: "var(--muted-foreground)" }}>{daySessionData.length} sessions</span></div>{daySessionData.length === 0 ? <p className="rounded-lg p-4 text-sm" style={{ backgroundColor: "var(--muted)", color: "var(--muted-foreground)" }}>Complete a workout to start this chart.</p> : <div className="flex h-32 items-end gap-2 border-b border-l px-2 pb-1" style={{ borderColor: "var(--border)" }}>{daySessionData.map((session) => <div key={session.date} className="flex h-full flex-1 flex-col items-center justify-end gap-1"><span className="text-[9px]" style={{ color: "var(--muted-foreground)" }}>{session.volume.toLocaleString()}</span><div className="w-full max-w-8 rounded-t-md" style={{ height: `${Math.max(5, session.volume / maxSessionVolume * 100)}%`, backgroundColor: session.date === today ? "var(--accent)" : "var(--primary)" }} /><span className="text-[9px]" style={{ color: "var(--muted-foreground)" }}>{session.date.slice(5)}</span></div>)}</div>}</div>
          <div className="mt-5 space-y-3"><p className="text-xs font-medium" style={{ color: "var(--foreground)" }}>Exercise progress</p>{selectedExerciseProgress.map((exercise) => { const max = Math.max(1, ...exercise.sessions.map((session) => session.best)); return <div key={exercise.id}><div className="mb-1 flex items-center justify-between text-xs"><span style={{ color: "var(--foreground)" }}>{exercise.name}</span><span style={{ color: "var(--muted-foreground)" }}>{gymExerciseBest(exercise)} {exercise.unit} best</span></div><div className="flex h-10 items-end gap-1">{exercise.sessions.length === 0 ? <span className="text-[10px]" style={{ color: "var(--muted-foreground)" }}>No completed sets yet</span> : exercise.sessions.map((session) => <div key={session.date} className="flex h-full flex-1 items-end"><div className="w-full rounded-t-sm" title={`${session.date}: ${session.best} ${exercise.unit}`} style={{ height: `${Math.max(8, session.best / max * 100)}%`, backgroundColor: session.date === today ? "var(--accent)" : "var(--primary)" }} /></div>)}</div></div>})}</div>
        </div>
      )}

      {/* Deen this week */}
      <div className="rounded-xl p-5 border" style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}>
        <div className="flex items-center justify-between mb-4">
          <p className="font-display text-base" style={{ color: "var(--foreground)" }}>🕌 Deen this week</p>
          <span className="font-display text-2xl font-light" style={{ color: "var(--primary)" }}>{deenWeekPct}%</span>
        </div>
        <div className="flex gap-1.5">
          {weekDates.map((date) => {
            const done = Object.values(deenCompletions).filter((dates) => dates.includes(date)).length;
            const pct = totalDeenKeys > 0 ? done / totalDeenKeys : 0;
            const isFuture = date > today;
            const d = new Date(date);
            return (
              <div key={date} className="flex-1 flex flex-col items-center gap-1">
                <div className="w-full rounded-md" style={{
                  height: "40px",
                  background: isFuture ? "var(--muted)" : `linear-gradient(to top, var(--primary) ${pct * 100}%, var(--muted) ${pct * 100}%)`,
                  opacity: isFuture ? 0.3 : 1,
                }} />
                <span className="text-xs" style={{ color: "var(--muted-foreground)" }}>{DAY_LABELS[d.getDay()][0]}</span>
              </div>
            );
          })}
        </div>
        <p className="text-xs mt-3" style={{ color: "var(--muted-foreground)" }}>
          {deenCompletedToday} of {totalDeenKeys} deen items completed today
        </p>
      </div>

      {/* Top streaks */}
      <div className="rounded-xl border overflow-hidden" style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}>
        <p className="font-display text-base px-5 py-4 border-b" style={{ color: "var(--foreground)", borderColor: "var(--border)" }}>
          Current streaks
        </p>
        {sortedByStreak.length === 0 && (
          <p className="px-5 py-4 text-sm" style={{ color: "var(--muted-foreground)" }}>No habits yet</p>
        )}
        {sortedByStreak.map((h, i) => (
          <div key={h.name} className="flex items-center gap-3 px-5 py-3.5"
            style={{ borderBottom: i < sortedByStreak.length - 1 ? "1px solid var(--border)" : "none" }}>
            <span className="text-lg">{h.icon}</span>
            <span className="flex-1 text-sm font-medium truncate" style={{ color: "var(--foreground)" }}>{h.name}</span>
            <div className="flex items-center gap-3">
              <div className="h-1.5 w-20 rounded-full overflow-hidden" style={{ backgroundColor: "var(--muted)" }}>
                <div className="h-full rounded-full" style={{
                  width: `${Math.min(100, (h.streak / Math.max(1, sortedByStreak[0].streak)) * 100)}%`,
                  backgroundColor: "var(--primary)",
                }} />
              </div>
              <span className="text-sm font-medium w-12 text-right" style={{ color: h.streak > 0 ? "var(--primary)" : "var(--muted-foreground)" }}>
                {h.streak > 0 ? `🔥 ${h.streak}d` : "—"}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* All-time totals */}
      <div className="rounded-xl border overflow-hidden" style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}>
        <p className="font-display text-base px-5 py-4 border-b" style={{ color: "var(--foreground)", borderColor: "var(--border)" }}>
          All-time completions
        </p>
        {sortedByTotal.map((h, i) => (
          <div key={h.name} className="flex items-center gap-3 px-5 py-3.5"
            style={{ borderBottom: i < sortedByTotal.length - 1 ? "1px solid var(--border)" : "none" }}>
            <span className="text-lg">{h.icon}</span>
            <span className="flex-1 text-sm font-medium truncate" style={{ color: "var(--foreground)" }}>{h.name}</span>
            <div className="flex items-center gap-3">
              <div className="h-1.5 w-20 rounded-full overflow-hidden" style={{ backgroundColor: "var(--muted)" }}>
                <div className="h-full rounded-full" style={{
                  width: `${Math.min(100, (h.total / Math.max(1, sortedByTotal[0].total)) * 100)}%`,
                  backgroundColor: "var(--accent)",
                }} />
              </div>
              <span className="text-sm font-medium w-10 text-right" style={{ color: "var(--foreground)" }}>
                {h.total}d
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function DateNavigator({ selectedDate, currentDate, onSelect }: { selectedDate: string; currentDate: string; onSelect: (date: string) => void }) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(() => new Date(`${selectedDate}T12:00:00`));
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const firstDay = new Date(year, monthIndex, 1).getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const dates = Array.from({ length: firstDay + daysInMonth }, (_, index) => index < firstDay ? "" : `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(index - firstDay + 1).padStart(2, "0")}`);
  return <div className="relative mt-4"><button onClick={() => setOpen(!open)} className="flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left" style={{ backgroundColor: "var(--background)", borderColor: "var(--border)" }}><span><span className="block text-[10px] uppercase tracking-[0.18em]" style={{ color: "var(--muted-foreground)" }}>Selected day</span><span className="text-sm font-medium" style={{ color: "var(--foreground)" }}>{selectedDate === currentDate ? "Today · " : ""}{new Date(`${selectedDate}T12:00:00`).toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}</span></span><span style={{ color: "var(--muted-foreground)" }}>{open ? "▴" : "▾"}</span></button>{open && <div className="absolute left-0 right-0 z-20 mt-2 rounded-xl border p-3 shadow-xl" style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}><div className="mb-2 flex items-center justify-between"><button onClick={() => setMonth(new Date(year, monthIndex - 1, 1))} className="px-2 text-lg" style={{ color: "var(--foreground)" }}>‹</button><p className="text-sm font-medium" style={{ color: "var(--foreground)" }}>{MONTH_NAMES[monthIndex]} {year}</p><button onClick={() => setMonth(new Date(year, monthIndex + 1, 1))} className="px-2 text-lg" style={{ color: "var(--foreground)" }}>›</button></div><div className="grid grid-cols-7 gap-1 text-center">{DAY_LABELS.map((day) => <span key={day} className="py-1 text-[10px]" style={{ color: "var(--muted-foreground)" }}>{day[0]}</span>)}{dates.map((date, index) => date ? <button key={date} onClick={() => { onSelect(date); setOpen(false); }} className="h-8 rounded-md text-xs" style={date === selectedDate ? { backgroundColor: "var(--primary)", color: "var(--primary-foreground)" } : { color: "var(--foreground)" }}>{Number(date.slice(-2))}</button> : <span key={`empty-${index}`} />)}</div><button onClick={() => { onSelect(currentDate); setMonth(new Date(`${currentDate}T12:00:00`)); setOpen(false); }} className="mt-2 w-full rounded-lg py-2 text-xs font-medium" style={{ backgroundColor: "var(--muted)", color: "var(--foreground)" }}>Return to today</button></div>}</div>;
}

// ─── Mini Calendar ─────────────────────────────────────────────────────────────

function MiniCalendar({ completedDates, today, colorBg, onSelectDate }: { completedDates: string[]; today: string; colorBg: string; onSelectDate?: (date: string) => void }) {
  const weeks: string[][] = [];
  const d = new Date(today);
  d.setDate(d.getDate() - 27);
  while (d.getDay() !== 0) d.setDate(d.getDate() - 1);
  for (let w = 0; w < 5; w++) {
    const week: string[] = [];
    for (let day = 0; day < 7; day++) { week.push(dateKey(d)); d.setDate(d.getDate() + 1); }
    weeks.push(week);
  }

  return (
    <div className="mt-3">
      <div className="flex gap-0.5 mb-1">
        {["S", "M", "T", "W", "T", "F", "S"].map((l, i) => (
          <div key={i} className="w-7 text-center text-xs" style={{ color: "var(--muted-foreground)" }}>{l}</div>
        ))}
      </div>
      {weeks.map((week, wi) => (
        <div key={wi} className="flex gap-0.5 mb-0.5">
          {week.map((date) => {
            const isDone = completedDates.includes(date);
            const isFuture = date > today;
            return (
              <button key={date} onClick={() => onSelectDate?.(date)} disabled={isFuture} aria-label={`View ${date}`} className="w-7 h-7 rounded-md flex items-center justify-center"
                style={{ backgroundColor: isDone ? colorBg : isFuture ? "transparent" : "var(--border)", opacity: isFuture ? 0.25 : 1 }}>
                {isDone && <svg width="8" height="6" viewBox="0 0 8 6" fill="none"><path d="M1 3L3 5L7 1" stroke="white" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
