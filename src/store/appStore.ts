import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Route, Ticket, Trip } from "../types/domain";

type AppState = {
  onboarded: boolean;
  recentSearches: string[];
  savedRouteIds: string[];
  selectedTrip?: Trip;
  selectedSeats: string[];
  walletTickets: Ticket[];
  setOnboarded: (value: boolean) => void;
  addRecentSearch: (query: string) => void;
  toggleSavedRoute: (route: Route) => void;
  setSelectedTrip: (trip?: Trip) => void;
  setSelectedSeats: (seats: string[]) => void;
  addTicket: (ticket: Ticket) => void;
};

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      onboarded: false,
      recentSearches: [],
      savedRouteIds: [],
      selectedSeats: [],
      walletTickets: [],
      setOnboarded: (value) => set({ onboarded: value }),
      addRecentSearch: (query) => {
        const clean = query.trim();
        if (!clean) return;
        set({ recentSearches: [clean, ...get().recentSearches.filter((item) => item !== clean)].slice(0, 6) });
      },
      toggleSavedRoute: (route) => {
        const ids = get().savedRouteIds;
        set({ savedRouteIds: ids.includes(route.id) ? ids.filter((id) => id !== route.id) : [route.id, ...ids] });
      },
      setSelectedTrip: (trip) => set({ selectedTrip: trip }),
      setSelectedSeats: (selectedSeats) => set({ selectedSeats }),
      addTicket: (ticket) => set({ walletTickets: [ticket, ...get().walletTickets] })
    }),
    {
      name: "tiyende-app-store",
      storage: createJSONStorage(() => AsyncStorage)
    }
  )
);
