import Constants from "expo-constants";

const extra = Constants.expoConfig?.extra ?? {};

export const config = {
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? String(extra.supabaseUrl ?? ""),
  supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? String(extra.supabaseAnonKey ?? ""),
  simulatorUrl: process.env.EXPO_PUBLIC_SIMULATOR_URL ?? String(extra.simulatorUrl ?? "http://127.0.0.1:8000")
};
