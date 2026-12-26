import type { AnswerWords } from './answer';
import type { Language } from './types';

/** The words around an answer. The answers themselves come from the API in the visitor's language. */
export interface Words extends AnswerWords {
  ask: string;
  send: string;
  close: string;
  back: string;
  more: string;
  newChat: string;
  tryThese: string;
  looking: string;
  reading: string;
  writing: string;
  person: string;
  personHint: string;
  yourName: string;
  yourEmail: string;
  call: string;
  leave: string;
  cancel: string;
  waiting: string;
  withPerson: string;
  helped: string;
  yes: string;
  no: string;
  thanks: string;
  whatMissing: string;
  openPage: string;
  loadingPage: string;
  gone: string;
  offline: string;
  again: string;
  onlyFrom: string;
}

export const WORDS: Record<Language, Words> = {
  en: {
    page: 'p. {n}',
    closed: 'Internal document',
    oneSays: 'One source says',
    otherSays: 'Another says',
    ask: 'Write your question',
    send: 'Send',
    close: 'Close',
    back: 'Back to the chat',
    more: 'More',
    newChat: 'Start a new chat',
    tryThese: 'Others asked',
    looking: 'Searching {n} sources',
    reading: 'Reading {n} passages',
    writing: 'Writing the answer',
    person: 'Talk to a person',
    personHint: 'We will write to you there if nobody can join now.',
    yourName: 'Your name',
    yourEmail: 'Your email address',
    call: 'Ask for a person',
    leave: 'Send',
    cancel: 'Not now',
    waiting: 'Waiting for a person. You can keep writing.',
    withPerson: 'You are talking with {name}',
    helped: 'Did this help?',
    yes: 'Yes',
    no: 'No',
    thanks: 'Thank you.',
    whatMissing: 'What was missing?',
    openPage: 'Open this page',
    loadingPage: 'Opening the document',
    gone: 'This document cannot be opened any more.',
    offline: 'No connection. Your question is still here.',
    again: 'Try again',
    onlyFrom: 'Answers come only from the documents of {name}.',
  },
  ta: {
    page: 'பக். {n}',
    closed: 'உள் ஆவணம்',
    oneSays: 'ஒரு ஆவணத்தில்',
    otherSays: 'இன்னொன்றில்',
    ask: 'உங்கள் கேள்வியை எழுதுங்கள்',
    send: 'அனுப்பு',
    close: 'மூடு',
    back: 'உரையாடலுக்குத் திரும்பு',
    more: 'மேலும்',
    newChat: 'புதிய உரையாடல்',
    tryThese: 'மற்றவர்கள் கேட்டவை',
    looking: '{n} ஆவணங்களில் தேடுகிறேன்',
    reading: '{n} பகுதிகளைப் படிக்கிறேன்',
    writing: 'பதில் எழுதுகிறேன்',
    person: 'ஒருவரிடம் பேச',
    personHint: 'இப்போது யாரும் இல்லையென்றால் இந்த முகவரிக்கு எழுதுவோம்.',
    yourName: 'உங்கள் பெயர்',
    yourEmail: 'உங்கள் மின்னஞ்சல்',
    call: 'ஒருவரை அழை',
    leave: 'அனுப்பு',
    cancel: 'இப்போது வேண்டாம்',
    waiting: 'ஒருவர் சேரும் வரை காத்திருக்கிறோம். நீங்கள் தொடர்ந்து எழுதலாம்.',
    withPerson: '{name} உங்களுடன் பேசுகிறார்',
    helped: 'இது உதவியாக இருந்ததா?',
    yes: 'ஆம்',
    no: 'இல்லை',
    thanks: 'நன்றி.',
    whatMissing: 'எது விடுபட்டது?',
    openPage: 'இந்தப் பக்கத்தைத் திற',
    loadingPage: 'ஆவணம் திறக்கிறது',
    gone: 'இந்த ஆவணத்தை இனி திறக்க முடியாது.',
    offline: 'இணைப்பு இல்லை. உங்கள் கேள்வி இங்கேயே உள்ளது.',
    again: 'மீண்டும் முயற்சி செய்',
    onlyFrom: 'பதில்கள் {name} ஆவணங்களில் இருந்து மட்டுமே.',
  },
  tl: {
    page: 'pakkam {n}',
    closed: 'Internal document',
    oneSays: 'Oru document-la',
    otherSays: 'Innonnula',
    ask: 'Unga kelvi-a ezhudhunga',
    send: 'Anuppu',
    close: 'Moodu',
    back: 'Chat-ku thirumbu',
    more: 'Innum',
    newChat: 'Pudhu chat',
    tryThese: 'Mathavanga kettadhu',
    looking: '{n} documents-la thedaren',
    reading: '{n} pagudhi padikiren',
    writing: 'Badhil ezhudharen',
    person: 'Oruthar kitta pesa',
    personHint: 'Ippo yaarum illana, indha email-ku ezhudhuvom.',
    yourName: 'Unga peyar',
    yourEmail: 'Unga email',
    call: 'Oruthara koopidu',
    leave: 'Anuppu',
    cancel: 'Ippo venaam',
    waiting: 'Oruthar varuvaanga. Neenga thodarndhu ezhudhalam.',
    withPerson: '{name} ungaloda pesaraanga',
    helped: 'Idhu udhaviya irundhucha?',
    yes: 'Aama',
    no: 'Illa',
    thanks: 'Nandri.',
    whatMissing: 'Enna vittu pochu?',
    openPage: 'Indha page-a thira',
    loadingPage: 'Document thirakudhu',
    gone: 'Indha document-a ini thirakka mudiyadhu.',
    offline: 'Connection illa. Unga kelvi inga dhaan iruku.',
    again: 'Marubadiyum try pannu',
    onlyFrom: 'Badhil ellam {name} documents-la irundhu mattum dhaan.',
  },
  hi: {
    page: 'पृ. {n}',
    closed: 'आंतरिक दस्तावेज़',
    oneSays: 'एक दस्तावेज़ में',
    otherSays: 'दूसरे में',
    ask: 'अपना सवाल लिखें',
    send: 'भेजें',
    close: 'बंद करें',
    back: 'चैट पर वापस',
    more: 'और',
    newChat: 'नई चैट',
    tryThese: 'दूसरों ने पूछा',
    looking: '{n} दस्तावेज़ों में खोज रहा हूँ',
    reading: '{n} हिस्से पढ़ रहा हूँ',
    writing: 'जवाब लिख रहा हूँ',
    person: 'किसी व्यक्ति से बात करें',
    personHint: 'अगर अभी कोई नहीं है, तो हम आपको इसी पते पर लिखेंगे।',
    yourName: 'आपका नाम',
    yourEmail: 'आपका ईमेल',
    call: 'किसी को बुलाएँ',
    leave: 'भेजें',
    cancel: 'अभी नहीं',
    waiting: 'कोई जल्द जुड़ेगा। आप लिखते रह सकते हैं।',
    withPerson: 'आप {name} से बात कर रहे हैं',
    helped: 'क्या इससे मदद मिली?',
    yes: 'हाँ',
    no: 'नहीं',
    thanks: 'धन्यवाद।',
    whatMissing: 'क्या छूट गया?',
    openPage: 'यह पेज खोलें',
    loadingPage: 'दस्तावेज़ खुल रहा है',
    gone: 'यह दस्तावेज़ अब नहीं खुल सकता।',
    offline: 'कनेक्शन नहीं है। आपका सवाल यहीं है।',
    again: 'फिर कोशिश करें',
    onlyFrom: 'जवाब केवल {name} के दस्तावेज़ों से आते हैं।',
  },
  ar: {
    page: 'ص {n}',
    closed: 'وثيقة داخلية',
    oneSays: 'يقول أحد المصادر',
    otherSays: 'ويقول مصدر آخر',
    ask: 'اكتب سؤالك',
    send: 'إرسال',
    close: 'إغلاق',
    back: 'العودة إلى المحادثة',
    more: 'المزيد',
    newChat: 'محادثة جديدة',
    tryThese: 'سأل آخرون',
    looking: 'أبحث في {n} من المصادر',
    reading: 'أقرأ {n} من المقاطع',
    writing: 'أكتب الجواب',
    person: 'التحدث إلى موظف',
    personHint: 'إن لم يكن أحد متاحًا الآن فسنكتب إليك على هذا العنوان.',
    yourName: 'اسمك',
    yourEmail: 'بريدك الإلكتروني',
    call: 'اطلب موظفًا',
    leave: 'إرسال',
    cancel: 'ليس الآن',
    waiting: 'في انتظار أحد الموظفين. يمكنك متابعة الكتابة.',
    withPerson: 'أنت تتحدث مع {name}',
    helped: 'هل أفادك هذا؟',
    yes: 'نعم',
    no: 'لا',
    thanks: 'شكرًا لك.',
    whatMissing: 'ما الذي كان ناقصًا؟',
    openPage: 'افتح هذه الصفحة',
    loadingPage: 'جارٍ فتح الوثيقة',
    gone: 'لم يعد من الممكن فتح هذه الوثيقة.',
    offline: 'لا يوجد اتصال. سؤالك ما زال هنا.',
    again: 'حاول مرة أخرى',
    onlyFrom: 'الأجوبة من وثائق {name} فقط.',
  },
};

export const fill = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (_, name: string) => String(values[name] ?? ''));

/** The language the browser asks for, as far as we speak it. */
export function guess(...codes: (string | null | undefined)[]): Language {
  for (const code of codes) {
    const short = code?.slice(0, 2).toLowerCase();
    if (short === 'ta' || short === 'hi' || short === 'ar' || short === 'en') return short;
  }
  return 'en';
}
