import React, { createContext, useContext, useEffect, useState } from "react";
import { storage } from "@/src/utils/storage";
import { CURRENCIES, CurrencyCode } from "@/src/theme";

type Ctx = {
  currency: CurrencyCode;
  setCurrency: (c: CurrencyCode) => Promise<void>;
  symbol: string;
  rate: number;
};

const C = createContext<Ctx | null>(null);
const KEY = "fcai_currency";

export const CURRENCY_LIST: CurrencyCode[] = ["USD", "AED", "INR"];

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [currency, setCurrencyState] = useState<CurrencyCode>("USD");

  useEffect(() => {
    (async () => {
      const stored = await storage.getItem(KEY, "USD");
      if (stored && stored in CURRENCIES) setCurrencyState(stored as CurrencyCode);
    })();
  }, []);

  const setCurrency = async (c: CurrencyCode) => {
    setCurrencyState(c);
    await storage.setItem(KEY, c);
  };

  const meta = CURRENCIES[currency];
  return (
    <C.Provider value={{ currency, setCurrency, symbol: meta.symbol, rate: meta.rate }}>
      {children}
    </C.Provider>
  );
}

export function useCurrency() {
  const c = useContext(C);
  if (!c) throw new Error("useCurrency outside provider");
  return c;
}
