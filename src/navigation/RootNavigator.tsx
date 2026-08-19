import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../constants/theme";
import { AuthStackParamList, MainTabsParamList, RootStackParamList } from "./types";
import { useAuth } from "../hooks/useAuth";
import { useAppStore } from "../store/appStore";
import { SplashScreen } from "../screens/SplashScreen";
import { OnboardingScreen } from "../screens/OnboardingScreen";
import { LoginScreen } from "../screens/LoginScreen";
import { RegisterScreen } from "../screens/RegisterScreen";
import { ForgotPasswordScreen } from "../screens/ForgotPasswordScreen";
import { HomeScreen } from "../screens/HomeScreen";
import { RouteSearchScreen } from "../screens/RouteSearchScreen";
import { TicketWalletScreen } from "../screens/TicketWalletScreen";
import { ProfileScreen } from "../screens/ProfileScreen";
import { RouteDetailScreen } from "../screens/RouteDetailScreen";
import { LiveTrackingScreen } from "../screens/LiveTrackingScreen";
import { NearbyStopsScreen } from "../screens/NearbyStopsScreen";
import { IntercitySearchScreen } from "../screens/IntercitySearchScreen";
import { IntercityResultsScreen } from "../screens/IntercityResultsScreen";
import { SeatSelectionScreen } from "../screens/SeatSelectionScreen";
import { PassengerDetailsScreen } from "../screens/PassengerDetailsScreen";
import { PaymentSummaryScreen } from "../screens/PaymentSummaryScreen";
import { NotificationsScreen } from "../screens/NotificationsScreen";
import { SavedRoutesScreen } from "../screens/SavedRoutesScreen";
import { SettingsScreen } from "../screens/SettingsScreen";

const Root = createNativeStackNavigator<RootStackParamList>();
const Auth = createNativeStackNavigator<AuthStackParamList>();
const Tabs = createBottomTabNavigator<MainTabsParamList>();

function AuthNavigator() {
  const onboarded = useAppStore((state) => state.onboarded);
  return (
    <Auth.Navigator screenOptions={{ headerShown: false }} initialRouteName={onboarded ? "Login" : "Onboarding"}>
      <Auth.Screen name="Onboarding" component={OnboardingScreen} />
      <Auth.Screen name="Login" component={LoginScreen} />
      <Auth.Screen name="Register" component={RegisterScreen} />
      <Auth.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
    </Auth.Navigator>
  );
}

function MainTabs() {
  return (
    <Tabs.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { height: 64, paddingTop: 8, paddingBottom: 8 },
        tabBarIcon: ({ color, size }) => {
          const icon = route.name === "Home" ? "home" : route.name === "SearchTrack" ? "navigate" : route.name === "Tickets" ? "ticket" : "person";
          return <Ionicons name={icon as keyof typeof Ionicons.glyphMap} color={color} size={size} />;
        }
      })}
    >
      <Tabs.Screen name="Home" component={HomeScreen} />
      <Tabs.Screen name="SearchTrack" component={RouteSearchScreen} options={{ title: "Search" }} />
      <Tabs.Screen name="Tickets" component={TicketWalletScreen} />
      <Tabs.Screen name="Profile" component={ProfileScreen} />
    </Tabs.Navigator>
  );
}

export function RootNavigator() {
  const { session, loading } = useAuth();
  if (loading) return <SplashScreen />;

  return (
    <Root.Navigator screenOptions={{ headerTintColor: colors.primary, headerTitleStyle: { color: colors.ink } }}>
      {session ? (
        <>
          <Root.Screen name="Main" component={MainTabs} options={{ headerShown: false }} />
          <Root.Screen name="RouteDetail" component={RouteDetailScreen} options={{ title: "Route detail" }} />
          <Root.Screen name="LiveTracking" component={LiveTrackingScreen} options={{ title: "Live tracking" }} />
          <Root.Screen name="NearbyStops" component={NearbyStopsScreen} options={{ title: "Nearby stops" }} />
          <Root.Screen name="IntercitySearch" component={IntercitySearchScreen} options={{ title: "Intercity search" }} />
          <Root.Screen name="IntercityResults" component={IntercityResultsScreen} options={{ title: "Available trips" }} />
          <Root.Screen name="SeatSelection" component={SeatSelectionScreen} options={{ title: "Choose seats" }} />
          <Root.Screen name="PassengerDetails" component={PassengerDetailsScreen} options={{ title: "Passenger details" }} />
          <Root.Screen name="PaymentSummary" component={PaymentSummaryScreen} options={{ title: "Reservation summary" }} />
          <Root.Screen name="Notifications" component={NotificationsScreen} options={{ title: "Notifications" }} />
          <Root.Screen name="SavedRoutes" component={SavedRoutesScreen} options={{ title: "Saved routes" }} />
          <Root.Screen name="Settings" component={SettingsScreen} options={{ title: "Settings" }} />
        </>
      ) : (
        <Root.Screen name="Auth" component={AuthNavigator} options={{ headerShown: false }} />
      )}
    </Root.Navigator>
  );
}
