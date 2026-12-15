// Textes de la page « Nos chiffres » du lien partenaire : audience, voyageurs, presse, vitrine,
// réseaux. Source : « STAYMAKOM Partner Fact Sheet » (nov. 2026),
// chiffres vérifiés en base le 30/11/2026. Hébreu à faire relire.

import type { PartnerLang } from "./types";

interface Item {
  title: string;
  text: string;
}

interface NumbersTexts {
  heroEyebrow: string;
  heroTitle: string;
  heroText: string;
  stats: { value: string; label: string }[];
  languagesTitle: string;
  languagesText: string;
  languages: string[];
  travelersTitle: string;
  travelers: Item[];
  showcaseTitle: string;
  showcaseText: string;
  hotelsTitle: string;
  pressTitle: string;
  press: Item[];
  socialTitle: string;
  socialText: string;
  /** Bouton final de la page publique (sans lien personnel) : ouvre WhatsApp avec un message prêt. */
  joinCta: string;
  /** Le message pré-rempli envoyé à STAYMAKOM sur WhatsApp. */
  joinMessage: string;
}

const fr: NumbersTexts = {
  heroEyebrow: "Ils nous suivent, ils nous lisent, ils réservent",
  heroTitle: "Votre histoire, devant les bonnes personnes.",
  heroText: "STAYMAKOM est une plateforme de réservation éditoriale : hôtels de charme et expériences choisis un par un, partout en Israël. Les voyageurs y entrent par l'envie, pas par le prix.",
  stats: [
    { value: "+13K", label: "Communauté sur les réseaux" },
    { value: "25-45", label: "L'âge de nos voyageurs" },
    { value: "6", label: "Langues sur le site" },
    { value: "40+", label: "Expériences en ligne" },
  ],
  languagesTitle: "Votre page, lue dans leur langue",
  languagesText: "Un voyageur qui comprend est un voyageur qui réserve. Le site se lit en six langues.",
  languages: ["English", "Français", "עברית", "Español", "Русский", "Deutsch"],
  travelersTitle: "Qui sont nos voyageurs",
  travelers: [
    { title: "D'ici et d'ailleurs", text: "Des Français et des Américains qui préparent leur voyage, et des Israéliens qui cherchent une escapade dans leur propre pays." },
    { title: "Sensibles au beau, 25 à 45 ans", text: "Ils cherchent du caractère, une histoire et de la qualité. Pas l'option la moins chère." },
    { title: "En couple, en famille, entre amis", text: "Une réservation d'expérience réunit en moyenne 4 à 5 personnes." },
    { title: "Prêts à dépenser", text: "Environ 1 100 ₪ en moyenne par réservation d'expérience." },
    { title: "Décidés", text: "La plupart réservent dans la semaine qui précède : un créneau libre aujourd'hui peut se remplir demain." },
    { title: "Sur leur téléphone", text: "En plein été, la grande majorité nous découvre sur mobile. Votre page est pensée pour ça." },
  ],
  showcaseTitle: "Voyez comment nous racontons",
  showcaseText: "Chaque partenaire a sa propre page : son histoire, ses photos, ses infos pratiques. Ouvrez-en une.",
  hotelsTitle: "À réserver aussi sur STAYMAKOM",
  pressTitle: "Ils parlent de nous",
  press: [
    { title: "The Jerusalem Post", text: "Un article consacré à STAYMAKOM." },
    { title: "i24NEWS", text: "STAYMAKOM à l'antenne." },
    { title: "Actualité Juive", text: "La presse juive francophone, dès le lancement." },
    { title: "Jewbuzz", text: "Collaboration et jeu-concours de lancement." },
  ],
  socialTitle: "Sur les réseaux",
  socialText: "Nous travaillons avec des créateurs voyage et lifestyle pour faire découvrir les lieux et les expériences. Allez voir.",
  joinCta: "On en parle ?",
  joinMessage: "Bonjour STAYMAKOM, j'ai vu vos chiffres. On continue à en parler ?",
};

const en: NumbersTexts = {
  heroEyebrow: "They follow us, they read us, they book",
  heroTitle: "Your story, in front of the right people.",
  heroText: "STAYMAKOM is an editorial booking platform: boutique hotels and experiences, chosen one by one, all across Israel. Travelers come in through desire, not price.",
  stats: [
    { value: "13K+", label: "Community on social" },
    { value: "25-45", label: "Age of our travelers" },
    { value: "6", label: "Site languages" },
    { value: "40+", label: "Experiences online" },
  ],
  languagesTitle: "Your page, read in their language",
  languagesText: "A traveler who understands is a traveler who books. The site reads in six languages.",
  languages: fr.languages,
  travelersTitle: "Who our travelers are",
  travelers: [
    { title: "International and local", text: "French and American travelers planning their trip, and Israelis looking for a getaway in their own country." },
    { title: "Design-sensitive, 25 to 45", text: "They look for character, story and quality. Not the cheapest option." },
    { title: "Couples, families and friends", text: "An experience booking brings together 4 to 5 guests on average." },
    { title: "Ready to spend", text: "Around ₪1,100 on average per experience booking." },
    { title: "Decisive", text: "Most book within a week of the experience: a free slot today can be full tomorrow." },
    { title: "On their phone", text: "At the height of summer, the great majority discover us on mobile. Your page is made for it." },
  ],
  showcaseTitle: "See how we tell stories",
  showcaseText: "Every partner has a page of their own: their story, their photos, their practical details. Open one.",
  hotelsTitle: "Also bookable on STAYMAKOM",
  pressTitle: "In the press",
  press: [
    { title: "The Jerusalem Post", text: "A feature on STAYMAKOM." },
    { title: "i24NEWS", text: "STAYMAKOM on air." },
    { title: "Actualité Juive", text: "French Jewish press, right from launch." },
    { title: "Jewbuzz", text: "Launch collaboration and contest." },
  ],
  socialTitle: "On social",
  socialText: "We work with travel and lifestyle creators to showcase places and experiences. Take a look.",
  joinCta: "Let's keep talking",
  joinMessage: "Hi STAYMAKOM, I've seen your numbers. Let's keep talking!",
};

const he: NumbersTexts = {
  heroEyebrow: "עוקבים אחרינו, קוראים אותנו, מזמינים",
  heroTitle: "הסיפור שלכם, מול האנשים הנכונים.",
  heroText: "STAYMAKOM היא פלטפורמת הזמנות עורכית: מלונות בוטיק וחוויות שנבחרו אחד אחד, בכל רחבי ישראל. המטיילים מגיעים דרך החשק, לא דרך המחיר.",
  stats: [
    { value: "13K+", label: "קהילה ברשתות" },
    { value: "25-45", label: "גיל המטיילים שלנו" },
    { value: "6", label: "שפות באתר" },
    { value: "40+", label: "חוויות באוויר" },
  ],
  languagesTitle: "העמוד שלכם, בשפה שלהם",
  languagesText: "מטייל שמבין הוא מטייל שמזמין. האתר נקרא בשש שפות.",
  languages: fr.languages,
  travelersTitle: "מי המטיילים שלנו",
  travelers: [
    { title: "מהארץ ומהעולם", text: "צרפתים ואמריקאים שמתכננים את הטיול שלהם, וישראלים שמחפשים חופשה בארץ." },
    { title: "רגישים לעיצוב, בני 25 עד 45", text: "הם מחפשים אופי, סיפור ואיכות. לא את האפשרות הזולה ביותר." },
    { title: "זוגות, משפחות וחברים", text: "הזמנת חוויה כוללת בממוצע 4 עד 5 אנשים." },
    { title: "מוכנים להוציא", text: "כ-1,100 ₪ בממוצע להזמנת חוויה." },
    { title: "מחליטים מהר", text: "רובם מזמינים בשבוע שלפני החוויה: מועד פנוי היום יכול להתמלא מחר." },
    { title: "מהטלפון", text: "בשיא הקיץ רובם הגדול מגלים אותנו בנייד. העמוד שלכם בנוי לזה." },
  ],
  showcaseTitle: "כך אנחנו מספרים סיפור",
  showcaseText: "לכל שותף יש עמוד משלו: הסיפור, התמונות והפרטים המעשיים. פתחו אחד.",
  hotelsTitle: "ניתן להזמין גם ב-STAYMAKOM",
  pressTitle: "כתבו עלינו",
  press: [
    { title: "The Jerusalem Post", text: "כתבה על STAYMAKOM." },
    { title: "i24NEWS", text: "STAYMAKOM בשידור." },
    { title: "Actualité Juive", text: "העיתונות היהודית הצרפתית, כבר מההשקה." },
    { title: "Jewbuzz", text: "שיתוף פעולה ותחרות לרגל ההשקה." },
  ],
  socialTitle: "ברשתות",
  socialText: "אנחנו עובדים עם יוצרי תוכן של טיולים ולייפסטייל כדי לחשוף מקומות וחוויות. הציצו.",
  joinCta: "בואו נמשיך לדבר",
  joinMessage: "היי STAYMAKOM, ראיתי את המספרים שלכם. בואו נמשיך לדבר!",
};

export const NUMBERS_TEXTS: Record<PartnerLang, NumbersTexts> = { fr, en, he };
