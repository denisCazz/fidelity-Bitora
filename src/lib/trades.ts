import { defaultDesign, type CardDesign } from "@/lib/card-design";

/** Esempi di attività per la home: colori della scena, tessera e messaggi. */
export type Trade = {
  key: string;
  label: string;
  /** Completa «Se avessi …». */
  phrase: string;
  /** Fondo pieno della scena e colore del testo che ci va sopra. */
  ground: string;
  ink: string;
  design: CardDesign;
  stamps: number;
  customer: string;
  comeBack: string;
  /** Messaggio a tutti per un momento vuoto. */
  quiet: string;
  /** Concorda «venuta/venuto» con il nome d'esempio. */
  female: boolean;
  /** Spesa media d'esempio (€), per dire quante visite coprono l'abbonamento. */
  spend: number;
};

function trade(input: {
  key: string;
  label: string;
  phrase: string;
  ground: string;
  ink: string;
  shop: string;
  icon: CardDesign["stampIcon"];
  goal: number;
  reward: string;
  stamps: number;
  customer: string;
  comeBack: string;
  quiet: string;
  female: boolean;
  spend: number;
}): Trade {
  const { shop, icon, goal, reward, ...rest } = input;
  return {
    ...rest,
    design: {
      ...defaultDesign(shop),
      backgroundColor: input.ink,
      foregroundColor: "#ffffff",
      labelColor: input.ground,
      accentColor: input.ground,
      stampIcon: icon,
      goal,
      reward,
    },
  };
}

export const TRADES: Trade[] = [
  trade({
    key: "estetica", label: "Centro estetico", phrase: "un centro estetico", ground: "#ffb3cb", ink: "#4a0f2c",
    shop: "Estetica Giada", icon: "flower", goal: 8, reward: "una manicure omaggio", stamps: 5, customer: "Giulia Neri",
    comeBack: "Giulia, è passato un mese dall'ultima manicure: ti aspettiamo!",
    quiet: "Oggi si è liberato un posto alle 17. Chi lo vuole?", female: true, spend: 40,
  }),
  trade({
    key: "bar", label: "Bar", phrase: "un bar", ground: "#ffc14f", ink: "#3b1d06",
    shop: "Bar Centrale", icon: "coffee", goal: 10, reward: "una colazione omaggio", stamps: 7, customer: "Marco Rossi",
    comeBack: "Marco, è da un po' che non ci vediamo: il cornetto è caldo!",
    quiet: "Oggi pomeriggio torta di mele appena sfornata. Vi aspettiamo!", female: false, spend: 3,
  }),
  trade({
    key: "parrucchiere", label: "Parrucchiere", phrase: "un salone", ground: "#8edccb", ink: "#063b37",
    shop: "Studio Luca", icon: "scissors", goal: 8, reward: "una piega omaggio", stamps: 4, customer: "Chiara Bruno",
    comeBack: "Chiara, è ora di una spuntatina? Ti aspettiamo in salone.",
    quiet: "Oggi si è liberato un posto alle 16. Chi lo vuole?", female: true, spend: 30,
  }),
  trade({
    key: "pizzeria", label: "Pizzeria", phrase: "una pizzeria", ground: "#ff9a7a", ink: "#4b1006",
    shop: "Pizzeria Da Nino", icon: "heart", goal: 6, reward: "una pizza omaggio", stamps: 3, customer: "Paolo Ferro",
    comeBack: "Paolo, ti manca poco alla pizza omaggio: passa a trovarci!",
    quiet: "Stasera c'è ancora posto: vi aspettiamo dalle 19.", female: false, spend: 20,
  }),
  trade({
    key: "negozio", label: "Negozio", phrase: "un negozio", ground: "#a8c8ff", ink: "#0d2456",
    shop: "Bottega Viola", icon: "star", goal: 10, reward: "un buono da 10 €", stamps: 6, customer: "Sara Gallo",
    comeBack: "Sara, sono arrivate le novità di stagione: vieni a vederle!",
    quiet: "Solo oggi: doppio timbro su ogni acquisto.", female: true, spend: 25,
  }),
];
