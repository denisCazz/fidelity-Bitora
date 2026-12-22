"use client";

import { createContext, useContext, useState } from "react";
import { TRADES, type Trade } from "@/lib/trades";

const TradeContext = createContext<{ trade: Trade; setTrade: (trade: Trade) => void } | null>(null);

/** L'attività scelta in cima alla home: colori, tessera e messaggi di tutta la pagina. */
export function TradeProvider({ children }: { children: React.ReactNode }) {
  const [trade, setTrade] = useState(TRADES[0]);
  return <TradeContext.Provider value={{ trade, setTrade }}>{children}</TradeContext.Provider>;
}

export function useTrade() {
  const value = useContext(TradeContext);
  if (!value) throw new Error("useTrade va usato dentro TradeProvider");
  return value;
}
