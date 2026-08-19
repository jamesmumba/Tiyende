import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import MapView, { Marker, Polyline } from "react-native-maps";
import { useQuery } from "@tanstack/react-query";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Badge, Card, Screen, StatPill } from "../components/UI";
import { RootStackParamList } from "../navigation/types";
import { getRoute, getTracking } from "../services/transitApi";
import { colors, spacing } from "../constants/theme";
import { minutesLabel, timeAgo } from "../utils/format";

export function LiveTrackingScreen({ route: navRoute }: NativeStackScreenProps<RootStackParamList, "LiveTracking">) {
  const routeQuery = useQuery({ queryKey: ["route", navRoute.params.routeId], queryFn: () => getRoute(navRoute.params.routeId) });
  const tracking = useQuery({ queryKey: ["tracking", navRoute.params.routeId], queryFn: () => getTracking(navRoute.params.routeId), refetchInterval: 1000 });
  const route = routeQuery.data;
  const vehicles = tracking.data ?? [];
  const update = vehicles[0];
  const coords = route?.stops.map((stop) => ({ latitude: stop.latitude, longitude: stop.longitude })) ?? [];
  const center = update ?? coords[0] ?? { latitude: -15.4167, longitude: 28.2869 };

  return (
    <Screen scroll>
      <View style={styles.mapWrap}>
        <MapView
          style={StyleSheet.absoluteFill}
          initialRegion={{ latitude: center.latitude, longitude: center.longitude, latitudeDelta: 0.045, longitudeDelta: 0.045 }}
        >
          {coords.length ? <Polyline coordinates={coords} strokeColor={colors.primarySoft} strokeWidth={9} /> : null}
          {coords.length ? <Polyline coordinates={coords} strokeColor={colors.primary} strokeWidth={4} /> : null}
          {route?.stops.map((stop, index) => (
            <Marker key={stop.id} coordinate={stop} title={stop.name}>
              <View style={styles.stopMarker}>
                <Text style={styles.stopMarkerText}>{index + 1}</Text>
              </View>
            </Marker>
          ))}
          {vehicles.map((vehicle) => (
            <Marker
              key={vehicle.vehicleId}
              coordinate={{ latitude: vehicle.latitude, longitude: vehicle.longitude }}
              title={vehicle.vehicleId}
              description={`${vehicle.speed} km/h · ${vehicle.status.replace("_", " ")}`}
            >
              <View style={[styles.vehicleMarker, vehicle.status === "delayed" && styles.vehicleDelayed, vehicle.status === "offline" && styles.vehicleOffline]}>
                <Ionicons name="bus" size={18} color="#fff" />
              </View>
            </Marker>
          ))}
        </MapView>
        <View style={styles.mapBadge}>
          <View style={styles.liveDot} />
          <Text style={styles.mapBadgeText}>Live simulation</Text>
        </View>
      </View>
      <Card elevated>
        <View style={styles.row}>
          <View>
            <Text style={styles.vehicle}>{update?.vehicleId ?? "Vehicle pending"}</Text>
            <Text style={styles.routeName}>{route?.name ?? "Lusaka route"}</Text>
          </View>
          <Badge label={(update?.status ?? "scheduled_only").replace("_", " ")} tone={update?.status === "delayed" ? "warning" : update?.status === "offline" ? "danger" : "success"} />
        </View>
        <Text style={styles.big}>{minutesLabel(update?.etaMinutes ?? 0)} to next stop</Text>
        <View style={styles.stats}>
          <StatPill label="Speed" value={`${Math.round(update?.speed ?? 0)} km/h`} />
          <StatPill label="Delay" value={`${update?.delayMinutes ?? 0} min`} />
          <StatPill label="Vehicles" value={`${vehicles.length || 0}`} />
        </View>
        <View style={styles.nextStop}>
          <Ionicons name="location" size={18} color={colors.primary} />
          <Text style={styles.nextStopText}>{update?.nextStop ?? route?.stops[1]?.name ?? "Not available"}</Text>
        </View>
        <Text style={styles.meta}>Updated {update ? timeAgo(update.lastUpdated) : "soon"} · refreshes every second</Text>
      </Card>
      <Card>
        <Text style={styles.sectionTitle}>Stops ahead</Text>
        {route?.stops.map((stop, index) => (
          <View key={stop.id} style={styles.stopRow}>
            <View style={[styles.stopRail, index === 0 && styles.stopRailActive]} />
            <View>
              <Text style={styles.stopName}>{stop.name}</Text>
              <Text style={styles.stopZone}>{stop.zone ?? "Lusaka"}</Text>
            </View>
          </View>
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  mapWrap: { height: 390, overflow: "hidden", borderRadius: 18, marginBottom: spacing.md, borderWidth: 1, borderColor: colors.line },
  mapBadge: { position: "absolute", top: spacing.md, left: spacing.md, flexDirection: "row", alignItems: "center", gap: spacing.sm, backgroundColor: "rgba(255,255,255,0.94)", borderRadius: 999, paddingVertical: 8, paddingHorizontal: 12 },
  liveDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.success },
  mapBadgeText: { color: colors.ink, fontWeight: "900", fontSize: 12 },
  stopMarker: { width: 26, height: 26, borderRadius: 13, backgroundColor: colors.accent, borderWidth: 3, borderColor: "#fff", alignItems: "center", justifyContent: "center" },
  stopMarkerText: { color: colors.ink, fontWeight: "900", fontSize: 11 },
  vehicleMarker: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primary, borderWidth: 3, borderColor: "#fff", alignItems: "center", justifyContent: "center" },
  vehicleDelayed: { backgroundColor: colors.warning },
  vehicleOffline: { backgroundColor: colors.danger },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  vehicle: { color: colors.ink, fontWeight: "900", fontSize: 17 },
  routeName: { color: colors.muted, marginTop: 3 },
  big: { color: colors.ink, fontSize: 26, fontWeight: "900", marginTop: spacing.md },
  stats: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.md },
  nextStop: { marginTop: spacing.md, flexDirection: "row", alignItems: "center", gap: spacing.sm, backgroundColor: colors.primarySoft, borderRadius: 12, padding: spacing.md },
  nextStopText: { color: colors.ink, fontWeight: "900", flex: 1 },
  sectionTitle: { color: colors.ink, fontWeight: "900", fontSize: 17, marginBottom: spacing.sm },
  stopRow: { flexDirection: "row", gap: spacing.md, paddingVertical: spacing.md, borderTopWidth: 1, borderTopColor: colors.line },
  stopRail: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.line, marginTop: 4 },
  stopRailActive: { backgroundColor: colors.primary },
  stopName: { color: colors.ink, fontWeight: "900" },
  stopZone: { color: colors.muted, marginTop: 2 },
  meta: { color: colors.muted, marginTop: spacing.sm }
});
