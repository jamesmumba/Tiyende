import { NavigatorScreenParams } from "@react-navigation/native";

export type AuthStackParamList = {
  Onboarding: undefined;
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
};

export type MainTabsParamList = {
  Home: undefined;
  SearchTrack: undefined;
  Tickets: undefined;
  Profile: undefined;
};

export type RootStackParamList = {
  Splash: undefined;
  Auth: NavigatorScreenParams<AuthStackParamList>;
  Main: NavigatorScreenParams<MainTabsParamList>;
  RouteDetail: { routeId: string };
  LiveTracking: { routeId: string };
  NearbyStops: undefined;
  IntercitySearch: undefined;
  IntercityResults: { origin: string; destination: string; passengers: number; seatClass: string };
  SeatSelection: { tripId: string };
  PassengerDetails: undefined;
  PaymentSummary: { passengerName: string; phone: string };
  Notifications: undefined;
  SavedRoutes: undefined;
  Settings: undefined;
};
