// Contenu de la page itinéraire de Benny (du dimanche 20 au jeudi 31 décembre 2026), en français.
// Uniquement ce que le client peut voir : les notes internes (prestataires, contraintes, vrais noms d'hôtels)
// ne doivent JAMAIS être écrites ici, elles partiraient dans le site public.
// Tel Aviv et Jérusalem : un bandeau et un petit encadré (ce qu'on peut organiser), sans détail jour par jour.
// Tsfat et Kinneret : le détail, repris de ce que STAYMAKOM propose déjà dans le catalogue.

import { resizedImageUrl } from "@/lib/imageUrl";
import heroDesertRoad from "@/assets/hero-road-desert.jpg";
import safed from "@/assets/safed.webp";
// Photo du lac : « View of the Sea of Galilee (14633578504) », Jesse Davis, Wikimedia Commons, licence CC BY 2.0 (crédit en pied de page).
import kinneret from "@/assets/itineraires/kinneret.jpg";

const img = (url: string, width = 900) => resizedImageUrl(url, width) as string;
const STORAGE = "https://uqeipzfdhyjkjzvqbkeu.supabase.co/storage/v1/object/public";
const OLD_STORAGE = "https://fduagvpolipfvnrhtkxz.supabase.co/storage/v1/object/public";

// Photos libres de droits (Unsplash), les mêmes que sur les pages de Jade et Vern.
const unsplash = (id: string, width = 900) =>
  `https://images.unsplash.com/photo-${id}?w=${width}&q=75&auto=format&fit=crop`;

export const HERO_IMAGE = heroDesertRoad;

export const DATES = "Du dimanche 20 au jeudi 31 décembre";

export const PHOTO_CREDITS = "Photo du lac de Tibériade : Jesse Davis, CC BY 2.0, via Wikimedia Commons";

export type Slot = {
  moment: string;
  title: string;
  description?: string;
  /** Petite liste non cliquable : plusieurs possibilités. */
  options?: string[];
  photo?: string;
};

export type Day = {
  number: number;
  date: string;
  title: string;
  slots: Slot[];
};

/** Un hôtel proposé, sous son nom d'ambiance (jamais le vrai nom). */
export type Stay = {
  name: string;
  description: string;
  photo: string;
};

/** Petit encadré sous le bandeau d'une étape non détaillée : ce qu'on peut organiser. */
export type Note = {
  title: string;
  text: string;
  /** Bouton vers une autre page (ex. la sélection d'appartements). */
  link?: { label: string; href: string };
  /** Petite phrase au-dessus de la liste d'idées. */
  ideasIntro?: string;
  ideas?: string[];
};

export type Chapter = {
  id: string;
  name: string;
  days: string;
  dates: string;
  photo: string;
  intro?: string;
  note?: Note;
  list: Day[];
  stays?: Stay[];
};

export const CHAPTERS: Chapter[] = [
  {
    id: "tel-aviv",
    name: "Tel Aviv",
    days: "Jours 1 à 5",
    dates: "20 au 24 déc.",
    photo: unsplash("1500990702037-7620ccb6a60a", 1600),
    note: {
      title: "Votre appartement",
      text: "Notre sélection d'appartements vous attend, il ne reste plus qu'à choisir.",
      link: { label: "Voir les appartements", href: "/appartements-tel-aviv" },
      ideasIntro: "Et pour le reste du séjour, on s'occupe aussi de :",
      ideas: ["Transferts aéroport", "Location de voiture", "Activités et visites", "Tables au restaurant"],
    },
    list: [],
  },
  {
    id: "jerusalem",
    name: "Jérusalem",
    days: "Jours 6 à 8",
    dates: "25 au 27 déc.",
    photo: unsplash("1697054810280-8e83633002e5", 1600),
    note: {
      title: "Visites et activités",
      text: "On peut organiser vos visites et vos activités. Quelques idées :",
      ideas: [
        "Dégustation de vin dans les montagnes de Judée",
        "Visite des tunnels de Jérusalem",
        "Balade à vélo dans la forêt de Jérusalem",
        "Food tour au marché Mahane Yehuda",
        "Spectacle de nuit à la Tour de David",
      ],
    },
    list: [],
  },
  {
    id: "tsfat",
    name: "Tsfat",
    days: "Jours 9 et 10",
    dates: "28 et 29 déc.",
    photo: safed,
    intro: "Ruelles bleues, Kabbale et forêts de pins, dans les collines de Galilée.",
    list: [
      {
        number: 9,
        date: "Lun. 28 déc.",
        title: "Cap sur la Galilée",
        slots: [
          {
            moment: "Matin",
            title: "La route du nord",
            description: "Environ 2h30 depuis Jérusalem. Le paysage verdit à mesure qu'on monte dans les collines.",
          },
          {
            moment: "Après-midi",
            title: "À cheval dans la forêt de Birya",
            description: "Un ranch façon Texas, une heure à cheval entre les pins, toute la vallée à vos pieds.",
            photo: img(`${STORAGE}/experience-images/hero/dfdf6f96-2c72-451c-9d61-e4476c7eb070.jpeg`),
          },
          {
            moment: "Fin d'après-midi",
            title: "Distillerie de Tsfat",
            description: "Des alcools atypiques et excellents, servis par un hôte passionné, au cœur de la vieille ville.",
          },
          {
            moment: "Nuit",
            title: "Votre retraite en forêt",
            description: "Au milieu de la forêt de Birya, là où déconnecter est le seul programme.",
          },
        ],
      },
      {
        number: 10,
        date: "Mar. 29 déc.",
        title: "Tsfat la mystique",
        slots: [
          {
            moment: "Matin",
            title: "La vieille ville, avec un guide",
            description:
              "Synagogues centenaires, quartier des artistes et secrets de la Kabbale, racontés par quelqu'un qui vit ici.",
            photo: img(`${STORAGE}/experience-images/hero/444703a4-0b9c-407e-972a-a083d6e169fc.png`),
          },
          {
            moment: "Déjeuner",
            title: "Lahuh yéménite",
            description: "Une adresse locale au cœur de la vieille ville. Une galette moelleuse, tout juste sortie de la poêle.",
          },
          {
            moment: "Après-midi",
            title: "Au choix",
            description: "Une ou deux idées, selon l'envie :",
            options: [
              "Visite d'une ferme bio, entre vergers et vue sur le Golan",
              "Les galeries d'artistes, d'atelier en atelier",
              "Balade dans la forêt de Birya",
              "Tennis au coucher du soleil face aux collines",
            ],
            photo: img(`${OLD_STORAGE}/hotel-images/hyperguest-1772534059316-4.jpg`),
          },
          {
            moment: "Soir",
            title: "Dîner galiléen",
            description: "Vin local, produits des fermes alentour, et rien d'autre à faire.",
          },
        ],
      },
    ],
    stays: [
      {
        name: "La retraite en forêt",
        description: "Au milieu des pins de Birya, pensée pour décrocher.",
        photo: img(`${OLD_STORAGE}/hotel-images/hyperguest-1772614752127-0.jpg`),
      },
      {
        name: "Vergers et vue sur le Golan",
        description: "Ferme bio, spa et vue jusqu'au lac.",
        photo: img(`${OLD_STORAGE}/hotel-images/hyperguest-1772534056561-0.jpg`),
      },
    ],
  },
  {
    id: "kinneret",
    name: "Lac de Tibériade",
    days: "Jours 11 et 12",
    dates: "30 et 31 déc.",
    photo: kinneret,
    intro: "Le Kinneret, le Golan sur l'autre rive, et le temps qui ralentit.",
    list: [
      {
        number: 11,
        date: "Mer. 30 déc.",
        title: "Descente vers le lac",
        slots: [
          {
            moment: "Matin",
            title: "Atelier chocolat",
            description: "Les mains dans le chocolat, dans une chocolaterie familiale au bord du lac. Vous repartez avec vos créations.",
            photo: img(`${STORAGE}/experience-images/hero/963ed875-14ef-4647-b662-34a1f4044e9e.png`),
          },
          {
            moment: "Après-midi",
            title: "Pique-nique sur la rive",
            description: "Un panier préparé pour vous, posé au bord de l'eau.",
            photo: img(`${STORAGE}/experience-images/hero/192ec9d4-582e-47c8-a431-05d60ee095d8.jpeg`),
          },
          {
            moment: "Coucher du soleil",
            title: "Voilier à l'heure dorée",
            description: "Un bateau privé avec skipper, le Golan d'un côté, la Galilée de l'autre.",
            photo: img(`${STORAGE}/experience-images/hero/25d69081-50ee-430d-ad23-9331e79ca64f.png`),
          },
          {
            moment: "Soir",
            title: "Dîner au bord de l'eau",
            description: "Poisson frais, et les lumières de Tibériade de l'autre côté du lac.",
          },
        ],
      },
      {
        number: 12,
        date: "Jeu. 31 déc.",
        title: "Le lac, tout en douceur",
        slots: [
          {
            moment: "Matin",
            title: "Rituel spa",
            description: "Des soins face au lac, puis une villa privée avec sa piscine ou son jacuzzi.",
            photo: img(`${STORAGE}/experience-images/hero/38b34d80-e371-4b9f-aceb-58913422abd0.jpeg`),
          },
          {
            moment: "Après-midi",
            title: "Au choix",
            description: "Une idée, selon l'envie :",
            options: [
              "Atelier d'émail à froid chez une artiste de Tibériade",
              "Dégustation de vin sur le plateau du Golan",
              "Un match de padel au pied du mont Arbel",
            ],
          },
          {
            moment: "Coucher du soleil",
            title: "Drink & Paint",
            description: "Un pinceau, un verre et le lac qui rosit. Aucun talent requis.",
            photo: img(`${STORAGE}/experience-images/hero/0463108e-ef76-4062-b703-1059053a149d.png`),
          },
          {
            moment: "Nuit",
            title: "Réveillon au bord du lac",
            description: "Finir l'année sur la rive du Kinneret.",
          },
        ],
      },
    ],
    stays: [
      {
        name: "Villas privées, rive est",
        description: "Votre propre piscine ou jacuzzi, et un grand spa.",
        photo: img(`${OLD_STORAGE}/hotel-images/hyperguest-1774513030953-11.jpg`),
      },
      {
        name: "Les pieds dans l'eau",
        description: "Plage, piscine et pelouses jusqu'au lac.",
        photo: img(`${STORAGE}/hotel-images/hyperguest-1777574923057-1.jpg`),
      },
      {
        name: "Design au bord de l'eau",
        description: "Un petit hôtel design, calme et moderne.",
        photo: img(`${STORAGE}/hotel-images/hyperguest-1782405282673-0.jpg`),
      },
    ],
  },
];

/** Tout ce qu'on peut réserver et organiser pour le client. */
export const SERVICES = {
  title: "On s'occupe de tout",
  intro: "Vous n'avez qu'à profiter. On peut tout réserver et organiser pour vous :",
  list: [
    { title: "Transferts", description: "Aéroport, puis un chauffeur de Jérusalem à la Galilée et de Tsfat jusqu'au lac." },
    { title: "Hôtels", description: "Le bon endroit à chaque étape, réservé pour vous." },
    { title: "Expériences et guides", description: "Chaque activité de cette page, réservée au bon moment." },
    { title: "Restaurants", description: "Les tables difficiles à obtenir, réservées à l'avance." },
  ],
};

export type OptionQuestion = {
  title: string;
  description?: string;
  choices: string[];
};

export const LETS_DISCUSS = "Je ne sais pas encore, on en parle";

export const OPTION_QUESTIONS: OptionQuestion[] = [
  {
    title: "Où dormir à Tsfat",
    choices: ["La retraite en forêt", "Vergers et vue sur le Golan"],
  },
  {
    title: "Où dormir au bord du lac",
    choices: ["Villas privées, rive est", "Les pieds dans l'eau", "Design au bord de l'eau"],
  },
  {
    title: "Que réserve-t-on pour vous ?",
    choices: ["Transferts", "Hôtels", "Expériences et guides", "Restaurants", "Tout"],
  },
];
