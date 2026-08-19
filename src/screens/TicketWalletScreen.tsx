import { FlatList, Text, View } from "react-native";
import QRCode from "react-native-qrcode-svg";
import { useQuery } from "@tanstack/react-query";
import { Badge, Card, EmptyState, Screen } from "../components/UI";
import { getTickets } from "../services/transitApi";
import { useAppStore } from "../store/appStore";
import { formatDate, formatTime } from "../utils/format";

export function TicketWalletScreen() {
  const localTickets = useAppStore((state) => state.walletTickets);
  const tickets = useQuery({ queryKey: ["tickets"], queryFn: getTickets });
  const all = [...localTickets, ...(tickets.data ?? [])];
  return (
    <Screen>
      <FlatList
        data={all}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ gap: 12 }}
        ListEmptyComponent={<EmptyState title="No tickets yet" body="Reserved intercity seats will appear here with QR and booking reference." />}
        renderItem={({ item }) => (
          <Card>
            <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 16 }}>
              <View style={{ flex: 1 }}>
                <Badge label={item.status} tone={item.status === "paid" ? "success" : "warning"} />
                <Text style={{ fontSize: 18, fontWeight: "900", marginTop: 12 }}>{item.trip.origin} to {item.trip.destination}</Text>
                <Text style={{ color: "#66736D", marginTop: 4 }}>{formatDate(item.validFrom)} · {formatTime(item.validFrom)} · Seats {item.seatNumbers.join(", ")}</Text>
                <Text style={{ fontWeight: "900", marginTop: 8 }}>{item.bookingReference}</Text>
                <Text style={{ color: "#66736D", marginTop: 8 }}>{item.cancellationRules}</Text>
              </View>
              <QRCode value={item.bookingReference} size={82} />
            </View>
          </Card>
        )}
      />
    </Screen>
  );
}
