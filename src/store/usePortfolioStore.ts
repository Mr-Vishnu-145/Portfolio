import { create } from "zustand";
import {
  getPortfolioData,
  savePortfolioData,
  type PortfolioData,
} from "@/lib/portfolioData";
import { fetchPortfolioFromDb, savePortfolioToDb } from "@/lib/turso";
import { ApiError } from "@/lib/api";

interface PortfolioState {
  data: PortfolioData;
  dbError: string | null;
  isWriting: boolean;
  isDbLoaded: boolean;
  load: () => void;
  loadFromDb: () => Promise<void>;
  updateData: (newData: PortfolioData) => Promise<boolean>;
}

export const usePortfolioStore = create<PortfolioState>((set, get) => ({
  data: getPortfolioData(),
  dbError: null,
  isWriting: false,
  isDbLoaded: true, // 0ms initial render from static defaults

  load: () => set({ data: getPortfolioData() }),

  loadFromDb: async () => {
    if (get().isWriting) return;

    try {
      const dbPromise = fetchPortfolioFromDb();
      const timeoutPromise = new Promise<null>((resolve) =>
        setTimeout(() => resolve(null), 12000)
      );

      const dbData = await Promise.race([dbPromise, timeoutPromise]);
      if (dbData) {
        if (get().isWriting) return;
        set({ dbError: null });
        const currentData = get().data;
        if (JSON.stringify(currentData) !== JSON.stringify(dbData)) {
          savePortfolioData(dbData);
          set({ data: dbData });
        }
      }
    } catch {
      // Silently ignore transient network or timeout issues during background fetch
    }
  },

  updateData: async (newData: PortfolioData): Promise<boolean> => {
    set({ isWriting: true });
    try {
      const success = await savePortfolioToDb(newData);
      if (success) {
        savePortfolioData(newData);
        set({ data: newData, dbError: null });
        return true;
      }
      set({
        dbError:
          "Backend API is not configured. Configure VITE_API_BASE_URL to save changes persistently.",
      });
      return false;
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : error instanceof Error
            ? error.message
            : "Database write error.";
      set({ dbError: message });
      return false;
    } finally {
      set({ isWriting: false });
    }
  },
}));
