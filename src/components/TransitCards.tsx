import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing } from "../constants/theme";
import { Route, Trip } from "../types/domain";
import { Badge, Card } from "./UI";
import { formatTime } from "../utils/format";

export function RouteCard({ route, onPress, saved }: { route: Route; onPress?: () => void; saved?: boolean }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [pressed && styles.pressed]}>
      <Card elevated>
        <View style={styles.rowBetween}>
          <View style={styles.routeIcon}>
            <Ionicons name={route.transportType === "minibus" ? "navigate" : "bus"} size={22} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.code}>{route.shortName}</Text>
            <Text style={styles.title}>{route.name}</Text>
            <Text style={styles.body}>{route.origin} to {route.destination}</Text>
          </View>
          <Ionicons name={saved ? "bookmark" : "bookmark-outline"} size={22} color={colors.primary} />
        </View>
        <View style={styles.badges}>
          <Badge label={route.transportType.replace("_", " ")} tone="success" />
          <Badge label={route.fareNote.includes("Pay") ? "Pay on board" : "Ticketed"} />
          {route.crowdLevel ? <Badge label={`Crowd: ${route.crowdLevel}`} tone={route.crowdLevel === "high" ? "warning" : "neutral"} /> : null}
        </View>
      </Card>
    </Pressable>
  );
}

export function TripCard({ trip, onPress }: { trip: Trip; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [pressed && styles.pressed]}>
      <Card elevated>
        <View style={styles.rowBetween}>
          <View>
            <Text style={styles.title}>{trip.operatorName}</Text>
            <Text style={styles.body}>{trip.origin} to {trip.destination}</Text>
          </View>
          <Text style={styles.price}>K{trip.fare}</Text>
        </View>
        <View style={styles.rowBetween}>
          <Text style={styles.time}>{formatTime(trip.departureTime)} → {formatTime(trip.arrivalTime)}</Text>
          <Text style={styles.body}>{Math.round(trip.durationMinutes / 60)}h · {trip.seatsAvailable} seats</Text>
        </View>
        <View style={styles.badges}>{trip.amenities.map((item) => <Badge key={item} label={item} />)}</View>
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.86, transform: [{ scale: 0.995 }] },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", gap: spacing.md, alignItems: "center" },
  routeIcon: { width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: colors.primarySoft },
  code: { color: colors.primary, fontWeight: "900", fontSize: 12, marginBottom: 2 },
  title: { color: colors.ink, fontSize: 16, fontWeight: "800" },
  body: { color: colors.muted, marginTop: 4 },
  badges: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginTop: spacing.md },
  price: { color: colors.primary, fontSize: 20, fontWeight: "900" },
  time: { color: colors.ink, fontWeight: "800", marginTop: spacing.md }
});
