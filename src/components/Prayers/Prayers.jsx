import { useState, useEffect, useMemo, useCallback } from 'react';
import { useToast } from '../shared/Toast';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { DUAS } from '../../utils/constants';
import { todayStr, dateKey } from '../../utils/helpers';
import { getTodayPrayerTimes } from '../../utils/prayerTimes';

const PRAYER_NAMES = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

const MORNING_ADHKAR = [
  {
    ar: "أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ",
    meaning: "أصبحنا وأصبح الملك لله — ذكر الصباح الجامع لتوحيد الله وتمجيده",
    source: "رواه أبو داود", count: 1
  },
  {
    ar: "اللَّهُمَّ بِكَ أَصْبَحْنَا، وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ النُّشُورُ",
    meaning: "كل أمرنا بيد الله — نحيا ونموت بإذنه وإليه المرجع",
    source: "رواه الترمذي", count: 1
  },
  {
    ar: "اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ",
    meaning: "سيِّد الاستغفار — أفضل الاستغفار على الإطلاق. من قاله صباحاً موقناً به فمات دخل الجنة",
    source: "رواه البخاري", count: 1
  },
  {
    ar: "اللَّهُمَّ إِنِّي أَصْبَحْتُ أُشْهِدُكَ، وَأُشْهِدُ حَمَلَةَ عَرْشِكَ، وَمَلَائِكَتَكَ، وَجَمِيعَ خَلْقِكَ، أَنَّكَ أَنْتَ اللَّهُ لَا إِلَهَ إِلَّا أَنْتَ وَحْدَكَ لَا شَرِيكَ لَكَ، وَأَنَّ مُحَمَّدًا عَبْدُكَ وَرَسُولُكَ",
    meaning: "إشهاد الله والملائكة على التوحيد — من قالها أعتقه الله من النار",
    source: "رواه أبو داود", count: 4
  },
  {
    ar: "اللَّهُمَّ مَا أَصْبَحَ بِي مِنْ نِعْمَةٍ أَوْ بِأَحَدٍ مِنْ خَلْقِكَ فَمِنْكَ وَحْدَكَ لَا شَرِيكَ لَكَ، فَلَكَ الْحَمْدُ وَلَكَ الشُّكْرُ",
    meaning: "شكر الله على نعمة الصباح — من قالها أدّى شكر يومه",
    source: "رواه أبو داود", count: 1
  },
  {
    ar: "اللَّهُمَّ عَافِنِي فِي بَدَنِي، اللَّهُمَّ عَافِنِي فِي سَمْعِي، اللَّهُمَّ عَافِنِي فِي بَصَرِي، لَا إِلَهَ إِلَّا أَنْتَ",
    meaning: "طلب العافية في البدن والسمع والبصر — نعمة لا يعرف قدرها إلا من فقدها",
    source: "رواه أبو داود", count: 3
  },
  {
    ar: "اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْكُفْرِ وَالْفَقْرِ، وَأَعُوذُ بِكَ مِنْ عَذَابِ الْقَبْرِ، لَا إِلَهَ إِلَّا أَنْتَ",
    meaning: "الاستعاذة من الكفر والفقر وعذاب القبر — ثلاثة من أعظم البلايا",
    source: "رواه أبو داود", count: 3
  },
  {
    ar: "رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ ﷺ نَبِيًّا وَرَسُولًا",
    meaning: "من قالها ثلاثاً كان حقاً على الله أن يُرضيه يوم القيامة",
    source: "رواه أبو داود", count: 3
  },
  {
    ar: "يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ، أَصْلِحْ لِي شَأْنِي كُلَّهُ، وَلَا تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ",
    meaning: "التوكل على الحي القيوم — لا تكلني إلى نفسي ولا إلى أحد سواك",
    source: "رواه الحاكم", count: 1
  },
  {
    ar: "أَصْبَحْنَا عَلَى فِطْرَةِ الْإِسْلَامِ، وَعَلَى كَلِمَةِ الْإِخْلَاصِ، وَعَلَى دِينِ نَبِيِّنَا مُحَمَّدٍ ﷺ، وَعَلَى مِلَّةِ أَبِينَا إِبْرَاهِيمَ حَنِيفًا مُسْلِمًا وَمَا كَانَ مِنَ الْمُشْرِكِينَ",
    meaning: "الثبات على الفطرة والإسلام والتبرؤ من الشرك",
    source: "رواه أحمد", count: 1
  },
  {
    ar: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ",
    meaning: "من قالها مئة مرة حُطَّت خطاياه وإن كانت مثل زبد البحر",
    source: "رواه البخاري ومسلم", count: 100
  },
  {
    ar: "لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ",
    meaning: "من قالها عشر مرات صباحاً كتب الله له مئة حسنة ومُحيت عنه مئة سيئة",
    source: "رواه البخاري ومسلم", count: 10
  },
  {
    ar: "بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ",
    meaning: "من قالها ثلاثاً صباحاً وثلاثاً مساءً لم يضره شيء",
    source: "رواه أبو داود والترمذي", count: 3
  },
  {
    ar: "حَسْبِيَ اللَّهُ لَا إِلَهَ إِلَّا هُوَ عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ",
    meaning: "من قالها سبع مرات كفاه الله ما أهمه من أمر الدنيا والآخرة",
    source: "رواه أبو داود", count: 7
  },
  {
    ar: "اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ",
    meaning: "من صلى عليّ صلاةً واحدة صلى الله عليه بها عشراً — فضل عظيم",
    source: "رواه مسلم", count: 10
  },
  {
    ar: "اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعِلْمَ النَّافِعَ، وَالرِّزْقَ الطَّيِّبَ، وَالْعَمَلَ الْمُتَقَبَّلَ",
    meaning: "سؤال الله العلم النافع والرزق الحلال والعمل الصالح المقبول",
    source: "رواه ابن ماجه", count: 1
  },
  {
    ar: "أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ",
    meaning: "الاستعاذة بكلمات الله التامات من كل شر — من قالها ثلاثاً لم يضره حُمَة تلك الليلة",
    source: "رواه مسلم", count: 3
  },
  {
    ar: "اللَّهُمَّ إِنِّي أَسْأَلُكَ خَيْرَ هَذَا الْيَوْمِ، فَتْحَهُ وَنَصْرَهُ وَنُورَهُ وَبَرَكَتَهُ وَهُدَاهُ، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِيهِ وَشَرِّ مَا بَعْدَهُ",
    meaning: "سؤال الله خير اليوم كله — فتحه ونصره ونوره وبركته وهداه",
    source: "رواه أبو داود", count: 1
  },
  {
    ar: "آيَةُ الْكُرْسِيِّ: اللَّهُ لَا إِلَهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ...",
    meaning: "من قرأ آية الكرسي حين يصبح أُجيرَ من الجن حتى يمسي — من أعظم الأذكار",
    source: "رواه النسائي", count: 1
  },
  {
    ar: "قُلْ هُوَ اللَّهُ أَحَدٌ — سورة الإخلاص | قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ — سورة الفلق | قُلْ أَعُوذُ بِرَبِّ النَّاسِ — سورة الناس",
    meaning: "قراءة المعوذتين مع الإخلاص ثلاثاً تكفيك من كل شيء",
    source: "رواه أبو داود والترمذي", count: 3
  },
];

const EVENING_ADHKAR = [
  {
    ar: "أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ",
    meaning: "أمسينا وأمسى الملك لله — ذكر المساء الجامع لتوحيد الله وتمجيده",
    source: "رواه أبو داود", count: 1
  },
  {
    ar: "اللَّهُمَّ بِكَ أَمْسَيْنَا، وَبِكَ أَصْبَحْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ الْمَصِيرُ",
    meaning: "كل أمرنا بيد الله — حياتنا وموتنا وإليه المصير",
    source: "رواه الترمذي", count: 1
  },
  {
    ar: "اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ",
    meaning: "سيِّد الاستغفار مساءً — من قاله مساءً موقناً به فمات من ليلته دخل الجنة",
    source: "رواه البخاري", count: 1
  },
  {
    ar: "اللَّهُمَّ إِنِّي أَمْسَيْتُ أُشْهِدُكَ، وَأُشْهِدُ حَمَلَةَ عَرْشِكَ، وَمَلَائِكَتَكَ، وَجَمِيعَ خَلْقِكَ، أَنَّكَ أَنْتَ اللَّهُ لَا إِلَهَ إِلَّا أَنْتَ وَحْدَكَ لَا شَرِيكَ لَكَ، وَأَنَّ مُحَمَّدًا عَبْدُكَ وَرَسُولُكَ",
    meaning: "إشهاد الله والملائكة على التوحيد مساءً — من قالها أعتقه الله من النار",
    source: "رواه أبو داود", count: 4
  },
  {
    ar: "اللَّهُمَّ مَا أَمْسَى بِي مِنْ نِعْمَةٍ أَوْ بِأَحَدٍ مِنْ خَلْقِكَ فَمِنْكَ وَحْدَكَ لَا شَرِيكَ لَكَ، فَلَكَ الْحَمْدُ وَلَكَ الشُّكْرُ",
    meaning: "شكر الله على نعمة المساء — من قالها أدّى شكر ليلته",
    source: "رواه أبو داود", count: 1
  },
  {
    ar: "اللَّهُمَّ عَافِنِي فِي بَدَنِي، اللَّهُمَّ عَافِنِي فِي سَمْعِي، اللَّهُمَّ عَافِنِي فِي بَصَرِي، لَا إِلَهَ إِلَّا أَنْتَ",
    meaning: "طلب العافية في البدن والسمع والبصر — اللهم احفظنا",
    source: "رواه أبو داود", count: 3
  },
  {
    ar: "اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْكُفْرِ وَالْفَقْرِ، وَأَعُوذُ بِكَ مِنْ عَذَابِ الْقَبْرِ، لَا إِلَهَ إِلَّا أَنْتَ",
    meaning: "الاستعاذة من الكفر والفقر وعذاب القبر",
    source: "رواه أبو داود", count: 3
  },
  {
    ar: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ",
    meaning: "من قالها مئة مرة حُطَّت خطاياه وإن كانت مثل زبد البحر",
    source: "رواه البخاري ومسلم", count: 100
  },
  {
    ar: "أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ",
    meaning: "الاستعاذة من كل شر — حماية الليل كله بإذن الله",
    source: "رواه مسلم", count: 3
  },
  {
    ar: "بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ",
    meaning: "من قالها ثلاثاً مساءً لم يضره شيء حتى يصبح — أمان تام بإذن الله",
    source: "رواه أبو داود والترمذي", count: 3
  },
  {
    ar: "اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ فِي الدُّنْيَا وَالْآخِرَةِ، اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ فِي دِينِي وَدُنْيَايَ وَأَهْلِي وَمَالِي",
    meaning: "سؤال العفو والعافية — ما سُئل الله شيئاً أفضل من العافية",
    source: "رواه أبو داود وابن ماجه", count: 1
  },
  {
    ar: "اللَّهُمَّ فَاطِرَ السَّمَاوَاتِ وَالْأَرْضِ، عَالِمَ الْغَيْبِ وَالشَّهَادَةِ، رَبَّ كُلِّ شَيْءٍ وَمَلِيكَهُ، أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا أَنْتَ، أَعُوذُ بِكَ مِنْ شَرِّ نَفْسِي وَشَرِّ الشَّيْطَانِ وَشِرْكِهِ",
    meaning: "الاستعاذة من شر النفس والشيطان — اللهم احفظنا من كل شر",
    source: "رواه أبو داود والترمذي", count: 1
  },
  {
    ar: "اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ",
    meaning: "من صلى عليّ صلاةً واحدة صلى الله عليه بها عشراً",
    source: "رواه مسلم", count: 10
  },
  {
    ar: "اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي",
    meaning: "أفضل دعاء في رمضان — خصوصاً في العشر الأواخر وليلة القدر",
    source: "رواه الترمذي وابن ماجه", count: 3
  },
  {
    ar: "آيَةُ الْكُرْسِيِّ: اللَّهُ لَا إِلَهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ...",
    meaning: "من قرأ آية الكرسي حين يمسي أُجيرَ من الجن حتى يصبح",
    source: "رواه النسائي", count: 1
  },
  {
    ar: "قُلْ هُوَ اللَّهُ أَحَدٌ — سورة الإخلاص | قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ — سورة الفلق | قُلْ أَعُوذُ بِرَبِّ النَّاسِ — سورة الناس",
    meaning: "قراءة المعوذتين مع الإخلاص ثلاثاً — تكفيك من كل شيء",
    source: "رواه أبو داود والترمذي", count: 3
  },
];

const DAILY_SURAHS = [
  { name: '\u0633\u0648\u0631\u0629 \u064A\u0633', en: 'Surah Yaseen', time: 'After Fajr', benefit: 'For Barakah and Ease' },
  { name: '\u0633\u0648\u0631\u0629 \u0627\u0644\u0648\u0627\u0642\u0639\u0629', en: 'Surah Al-Waqiah', time: 'After Maghrib', benefit: 'For Rizq' },
  { name: '\u0633\u0648\u0631\u0629 \u0627\u0644\u0645\u0644\u0643', en: 'Surah Al-Mulk', time: 'Before Sleep', benefit: 'Protection from the Grave' },
  { name: '\u0633\u0648\u0631\u0629 \u0627\u0644\u0633\u062C\u062F\u0629', en: 'Surah As-Sajdah', time: 'After Fajr', benefit: 'Sunnah of the Prophet' },
  { name: '\u0633\u0648\u0631\u0629 \u0627\u0644\u0643\u0647\u0641', en: 'Surah Al-Kahf', time: 'Friday', benefit: 'Light Between Two Fridays' },
  { name: '\u0633\u0648\u0631\u0629 \u0627\u0644\u062F\u062E\u0627\u0646', en: 'Surah Ad-Dukhan', time: 'Thursday Night', benefit: 'Forgiveness' },
  { name: '\u0633\u0648\u0631\u0629 \u0627\u0644\u0631\u062D\u0645\u0646', en: 'Surah Ar-Rahman', time: 'Anytime', benefit: 'The Beauty of Quran' },
];

const DAILY_DUAS = [
  { ar: '\u0627\u0644\u0644\u0651\u0647\u0645\u0651 \u0625\u0646\u0651\u064A \u0623\u0633\u0623\u0644\u0643 \u0627\u0644\u062C\u0646\u0651\u0629', purpose: 'For Jannah' },
  { ar: '\u0627\u0644\u0644\u0651\u0647\u0645\u0651 \u0623\u062C\u0631\u0646\u064A \u0645\u0646 \u0627\u0644\u0646\u0651\u0627\u0631', purpose: 'Protection from Fire' },
  { ar: '\u0627\u0644\u0644\u0651\u0647\u0645\u0651 \u062B\u0628\u0651\u062A\u0646\u064A \u0639\u0644\u0649 \u0627\u0644\u0635\u0631\u0627\u0637', purpose: 'Firmness on Siraat' },
  { ar: '\u0627\u0644\u0644\u0651\u0647\u0645\u0651 \u0627\u063A\u0641\u0631 \u0644\u0648\u0627\u0644\u062F\u064A\u0651 \u0648\u0627\u0631\u062D\u0645\u0647\u0645\u0627', purpose: 'For Parents' },
  { ar: '\u0627\u0644\u0644\u0651\u0647\u0645\u0651 \u0627\u0631\u0632\u0642\u0646\u064A \u0631\u0632\u0642\u0627\u064B \u062D\u0644\u0627\u0644\u0627\u064B \u0637\u064A\u0651\u0628\u0627\u064B', purpose: 'For Halal Rizq' },
  { ar: '\u0627\u0644\u0644\u0651\u0647\u0645\u0651 \u0625\u0646\u0651\u064A \u0623\u0633\u0623\u0644\u0643 \u0627\u0644\u062A\u0648\u0628\u0629 \u0648\u0627\u0644\u0645\u063A\u0641\u0631\u0629', purpose: 'Repentance' },
  { ar: '\u0627\u0644\u0644\u0651\u0647\u0645\u0651 \u0627\u0647\u062F\u0646\u064A \u0641\u064A\u0645\u0646 \u0647\u062F\u064A\u062A', purpose: 'Guidance' },
  { ar: '\u0627\u0644\u0644\u0651\u0647\u0645\u0651 \u0628\u0627\u0631\u0643 \u0644\u064A \u0641\u064A \u0639\u0645\u0631\u064A \u0648\u0639\u0645\u0644\u064A', purpose: 'Barakah in Life' },
  { ar: '\u0627\u0644\u0644\u0651\u0647\u0645\u0651 \u0627\u0634\u0641\u0646\u064A \u0634\u0641\u0627\u0621\u064B \u0644\u0627 \u064A\u063A\u0627\u062F\u0631 \u0633\u0642\u0645\u0627\u064B', purpose: 'Healing' },
  { ar: '\u0627\u0644\u0644\u0651\u0647\u0645\u0651 \u064A\u0633\u0651\u0631 \u0644\u064A \u0623\u0645\u0631\u064A \u0648\u0627\u0634\u0631\u062D \u0644\u064A \u0635\u062F\u0631\u064A', purpose: 'Ease in Affairs' },
  { ar: '\u0627\u0644\u0644\u0651\u0647\u0645\u0651 \u0627\u0631\u0632\u0642\u0646\u064A \u062D\u0633\u0646 \u0627\u0644\u062E\u0627\u062A\u0645\u0629', purpose: 'Good Ending' },
  { ar: '\u0627\u0644\u0644\u0651\u0647\u0645\u0651 \u0625\u0646\u0651\u064A \u0623\u0639\u0648\u0630 \u0628\u0643 \u0645\u0646 \u0627\u0644\u0647\u0645\u0651 \u0648\u0627\u0644\u062D\u0632\u0646', purpose: 'From Worry' },
  { ar: '\u0627\u0644\u0644\u0651\u0647\u0645\u0651 \u0627\u062C\u0639\u0644 \u0627\u0644\u0642\u0631\u0622\u0646 \u0631\u0628\u064A\u0639 \u0642\u0644\u0628\u064A', purpose: 'Quran in Heart' },
  { ar: '\u0627\u0644\u0644\u0651\u0647\u0645\u0651 \u0627\u063A\u0641\u0631 \u0644\u064A \u0630\u0646\u0628\u064A \u0643\u0644\u0651\u0647', purpose: 'Full Forgiveness' },
  { ar: '\u0631\u064E\u0628\u064E\u0651\u0646\u064E\u0627 \u0647\u064E\u0628\u0652 \u0644\u064E\u0646\u064E\u0627 \u0645\u0650\u0646\u0652 \u0623\u064E\u0632\u0652\u0648\u064E\u0627\u062C\u0650\u0646\u064E\u0627 \u0648\u064E\u0630\u064F\u0631\u0651\u0650\u064A\u064E\u0651\u0627\u062A\u0650\u0646\u064E\u0627 \u0642\u064F\u0631\u064E\u0651\u0629\u064E \u0623\u064E\u0639\u0652\u064A\u064F\u0646\u064D', purpose: 'For Family' },
];

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const TAB_LIST = [
  { key: 'times', label: 'Prayer Times' },
  { key: 'tracker', label: 'Tracker' },
  { key: 'adhkar', label: 'Adhkar' },
  { key: 'surahs', label: 'Surahs' },
  { key: 'dailyduas', label: 'Daily Duas' },
  { key: 'duas', label: 'Duas' },
];

export default function Prayers() {
  const showToast = useToast();
  const today = todayStr();
  const [prayerTimes, setPrayerTimes] = useState(null);
  const [loading, setLoading] = useState(true);
  const [usingFallback, setUsingFallback] = useState(false);
  const [tab, setTab] = useState('times');
  const [nextPrayer, setNextPrayer] = useState(null);
  const [countdown, setCountdown] = useState('');
  const [adhkarDone, setAdhkarDone] = useLocalStorage('adhkarDone', {});
  const [prayerCompletionLog, setPrayerCompletionLog] = useLocalStorage('prayerCompletionLog', {});
  const [surahChecklistLog, setSurahChecklistLog] = useLocalStorage('surahChecklistLog', {});
  const [duaChecklistLog, setDuaChecklistLog] = useLocalStorage('duaChecklistLog', {});

  useEffect(() => { fetchPrayerTimes(); }, []);

  useEffect(() => {
    if (!prayerTimes || !nextPrayer) return;
    const timer = setInterval(() => {
      const [h, m] = prayerTimes[nextPrayer].split(':').map(Number);
      const target = new Date(); target.setHours(h, m, 0, 0);
      // After Isha the next prayer is tomorrow's Fajr
      const [ih, im] = prayerTimes.Isha.split(':').map(Number);
      const nowD = new Date();
      if (nextPrayer === 'Fajr' && nowD.getHours() * 60 + nowD.getMinutes() >= ih * 60 + im) target.setDate(target.getDate() + 1);
      const diff = target - new Date();
      if (diff <= 0) { calculateNext(prayerTimes); return; }
      const hh = Math.floor(diff / 3600000); const mm = Math.floor((diff % 3600000) / 60000); const ss = Math.floor((diff % 60000) / 1000);
      setCountdown(`${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`);
    }, 1000);
    return () => clearInterval(timer);
  }, [prayerTimes, nextPrayer]);

  const fetchPrayerTimes = async () => {
    setLoading(true);
    try {
      const { timings, fallback } = await getTodayPrayerTimes();
      setPrayerTimes(timings); calculateNext(timings); setUsingFallback(fallback);
    } catch { /* offline or API down: the page shows an error message */ }
    setLoading(false);
  };

  const calculateNext = (times) => {
    const nowMins = new Date().getHours() * 60 + new Date().getMinutes();
    for (const name of PRAYER_NAMES) {
      const [h, m] = times[name].split(':').map(Number);
      if (h * 60 + m > nowMins) { setNextPrayer(name); return; }
    }
    setNextPrayer('Fajr');
  };

  // ── Adhkar helpers ──
  const getTodayAdhkarKey = (period) => `${today}_${period}`;
  const getAdhkarCount = (period, idx) => (adhkarDone[getTodayAdhkarKey(period)] || {})[idx] || 0;
  const incrementAdhkar = (period, idx, max) => {
    const key = getTodayAdhkarKey(period);
    const current = (adhkarDone[key] || {})[idx] || 0;
    if (current >= max) return;
    setAdhkarDone(prev => ({ ...prev, [key]: { ...(prev[key] || {}), [idx]: current + 1 } }));
  };

  const morningDone = MORNING_ADHKAR.reduce((s, item, i) => s + (getAdhkarCount('morning', i) >= item.count ? 1 : 0), 0);
  const eveningDone = EVENING_ADHKAR.reduce((s, item, i) => s + (getAdhkarCount('evening', i) >= item.count ? 1 : 0), 0);

  // ── Prayer Tracker helpers ──
  const todayCompletion = prayerCompletionLog[today] || {};
  const completedCount = PRAYER_NAMES.filter(n => todayCompletion[n]).length;

  const togglePrayerCompletion = useCallback((name) => {
    setPrayerCompletionLog(prev => {
      const dayLog = prev[today] || {};
      const updated = { ...prev, [today]: { ...dayLog, [name]: !dayLog[name] } };
      return updated;
    });
    showToast(todayCompletion[name] ? `${name} unmarked` : `${name} completed!`);
  }, [today, todayCompletion, setPrayerCompletionLog, showToast]);

  const prayerStreak = useMemo(() => {
    let streak = 0;
    const d = new Date();
    d.setDate(d.getDate() - 1); // start from yesterday
    while (true) {
      const dateStr = dateKey(d);
      const log = prayerCompletionLog[dateStr];
      if (!log || PRAYER_NAMES.filter(n => log[n]).length < 5) break;
      streak++;
      d.setDate(d.getDate() - 1);
    }
    return streak;
  }, [prayerCompletionLog]);

  // ── Prayer Insights (for times tab) ──
  const weekInsights = useMemo(() => {
    const now = new Date();
    const dayOfWeek = now.getDay(); // 0=Sun
    // Get Monday of this week
    const monday = new Date(now);
    monday.setDate(now.getDate() - ((dayOfWeek + 6) % 7));

    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      days.push(dateKey(d));
    }

    const prayerCounts = {};
    PRAYER_NAMES.forEach(n => { prayerCounts[n] = 0; });
    let totalCompleted = 0;
    let totalPossible = 0;

    days.forEach(dateStr => {
      const log = prayerCompletionLog[dateStr];
      // Only count days up to today
      if (dateStr > today) return;
      totalPossible += 5;
      PRAYER_NAMES.forEach(n => {
        if (log && log[n]) {
          prayerCounts[n]++;
          totalCompleted++;
        }
      });
    });

    let mostMissed = null;
    let mostMissedCount = Infinity;
    PRAYER_NAMES.forEach(n => {
      if (prayerCounts[n] < mostMissedCount) {
        mostMissedCount = prayerCounts[n];
        mostMissed = n;
      }
    });

    const avgPct = totalPossible > 0 ? Math.round((totalCompleted / totalPossible) * 100) : 0;

    return { days, prayerCounts, totalCompleted, totalPossible, mostMissed, avgPct };
  }, [prayerCompletionLog, today]);

  // ── Surah Checklist helpers ──
  const todaySurahsDone = surahChecklistLog[today] || [];
  const currentDayOfWeek = new Date().getDay(); // 0=Sun, 5=Fri, 4=Thu

  const applicableSurahsToday = useMemo(() => {
    return DAILY_SURAHS.map((s, i) => {
      if (s.time === 'Friday' && currentDayOfWeek !== 5) return null;
      if (s.time === 'Thursday Night' && currentDayOfWeek !== 4) return null;
      return i;
    }).filter(i => i !== null);
  }, [currentDayOfWeek]);

  const toggleSurah = useCallback((idx) => {
    setSurahChecklistLog(prev => {
      const current = prev[today] || [];
      const updated = current.includes(idx) ? current.filter(i => i !== idx) : [...current, idx];
      return { ...prev, [today]: updated };
    });
  }, [today, setSurahChecklistLog]);

  const surahsDoneCount = todaySurahsDone.filter(i => applicableSurahsToday.includes(i)).length;

  // ── Daily Duas Checklist helpers ──
  const todayDuasDone = duaChecklistLog[today] || [];

  const toggleDailyDua = useCallback((idx) => {
    setDuaChecklistLog(prev => {
      const current = prev[today] || [];
      const updated = current.includes(idx) ? current.filter(i => i !== idx) : [...current, idx];
      return { ...prev, [today]: updated };
    });
  }, [today, setDuaChecklistLog]);

  return (
    <div>
      <div className="section-header">
        <h2 className="section-title">Prayers & Adhkar</h2>
      </div>

      {/* Tab bar - scrollable */}
      <div style={{
        display: 'flex', gap: 4, overflowX: 'auto', paddingBottom: 8,
        marginBottom: 16, scrollbarWidth: 'none',
      }}>
        {TAB_LIST.map(t => (
          <button
            key={t.key}
            className={`tab-btn${tab === t.key ? ' active' : ''}`}
            onClick={() => setTab(t.key)}
            style={{ whiteSpace: 'nowrap', flexShrink: 0 }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ═══════ TIMES TAB ═══════ */}
      {tab === 'times' && (
        <div>
          {loading ? (
            <div style={{ textAlign: 'center', padding: 40, color: 'var(--text3)' }}>Loading prayer times...</div>
          ) : !prayerTimes ? (
            <div style={{ textAlign: 'center', padding: 40, color: 'var(--text3)' }}>Unable to fetch prayer times. Check your internet connection.</div>
          ) : (
            <>
              {usingFallback && (
                <div style={{ marginBottom: 12, padding: '8px 12px', borderRadius: 'var(--radius)', background: 'var(--accent-soft)', color: 'var(--text2)', fontSize: 12, textAlign: 'center' }}>
                  Location is off, so these are Mecca's times. Allow location access to see your city's times.
                </div>
              )}
              <div className="card" style={{ textAlign: 'center', marginBottom: 16, background: 'var(--accent-dark)', border: '1px solid var(--accent)', color: '#fff' }}>
                <div style={{ fontSize: 11, opacity: 0.8, textTransform: 'uppercase', letterSpacing: '0.06em' }}>NEXT PRAYER</div>
                <div style={{ fontFamily: 'var(--font-heading)', fontSize: '1.6rem', fontWeight: 700, margin: '4px 0' }}>{nextPrayer}</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.4rem', color: 'var(--gold)' }}>{countdown}</div>
                <div style={{ fontSize: 10, opacity: 0.8 }}>REMAINING</div>
              </div>

              <div className="prayer-times-grid">
                {[...PRAYER_NAMES, 'Sunrise'].map(name => {
                  const isNext = name === nextPrayer;
                  const isPast = prayerTimes[name] && (() => { const [h, m] = prayerTimes[name].split(':').map(Number); return h * 60 + m <= new Date().getHours() * 60 + new Date().getMinutes(); })();
                  return (
                    <div key={name} className={`prayer-card${isNext ? ' next' : ''}`} style={{ opacity: isPast && !isNext ? 0.8 : 1 }}>
                      <div className="prayer-name">{name}</div>
                      <div className="prayer-time-value">{prayerTimes[name]}</div>
                      {isNext && <div style={{ fontSize: 10, color: 'var(--accent)', marginTop: 4, fontWeight: 700 }}>NEXT</div>}
                    </div>
                  );
                })}
              </div>

              {/* ── Prayer Insights Section ── */}
              <div style={{
                marginTop: 24, padding: '18px 20px', background: 'var(--bg2)',
                borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)',
              }}>
                <div style={{
                  fontSize: 13, fontWeight: 700, color: 'var(--text)', marginBottom: 14,
                  fontFamily: 'var(--font-heading)', textTransform: 'uppercase', letterSpacing: '0.04em',
                }}>
                  Prayer Insights - This Week
                </div>

                {/* Weekly grid */}
                <div style={{ display: 'flex', gap: 6, marginBottom: 16 }}>
                  {weekInsights.days.map((dateStr) => {
                    const log = prayerCompletionLog[dateStr] || {};
                    const done = PRAYER_NAMES.filter(n => log[n]).length;
                    const isFuture = dateStr > today;
                    const isToday = dateStr === today;
                    const pct = done / 5;
                    return (
                      <div key={dateStr} style={{
                        flex: 1, textAlign: 'center', padding: '8px 4px',
                        borderRadius: 'var(--radius)', border: isToday ? '1px solid var(--accent)' : '1px solid transparent',
                        opacity: isFuture ? 0.7 : 1,
                      }}>
                        <div style={{ fontSize: 10, color: 'var(--text2)', marginBottom: 4 }}>
                          {DAY_NAMES[(new Date(dateStr + 'T12:00:00').getDay())]}
                        </div>
                        <div style={{
                          width: 28, height: 28, borderRadius: '50%', margin: '0 auto 4px',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: 11, fontWeight: 700, fontFamily: 'var(--font-mono)',
                          background: done === 5 ? 'var(--green)' : pct > 0 ? 'var(--accent-soft)' : 'var(--bg2)',
                          color: done === 5 ? '#fff' : pct > 0 ? 'var(--accent)' : 'var(--text3)',
                          border: `1px solid ${done === 5 ? 'var(--green)' : 'var(--border)'}`,
                        }}>
                          {isFuture ? '-' : done}
                        </div>
                        <div style={{ fontSize: 9, color: 'var(--text3)' }}>
                          {isFuture ? '' : `/5`}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Stats row */}
                <div style={{ display: 'flex', gap: 12 }}>
                  <div style={{
                    flex: 1, padding: '10px 12px', background: 'var(--bg2)', borderRadius: 'var(--radius)',
                    border: '1px solid var(--border)', textAlign: 'center',
                  }}>
                    <div style={{ fontSize: 10, color: 'var(--text3)', textTransform: 'uppercase', marginBottom: 4 }}>Avg Completion</div>
                    <div style={{ fontSize: 18, fontWeight: 700, fontFamily: 'var(--font-mono)', color: weekInsights.avgPct >= 80 ? 'var(--green)' : weekInsights.avgPct >= 50 ? 'var(--gold)' : 'var(--text)' }}>
                      {weekInsights.avgPct}%
                    </div>
                  </div>
                  <div style={{
                    flex: 1, padding: '10px 12px', background: 'var(--bg2)', borderRadius: 'var(--radius)',
                    border: '1px solid var(--border)', textAlign: 'center',
                  }}>
                    <div style={{ fontSize: 10, color: 'var(--text3)', textTransform: 'uppercase', marginBottom: 4 }}>Most Missed</div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)' }}>
                      {weekInsights.mostMissed || '-'}
                    </div>
                  </div>
                  <div style={{
                    flex: 1, padding: '10px 12px', background: 'var(--bg2)', borderRadius: 'var(--radius)',
                    border: '1px solid var(--border)', textAlign: 'center',
                  }}>
                    <div style={{ fontSize: 10, color: 'var(--text3)', textTransform: 'uppercase', marginBottom: 4 }}>Streak</div>
                    <div style={{ fontSize: 18, fontWeight: 700, fontFamily: 'var(--font-mono)', color: prayerStreak > 0 ? 'var(--gold)' : 'var(--text3)' }}>
                      {prayerStreak}d
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* ═══════ TRACKER TAB ═══════ */}
      {tab === 'tracker' && (
        <div>
          {/* Daily progress bar */}
          <div className="prayer-progress-wrapper">
            <div className="prayer-progress-label">
              <span>Today's Progress</span>
              <span className="prayer-progress-pct">{completedCount}/5</span>
            </div>
            <div className="prayer-progress-bar-bg">
              <div className="prayer-progress-bar-fill" style={{ width: `${(completedCount / 5) * 100}%` }} />
            </div>
            {completedCount === 5 && (
              <div style={{ textAlign: 'center', marginTop: 8, fontSize: 12, color: 'var(--green)', fontWeight: 600 }}>
                All prayers completed today!
              </div>
            )}
          </div>

          {/* Streak */}
          {prayerStreak > 0 && (
            <div className="prayer-streak-display">
              <span className="streak-current">
                <span className="streak-flame">{prayerStreak}</span>
              </span>
              <span className="streak-label">day streak (all 5 prayers)</span>
            </div>
          )}

          {/* Prayer checkboxes */}
          <div className="prayer-completion-grid">
            {PRAYER_NAMES.map(name => {
              const isDone = !!todayCompletion[name];
              const timeStr = prayerTimes ? prayerTimes[name] : '--:--';
              return (
                <div
                  key={name}
                  className={`prayer-completion-card ${isDone ? 'prayer-done' : ''}`}
                  onClick={() => togglePrayerCompletion(name)}
                >
                  <div className="prayer-card-checkbox">
                    <input type="checkbox" checked={isDone} readOnly />
                  </div>
                  <div className="prayer-card-name">{name}</div>
                  <div className="prayer-card-time">{timeStr}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ═══════ ADHKAR TAB ═══════ */}
      {tab === 'adhkar' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, alignItems: 'start' }}>
          {/* Morning Column */}
          <div>
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              marginBottom: 12, padding: '10px 14px', background: 'var(--bg2)',
              borderRadius: 'var(--radius)', border: '1px solid var(--border)',
            }}>
              <span style={{ fontFamily: 'var(--font-arabic)', fontSize: '1.1rem', color: 'var(--gold)', fontWeight: 700 }}>
                اذكار الصباح
              </span>
              <span style={{
                fontSize: 12, fontWeight: 700, fontFamily: 'var(--font-mono)',
                color: morningDone === MORNING_ADHKAR.length ? 'var(--green)' : 'var(--text2)',
              }}>
                {morningDone}/{MORNING_ADHKAR.length}
              </span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {MORNING_ADHKAR.map((item, i) => (
                <AdhkarCard key={`m${i}`} item={item} period="morning" idx={i} getCount={getAdhkarCount} increment={incrementAdhkar} />
              ))}
            </div>
          </div>

          {/* Evening Column */}
          <div>
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              marginBottom: 12, padding: '10px 14px', background: 'var(--bg2)',
              borderRadius: 'var(--radius)', border: '1px solid var(--border)',
            }}>
              <span style={{ fontFamily: 'var(--font-arabic)', fontSize: '1.1rem', color: 'var(--gold)', fontWeight: 700 }}>
                اذكار المساء
              </span>
              <span style={{
                fontSize: 12, fontWeight: 700, fontFamily: 'var(--font-mono)',
                color: eveningDone === EVENING_ADHKAR.length ? 'var(--green)' : 'var(--text2)',
              }}>
                {eveningDone}/{EVENING_ADHKAR.length}
              </span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {EVENING_ADHKAR.map((item, i) => (
                <AdhkarCard key={`e${i}`} item={item} period="evening" idx={i} getCount={getAdhkarCount} increment={incrementAdhkar} />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ═══════ SURAHS TAB ═══════ */}
      {tab === 'surahs' && (
        <div>
          {/* Progress header */}
          <div style={{
            marginBottom: 16, padding: '12px 18px', background: 'var(--bg2)',
            borderRadius: 'var(--radius)', border: '1px solid var(--border)',
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)', fontFamily: 'var(--font-heading)' }}>
              Today's Surahs
            </span>
            <span style={{
              fontSize: 13, fontWeight: 700, fontFamily: 'var(--font-mono)',
              color: surahsDoneCount === applicableSurahsToday.length ? 'var(--green)' : 'var(--text2)',
            }}>
              {surahsDoneCount}/{applicableSurahsToday.length}
            </span>
          </div>

          <div className="surah-checklist-list">
            {DAILY_SURAHS.map((surah, i) => {
              const isApplicable = applicableSurahsToday.includes(i);
              const isDone = todaySurahsDone.includes(i);
              return (
                <div
                  key={i}
                  className={`surah-checklist-item ${isDone ? 'surah-done' : ''}`}
                  onClick={() => isApplicable && toggleSurah(i)}
                  style={{ opacity: !isApplicable ? 0.55 : 1 }}
                >
                  <input type="checkbox" checked={isDone} readOnly />
                  <div className="surah-info">
                    <span className="surah-arabic">{surah.name}</span>
                    <span className="surah-name">{surah.en}</span>
                  </div>
                  <div className="surah-meta">
                    <span>{surah.time}</span>
                    <span>{surah.benefit}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ═══════ DAILY DUAS TAB ═══════ */}
      {tab === 'dailyduas' && (
        <div>
          {/* Progress header */}
          <div style={{
            marginBottom: 16, padding: '12px 18px', background: 'var(--bg2)',
            borderRadius: 'var(--radius)', border: '1px solid var(--border)',
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)', fontFamily: 'var(--font-heading)' }}>
              Daily Duas Progress
            </span>
            <span style={{
              fontSize: 13, fontWeight: 700, fontFamily: 'var(--font-mono)',
              color: todayDuasDone.length === DAILY_DUAS.length ? 'var(--green)' : 'var(--text2)',
            }}>
              {todayDuasDone.length}/{DAILY_DUAS.length}
            </span>
          </div>

          {/* Progress bar */}
          <div style={{
            marginBottom: 16, height: 6, borderRadius: 3, background: 'var(--border)', overflow: 'hidden',
          }}>
            <div style={{
              height: '100%', width: `${(todayDuasDone.length / DAILY_DUAS.length) * 100}%`,
              background: todayDuasDone.length === DAILY_DUAS.length ? 'var(--green)' : 'var(--accent)',
              borderRadius: 3, transition: 'width 0.3s ease',
            }} />
          </div>

          <div className="dua-checklist-list">
            {DAILY_DUAS.map((dua, i) => {
              const isDone = todayDuasDone.includes(i);
              return (
                <div
                  key={i}
                  className={`dua-checklist-item ${isDone ? 'dua-done' : ''}`}
                  onClick={() => toggleDailyDua(i)}
                >
                  <input type="checkbox" checked={isDone} readOnly />
                  <p className="dua-arabic">{dua.ar}</p>
                  <span className="dua-purpose">{dua.purpose}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ═══════ DUAS TAB (existing) ═══════ */}
      {tab === 'duas' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}>
          {DUAS.map((dua, i) => (
            <div key={i} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <p style={{ fontFamily: 'var(--font-arabic)', fontSize: '1.2rem', direction: 'rtl', color: 'var(--gold)', lineHeight: 2 }}>{dua.arabic}</p>
              <p style={{ fontSize: 12, color: 'var(--text2)', direction: 'rtl' }}>{dua.meaning}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function AdhkarCard({ item, period, idx, getCount, increment }) {
  const count = getCount(period, idx);
  const isDone = count >= item.count;

  return (
    <div
      className={`adhkar-item ${isDone ? 'done' : ''}`}
      onClick={() => increment(period, idx, item.count)}
    >
      <div className={`adhkar-check ${isDone ? 'checked' : ''}`}>
        {isDone && '\u2713'}
      </div>

      <div className="adhkar-content">
        <p className="adhkar-arabic">{item.ar}</p>
        <p className="adhkar-meaning">{item.meaning}</p>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span className="adhkar-source">{item.source}</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {item.count > 1 && (
              <div className="adhkar-progress-bg">
                <div className="adhkar-progress-fill" style={{ width: `${Math.min((count / item.count) * 100, 100)}%` }} />
              </div>
            )}
            <span
              className="adhkar-count"
              style={{
                background: isDone ? 'var(--green)' : 'var(--bg4)',
                color: isDone ? '#fff' : 'var(--text2)',
              }}
            >
              {item.count > 1 ? `${count}/${item.count}` : (isDone ? '\u2713' : `\u00D7${item.count}`)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
