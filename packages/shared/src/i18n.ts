import type { L10n, Lang } from './types';

export const LANGUAGE_NAMES: Record<Lang, string> = {
  en: 'English', hi: 'हिन्दी', bn: 'বাংলা', mr: 'मराठी', te: 'తెలుగు', ta: 'தமிழ்',
};

type Dict = Record<string, Record<Lang, string>>;

// Interface strings. Story dialogue is authored in English first; chapter titles and skills are translated
// in the content files. Missing translations fall back to English.
export const STRINGS: Dict = {
  tagline: {
    en: 'Stay alert. Play smart. Protect your world.',
    hi: 'सजग रहो। समझदारी से खेलो। अपनी दुनिया बचाओ।',
    bn: 'সজাগ থাকো। বুদ্ধি করে খেলো। নিজের জগৎ রক্ষা করো।',
    mr: 'सजग राहा. हुशारीने खेळा. तुमचे जग सुरक्षित ठेवा.',
    te: 'అప్రమత్తంగా ఉండు. తెలివిగా ఆడు. నీ ప్రపంచాన్ని కాపాడు.',
    ta: 'விழிப்புடன் இரு. புத்திசாலியாக விளையாடு. உன் உலகைக் காத்திடு.',
  },
  play: { en: 'Play', hi: 'खेलें', bn: 'খেলো', mr: 'खेळा', te: 'ఆడండి', ta: 'விளையாடு' },
  login: { en: 'Log in', hi: 'लॉग इन', bn: 'লগ ইন', mr: 'लॉग इन', te: 'లాగిన్', ta: 'உள்நுழை' },
  logout: { en: 'Log out', hi: 'लॉग आउट', bn: 'লগ আউট', mr: 'लॉग आउट', te: 'లాగ్ అవుట్', ta: 'வெளியேறு' },
  register: { en: 'Create family account', hi: 'परिवार खाता बनाएँ', bn: 'পারিবারিক অ্যাকাউন্ট খুলুন', mr: 'कुटुंब खाते तयार करा', te: 'కుటుంబ ఖాతా సృష్టించండి', ta: 'குடும்பக் கணக்கை உருவாக்கு' },
  email: { en: 'Parent email', hi: 'अभिभावक ईमेल', bn: 'অভিভাবকের ইমেল', mr: 'पालकांचा ईमेल', te: 'తల్లిదండ్రుల ఇమెయిల్', ta: 'பெற்றோர் மின்னஞ்சல்' },
  password: { en: 'Password', hi: 'पासवर्ड', bn: 'পাসওয়ার্ড', mr: 'पासवर्ड', te: 'పాస్‌వర్డ్', ta: 'கடவுச்சொல்' },
  guardianName: { en: 'Parent / guardian name', hi: 'अभिभावक का नाम', bn: 'অভিভাবকের নাম', mr: 'पालकांचे नाव', te: 'తల్లిదండ్రుల పేరు', ta: 'பெற்றோர் பெயர்' },
  whoIsPlaying: { en: 'Who is playing?', hi: 'कौन खेल रहा है?', bn: 'কে খেলছে?', mr: 'कोण खेळत आहे?', te: 'ఎవరు ఆడుతున్నారు?', ta: 'யார் விளையாடுகிறார்கள்?' },
  addPlayer: { en: 'Add player', hi: 'खिलाड़ी जोड़ें', bn: 'খেলোয়াড় যোগ করুন', mr: 'खेळाडू जोडा', te: 'ఆటగాడిని జోడించండి', ta: 'வீரரைச் சேர்' },
  language: { en: 'Language', hi: 'भाषा', bn: 'ভাষা', mr: 'भाषा', te: 'భాష', ta: 'மொழி' },
  settings: { en: 'Settings', hi: 'सेटिंग्स', bn: 'সেটিংস', mr: 'सेटिंग्ज', te: 'సెట్టింగ్‌లు', ta: 'அமைப்புகள்' },
  missions: { en: 'Missions', hi: 'मिशन', bn: 'মিশন', mr: 'मोहिमा', te: 'మిషన్‌లు', ta: 'பணிகள்' },
  chapters: { en: 'Chapters', hi: 'अध्याय', bn: 'অধ্যায়', mr: 'प्रकरणे', te: 'అధ్యాయాలు', ta: 'அத்தியாயங்கள்' },
  chapter: { en: 'Chapter', hi: 'अध्याय', bn: 'অধ্যায়', mr: 'प्रकरण', te: 'అధ్యాయం', ta: 'அத்தியாயம்' },
  interact: { en: 'Interact', hi: 'बात करें', bn: 'কথা বলো', mr: 'संवाद साधा', te: 'సంభాషించు', ta: 'உரையாடு' },
  talk: { en: 'Talk', hi: 'बात करें', bn: 'কথা বলো', mr: 'बोला', te: 'మాట్లాడు', ta: 'பேசு' },
  use: { en: 'Use', hi: 'उपयोग करें', bn: 'ব্যবহার করো', mr: 'वापरा', te: 'ఉపయోగించు', ta: 'பயன்படுத்து' },
  continue: { en: 'Continue', hi: 'आगे बढ़ें', bn: 'চালিয়ে যাও', mr: 'पुढे चला', te: 'కొనసాగించు', ta: 'தொடர்' },
  check: { en: 'Check', hi: 'जाँचें', bn: 'যাচাই করো', mr: 'तपासा', te: 'తనిఖీ చేయి', ta: 'சரிபார்' },
  close: { en: 'Close', hi: 'बंद करें', bn: 'বন্ধ করো', mr: 'बंद करा', te: 'మూసివేయి', ta: 'மூடு' },
  tryAgain: { en: 'Try again', hi: 'फिर से कोशिश करें', bn: 'আবার চেষ্টা করো', mr: 'पुन्हा प्रयत्न करा', te: 'మళ్ళీ ప్రయత్నించు', ta: 'மீண்டும் முயற்சி' },
  wellDone: { en: 'Well done, Prahari!', hi: 'शाबाश, प्रहरी!', bn: 'দারুণ, প্রহরী!', mr: 'शाब्बास, प्रहरी!', te: 'భేష్, ప్రహరి!', ta: 'அருமை, பிரஹரி!' },
  keepPractising: { en: 'Keep practising!', hi: 'अभ्यास जारी रखें!', bn: 'অনুশীলন চালিয়ে যাও!', mr: 'सराव सुरू ठेवा!', te: 'సాధన కొనసాగించు!', ta: 'பயிற்சியைத் தொடர்!' },
  warningSigns: { en: 'Warning signs found', hi: 'चेतावनी संकेत मिले', bn: 'সতর্ক সংকেত পাওয়া গেছে', mr: 'धोक्याची चिन्हे सापडली', te: 'హెచ్చరిక సంకేతాలు కనుగొన్నారు', ta: 'கண்டறிந்த எச்சரிக்கை அறிகுறிகள்' },
  tapSigns: { en: 'Tap anything that looks suspicious', hi: 'जो भी संदिग्ध लगे उस पर टैप करें', bn: 'সন্দেহজনক যা লাগে তাতে ট্যাপ করো', mr: 'संशयास्पद वाटणाऱ्या गोष्टींवर टॅप करा', te: 'అనుమానాస్పదంగా ఉన్నదానిపై నొక్కండి', ta: 'சந்தேகமாகத் தோன்றுவதைத் தட்டவும்' },
  home: { en: 'Gruham (Home)', hi: 'गृहम (घर)', bn: 'গৃহম (বাড়ি)', mr: 'गृहम (घर)', te: 'గృహం (ఇల్లు)', ta: 'க்ருஹம் (வீடு)' },
  school: { en: 'Shri Ram Vidyalaya', hi: 'श्री राम विद्यालय', bn: 'শ্রী রাম বিদ্যালয়', mr: 'श्री राम विद्यालय', te: 'శ్రీ రామ్ విద్యాలయ', ta: 'ஸ்ரீ ராம் வித்யாலயா' },
  datacenter: { en: 'Data Center', hi: 'डेटा सेंटर', bn: 'ডেটা সেন্টার', mr: 'डेटा सेंटर', te: 'డేటా సెంటర్', ta: 'தரவு மையம்' },
  restricted: { en: 'Restricted: parents only', hi: 'प्रतिबंधित: केवल अभिभावक', bn: 'সংরক্ষিত: শুধু অভিভাবক', mr: 'प्रतिबंधित: फक्त पालक', te: 'పరిమితం: తల్లిదండ్రులకు మాత్రమే', ta: 'தடைசெய்யப்பட்டது: பெற்றோர் மட்டும்' },
  vaultPassword: { en: 'Data Center password', hi: 'डेटा सेंटर पासवर्ड', bn: 'ডেটা সেন্টার পাসওয়ার্ড', mr: 'डेटा सेंटर पासवर्ड', te: 'డేటా సెంటర్ పాస్‌వర్డ్', ta: 'தரவு மைய கடவுச்சொல்' },
  unlock: { en: 'Unlock', hi: 'अनलॉक', bn: 'আনলক', mr: 'अनलॉक', te: 'అన్‌లాక్', ta: 'திற' },
  useBiometric: { en: 'Use fingerprint / face', hi: 'फ़िंगरप्रिंट / चेहरा इस्तेमाल करें', bn: 'আঙুলের ছাপ / মুখ ব্যবহার করুন', mr: 'फिंगरप्रिंट / चेहरा वापरा', te: 'వేలిముద్ర / ముఖం ఉపయోగించండి', ta: 'கைரேகை / முகம் பயன்படுத்து' },
  progress: { en: 'Progress', hi: 'प्रगति', bn: 'অগ্রগতি', mr: 'प्रगती', te: 'పురోగతి', ta: 'முன்னேற்றம்' },
  skills: { en: 'Skills', hi: 'कौशल', bn: 'দক্ষতা', mr: 'कौशल्ये', te: 'నైపుణ్యాలు', ta: 'திறன்கள்' },
  recommendations: { en: 'Recommendations', hi: 'सुझाव', bn: 'পরামর্শ', mr: 'शिफारसी', te: 'సిఫార్సులు', ta: 'பரிந்துரைகள்' },
  mistakes: { en: 'Mistakes to talk about', hi: 'बात करने लायक़ ग़लतियाँ', bn: 'আলোচনার মতো ভুল', mr: 'चर्चा करण्याजोग्या चुका', te: 'మాట్లాడాల్సిన తప్పులు', ta: 'பேச வேண்டிய தவறுகள்' },
  quality: { en: 'Graphics quality', hi: 'ग्राफ़िक्स गुणवत्ता', bn: 'গ্রাফিক্সের মান', mr: 'ग्राफिक्स दर्जा', te: 'గ్రాఫిక్స్ నాణ్యత', ta: 'வரைகலை தரம்' },
  music: { en: 'Music', hi: 'संगीत', bn: 'সঙ্গীত', mr: 'संगीत', te: 'సంగీతం', ta: 'இசை' },
  sound: { en: 'Sound', hi: 'ध्वनि', bn: 'শব্দ', mr: 'आवाज', te: 'ధ్వని', ta: 'ஒலி' },
  resume: { en: 'Resume', hi: 'जारी रखें', bn: 'আবার শুরু', mr: 'पुन्हा सुरू करा', te: 'కొనసాగించు', ta: 'தொடர்' },
  quit: { en: 'Quit to menu', hi: 'मेनू पर जाएँ', bn: 'মেনুতে ফিরুন', mr: 'मेनूवर जा', te: 'మెనూకు వెళ్ళు', ta: 'மெனுவுக்குச் செல்' },
  newMission: { en: 'New mission', hi: 'नया मिशन', bn: 'নতুন মিশন', mr: 'नवीन मोहीम', te: 'కొత్త మిషన్', ta: 'புதிய பணி' },
  goTo: { en: 'Go to', hi: 'यहाँ जाएँ', bn: 'যাও', mr: 'येथे जा', te: 'వెళ్ళు', ta: 'செல்' },
  computer: { en: 'Computer', hi: 'कंप्यूटर', bn: 'কম্পিউটার', mr: 'संगणक', te: 'కంప్యూటర్', ta: 'கணினி' },
  ask: { en: 'Ask a question', hi: 'सवाल पूछें', bn: 'প্রশ্ন করো', mr: 'प्रश्न विचारा', te: 'ప్రశ్న అడుగు', ta: 'கேள்வி கேள்' },
  offlineMode: { en: 'Offline mode: progress is saved on this device', hi: 'ऑफ़लाइन मोड: प्रगति इसी डिवाइस पर सहेजी गई है', bn: 'অফলাইন মোড: অগ্রগতি এই ডিভাইসে সংরক্ষিত', mr: 'ऑफलाइन मोड: प्रगती या डिव्हाइसवर जतन केली आहे', te: 'ఆఫ్‌లైన్ మోడ్: పురోగతి ఈ పరికరంలో సేవ్ అవుతుంది', ta: 'ஆஃப்லைன் பயன்முறை: முன்னேற்றம் இந்தச் சாதனத்தில் சேமிக்கப்படுகிறது' },
};

export function tr(key: string, lang: Lang): string {
  const e = STRINGS[key];
  if (!e) return key;
  return e[lang] || e.en;
}

export function loc(v: L10n, lang: Lang): string {
  return v[lang] || v.en;
}
