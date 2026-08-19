import { Pressable, StyleSheet, Text, View } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Button, Screen } from "../components/UI";
import { RootStackParamList } from "../navigation/types";
import { useAppStore } from "../store/appStore";
import { colors, spacing } from "../constants/theme";

const seats = Array.from({ length: 32 }, (_, i) => `${Math.floor(i / 4) + 1}${["A", "B", "C", "D"][i % 4]}`);

export function SeatSelectionScreen({ navigation }: NativeStackScreenProps<RootStackParamList, "SeatSelection">) {
  const { selectedSeats, setSelectedSeats, selectedTrip } = useAppStore();
  const toggle = (seat: string) => setSelectedSeats(selectedSeats.includes(seat) ? selectedSeats.filter((item) => item !== seat) : [...selectedSeats, seat]);
  return (
    <Screen>
      <Text style={styles.title}>{selectedTrip?.operatorName ?? "Choose your seats"}</Text>
      <View style={styles.grid}>{seats.map((seat) => <Pressable key={seat} onPress={() => toggle(seat)} style={[styles.seat, selectedSeats.includes(seat) && styles.selected]}><Text style={[styles.seatText, selectedSeats.includes(seat) && styles.selectedText]}>{seat}</Text></Pressable>)}</View>
      <Button title={`Continue with ${selectedSeats.length || 0} seat${selectedSeats.length === 1 ? "" : "s"}`} onPress={() => navigation.navigate("PassengerDetails")} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 24, fontWeight: "900", color: colors.ink, marginVertical: spacing.lg },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginBottom: spacing.xl },
  seat: { width: "22%", height: 44, borderRadius: 8, borderWidth: 1, borderColor: colors.line, alignItems: "center", justifyContent: "center", backgroundColor: colors.surface },
  selected: { backgroundColor: colors.primary, borderColor: colors.primary },
  seatText: { color: colors.ink, fontWeight: "800" },
  selectedText: { color: "#fff" }
});
