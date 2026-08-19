import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { AuthStackParamList } from "../navigation/types";
import { Button, Screen } from "../components/UI";
import { colors, spacing } from "../constants/theme";
import { useAppStore } from "../store/appStore";

const slides = [
  { title: "Find Lusaka routes", body: "Search minibuses, city buses, nearby stops, and pay-on-board notes." },
  { title: "Track simulated vehicles", body: "See ETA, delay status, and last updated data before real GPS goes live." },
  { title: "Book intercity seats", body: "Discover trips, reserve seats, and keep booking references in your wallet." }
];

export function OnboardingScreen({ navigation }: NativeStackScreenProps<AuthStackParamList, "Onboarding">) {
  const setOnboarded = useAppStore((state) => state.setOnboarded);
  const finish = () => {
    setOnboarded(true);
    navigation.replace("Login");
  };

  return (
    <Screen>
      <FlatList
        data={slides}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.title}
        renderItem={({ item }) => (
          <View style={styles.slide}>
            <View style={styles.mark}><Text style={styles.markText}>TZ</Text></View>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.body}>{item.body}</Text>
          </View>
        )}
      />
      <Button title="Get started" onPress={finish} />
      <Button title="Skip" variant="ghost" onPress={finish} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  slide: { width: 340, justifyContent: "center", gap: spacing.lg, paddingRight: spacing.xl },
  mark: { width: 96, height: 96, borderRadius: 48, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" },
  markText: { color: colors.primary, fontWeight: "900", fontSize: 28 },
  title: { fontSize: 32, fontWeight: "900", color: colors.ink },
  body: { fontSize: 17, color: colors.muted, lineHeight: 25 }
});
