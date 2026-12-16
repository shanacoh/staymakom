// Contenu de la page itinéraire « Tel Aviv, Jérusalem, Tsfat & Kinneret » (du dimanche 20 au jeudi 31 décembre 2026), en anglais.
// Uniquement ce que le client peut voir : les notes internes (prestataires, contraintes, vrais noms d'hôtels)
// ne doivent JAMAIS être écrites ici, elles partiraient dans le site public.
// Tel Aviv et Jérusalem : simples bandeaux, sans détail (demande de Shana).
// Tsfat et Kinneret : le détail, repris de ce que STAYMAKOM propose déjà dans le catalogue.

import { resizedImageUrl } from "@/lib/imageUrl";
import heroDesertRoad from "@/assets/hero-road-desert.jpg";
import safed from "@/assets/safed.webp";

const img = (url: string, width = 900) => resizedImageUrl(url, width) as string;
const STORAGE = "https://uqeipzfdhyjkjzvqbkeu.supabase.co/storage/v1/object/public";
const OLD_STORAGE = "https://fduagvpolipfvnrhtkxz.supabase.co/storage/v1/object/public";

// Photos libres de droits (Unsplash), les mêmes que sur les pages de Jade et Vern.
const unsplash = (id: string, width = 900) =>
  `https://images.unsplash.com/photo-${id}?w=${width}&q=75&auto=format&fit=crop`;

export const HERO_IMAGE = heroDesertRoad;

export const DATES = "Sunday 20 to Thursday 31 December";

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

export type Chapter = {
  id: string;
  name: string;
  days: string;
  dates: string;
  photo: string;
  intro?: string;
  list: Day[];
  stays?: Stay[];
};

export const CHAPTERS: Chapter[] = [
  {
    id: "tel-aviv",
    name: "Tel Aviv",
    days: "Days 1 to 5",
    dates: "20 to 24 Dec",
    photo: unsplash("1500990702037-7620ccb6a60a", 1600),
    list: [],
  },
  {
    id: "jerusalem",
    name: "Jerusalem",
    days: "Days 6 to 8",
    dates: "25 to 27 Dec",
    photo: unsplash("1697054810280-8e83633002e5", 1600),
    list: [],
  },
  {
    id: "tsfat",
    name: "Tsfat",
    days: "Days 9 to 10",
    dates: "28 to 29 Dec",
    photo: safed,
    intro: "Blue alleys, Kabbalah and pine forests, high in the Galilee hills.",
    list: [
      {
        number: 9,
        date: "Mon 28 Dec",
        title: "Up to the Galilee",
        slots: [
          {
            moment: "Morning",
            title: "The road north",
            description: "About 2h30 from Jerusalem. The landscape turns green as you climb into the Galilee hills.",
          },
          {
            moment: "Afternoon",
            title: "Horse ride in the Birya forest",
            description:
              "A ranch straight out of Texas, an hour on horseback through the pines and the whole valley below you.",
          },
          {
            moment: "Late afternoon",
            title: "Tsfat Distillery",
            description: "Unusual, excellent spirits made in the old city, poured by a host who loves to talk about them.",
          },
          {
            moment: "Night",
            title: "Your forest retreat",
            description: "Deep in the Birya forest, where disconnecting is the only plan.",
            photo: img(`${STORAGE}/experience-images/hero/04810edb-a8f4-4174-a433-986b75cdd534.jpeg`),
          },
        ],
      },
      {
        number: 10,
        date: "Tue 29 Dec",
        title: "Mystical Tsfat",
        slots: [
          {
            moment: "Morning",
            title: "The old city, with a guide",
            description:
              "Centuries-old synagogues, the artists' quarter and the secrets of Kabbalah, told by someone who lives here.",
            photo: img(`${STORAGE}/experience-images/hero/444703a4-0b9c-407e-972a-a083d6e169fc.png`),
          },
          {
            moment: "Lunch",
            title: "Yemeni lahuh",
            description: "A local favorite in the heart of the old city. Soft, warm flatbread, straight from the pan.",
          },
          {
            moment: "Afternoon",
            title: "Your pick",
            description: "One or two of these, depending on your mood:",
            options: [
              "An organic farm tour, between orchards and the Golan view",
              "The artists' galleries, one studio at a time",
              "A walk in the Birya forest",
              "A sunset tennis session above the hills",
            ],
            photo: img(`${OLD_STORAGE}/hotel-images/hyperguest-1772534059316-4.jpg`),
          },
          {
            moment: "Evening",
            title: "A slow Galilee dinner",
            description: "Local wine, seasonal produce from the farms around, and nowhere to be.",
          },
        ],
      },
    ],
    stays: [
      {
        name: "The forest retreat",
        description: "In the Birya pines, made to switch off.",
        photo: img(`${OLD_STORAGE}/hotel-images/hyperguest-1772614752127-0.jpg`),
      },
      {
        name: "Orchards & Golan view",
        description: "Organic farm, spa and a view all the way to the lake.",
        photo: img(`${OLD_STORAGE}/hotel-images/hyperguest-1772534056561-0.jpg`),
      },
    ],
  },
  {
    id: "kinneret",
    name: "Sea of Galilee",
    days: "Days 11 to 12",
    dates: "30 to 31 Dec",
    photo: img(`${OLD_STORAGE}/hotel-images/hyperguest-1774513030953-11.jpg`, 1600),
    intro: "The Kinneret, the Golan on the other shore, and time slowing down.",
    list: [
      {
        number: 11,
        date: "Wed 30 Dec",
        title: "Down to the lake",
        slots: [
          {
            moment: "Morning",
            title: "Chocolate workshop",
            description: "Hands-on, on a family chocolate farm by the lake. You leave with what you made.",
            photo: img(`${STORAGE}/experience-images/hero/963ed875-14ef-4647-b662-34a1f4044e9e.png`),
          },
          {
            moment: "Afternoon",
            title: "Horseback above the lake",
            description: "Trails through the hills, with the whole Sea of Galilee spread out below.",
            photo: img(`${STORAGE}/experience-images/hero/dfdf6f96-2c72-451c-9d61-e4476c7eb070.jpeg`),
          },
          {
            moment: "Sunset",
            title: "Golden hour sail",
            description: "A private boat with a skipper, the Golan on one side, the Galilee on the other.",
            photo: img(`${STORAGE}/experience-images/hero/25d69081-50ee-430d-ad23-9331e79ca64f.png`),
          },
          {
            moment: "Evening",
            title: "Dinner by the water",
            description: "Fresh fish, the lights of Tiberias across the lake.",
          },
        ],
      },
      {
        number: 12,
        date: "Thu 31 Dec",
        title: "The lake, slowly",
        slots: [
          {
            moment: "Morning",
            title: "Spa ritual",
            description: "Treatments facing the lake, then a private villa with its own pool or hot tub.",
            photo: img(`${STORAGE}/experience-images/hero/38b34d80-e371-4b9f-aceb-58913422abd0.jpeg`),
          },
          {
            moment: "Afternoon",
            title: "Your pick",
            description: "One of these, depending on your mood:",
            options: [
              "Cold enamel workshop in a Tiberias home studio",
              "A picnic basket on the shore",
              "Wine tasting in the Golan Heights",
              "A padel match at the foot of Mount Arbel",
            ],
          },
          {
            moment: "Sunset",
            title: "Drink & paint",
            description: "A brush, a glass and the lake turning pink. No talent needed.",
            photo: img(`${STORAGE}/experience-images/hero/0463108e-ef76-4062-b703-1059053a149d.png`),
          },
          {
            moment: "Night",
            title: "New Year's Eve by the lake",
            description: "End the year on the shore of the Kinneret.",
          },
        ],
      },
    ],
    stays: [
      {
        name: "Private villas, eastern shore",
        description: "Your own pool or hot tub, and a big spa.",
        photo: img(`${OLD_STORAGE}/hotel-images/hyperguest-1774513030953-11.jpg`),
      },
      {
        name: "Right on the lake",
        description: "Beach, pool and lawns down to the water.",
        photo: img(`${STORAGE}/hotel-images/hyperguest-1777574923057-1.jpg`),
      },
      {
        name: "Design by the water",
        description: "A small design hotel, calm and modern.",
        photo: img(`${STORAGE}/hotel-images/hyperguest-1782405282673-0.jpg`),
      },
    ],
  },
];

/** Tout ce qu'on peut réserver et organiser pour le client. */
export const SERVICES = {
  title: "We take care of everything",
  intro: "You just enjoy. We can book and organize it all for you:",
  list: [
    { title: "Transfers", description: "A driver from Jerusalem up to the Galilee, and from Tsfat to the lake." },
    { title: "Hotels", description: "The right place for each stop, booked for you." },
    { title: "Experiences & guides", description: "Every activity on this page, reserved at the right time." },
    { title: "Restaurants", description: "The tables that are hard to get, booked ahead." },
  ],
};

export type OptionQuestion = {
  title: string;
  description?: string;
  choices: string[];
};

export const LETS_DISCUSS = "I don't know yet, let's discuss";

export const OPTION_QUESTIONS: OptionQuestion[] = [
  {
    title: "Where to sleep in Tsfat",
    choices: ["The forest retreat", "Orchards & Golan view"],
  },
  {
    title: "Where to sleep by the lake",
    choices: ["Private villas, eastern shore", "Right on the lake", "Design by the water"],
  },
  {
    title: "What should we book for you?",
    choices: ["Hotels", "Experiences and guides", "Transfers", "Restaurants", "All of it"],
  },
];
