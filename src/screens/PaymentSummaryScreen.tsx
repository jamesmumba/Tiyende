import { Alert, Text } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Button, Card, Screen } from "../components/UI";
import { RootStackParamList } from "../navigation/types";
import { useAppStore } from "../store/appStore";
import { reserveTicket } from "../services/transitApi";

export function PaymentSummaryScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "PaymentSummary">) {
  const { selectedTrip, selectedSeats, addTicket } = useAppStore();
  const reserve = async () => {
    if (!selectedTrip) return;
    const ticket = await reserveTicket({ trip: selectedTrip, passengerName: route.params.passengerName || "Passenger", seatNumbers: selectedSeats.length ? selectedSeats : ["Open"] });
    addTicket(ticket);
    Alert.alert("Reservation confirmed", `Reference ${ticket.bookingReference}`);
    navigation.navigate("Main", { screen: "Tickets" });
  };
  return (
    <Screen>
      <Card>
        <Text style={{ fontSize: 22, fontWeight: "900" }}>{selectedTrip?.operatorName}</Text>
        <Text style={{ marginTop: 8 }}>{selectedTrip?.origin} to {selectedTrip?.destination}</Text>
        <Text style={{ marginTop: 8 }}>Passenger: {route.params.passengerName}</Text>
        <Text style={{ marginTop: 8 }}>Seats: {selectedSeats.join(", ") || "Open"}</Text>
        <Text style={{ marginTop: 8, fontWeight: "900" }}>Reservation total: K{selectedTrip?.fare ?? 0}</Text>
        <Text style={{ marginTop: 12, color: "#66736D" }}>Pilot mode supports reservation-only. Payment confirmation can be attached later through Supabase payments.</Text>
      </Card>
      <Button title="Confirm reservation" onPress={reserve} />
    </Screen>
  );
}
