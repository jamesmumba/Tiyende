import { Alert, Text } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { CompositeScreenProps } from "@react-navigation/native";
import { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import { Button, Card, Screen } from "../components/UI";
import { MainTabsParamList, RootStackParamList } from "../navigation/types";
import { supabase } from "../services/supabase";

type Props = CompositeScreenProps<BottomTabScreenProps<MainTabsParamList, "Profile">, NativeStackScreenProps<RootStackParamList>>;

export function ProfileScreen({ navigation }: Props) {
  return (
    <Screen>
      <Card>
        <Text style={{ fontSize: 24, fontWeight: "900" }}>Tiyende Profile</Text>
        <Text style={{ color: "#66736D", marginTop: 8 }}>Manage preferences, wallet, saved routes, and pilot notification settings.</Text>
      </Card>
      <Button title="Saved routes" variant="secondary" onPress={() => navigation.navigate("SavedRoutes")} />
      <Button title="Notification inbox" variant="secondary" onPress={() => navigation.navigate("Notifications")} />
      <Button title="Settings" variant="secondary" onPress={() => navigation.navigate("Settings")} />
      <Button title="Sign out" onPress={async () => { const { error } = await supabase.auth.signOut(); if (error) Alert.alert("Sign out failed", error.message); }} />
    </Screen>
  );
}
