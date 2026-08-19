import { FlatList, StyleSheet, Text, View } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useQuery } from "@tanstack/react-query";
import { Badge, Button, Card, EmptyState, Screen } from "../components/UI";
import { RootStackParamList } from "../navigation/types";
import { getRoute } from "../services/transitApi";
import { useAppStore } from "../store/appStore";
import { colors, spacing } from "../constants/theme";

export function RouteDetailScreen({ route: navRoute, navigation }: NativeStackScreenProps<RootStackParamList, "RouteDetail">) {
  const { data: route } = useQuery({ queryKey: ["route", navRoute.params.routeId], queryFn: () => getRoute(navRoute.params.routeId) });
  const { savedRouteIds, toggleSavedRoute } = useAppStore();
  if (!route) return <Screen><EmptyState title="Route unavailable" body="This route could not be loaded." /></Screen>;

  return (
    <Screen>
      <Text style={styles.title}>{route.shortName}</Text>
      <Text style={styles.subtitle}>{route.origin} to {route.destination}</Text>
      <View style={styles.row}>
        <Badge label={route.transportType.replace("_", " ")} tone="success" />
        <Badge label={route.fareNote.includes("Pay") ? "Pay on board" : "Ticketed"} />
      </View>
      <Card><Text style={styles.note}>{route.fareNote}</Text></Card>
      <Button title={savedRouteIds.includes(route.id) ? "Remove saved route" : "Save route"} variant="secondary" onPress={() => toggleSavedRoute(route)} />
      <Button title="Track live vehicle" onPress={() => navigation.navigate("LiveTracking", { routeId: route.id })} />
      <Text style={styles.section}>Stops</Text>
      <FlatList
        data={route.stops}
        keyExtractor={(item) => item.id}
        renderItem={({ item, index }) => (
          <View style={styles.stop}>
            <Text style={styles.stopIndex}>{index + 1}</Text>
            <View><Text style={styles.stopName}>{item.name}</Text><Text style={styles.stopZone}>{item.zone}</Text></View>
          </View>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 34, fontWeight: "900", color: colors.ink, marginTop: spacing.lg },
  subtitle: { color: colors.muted, marginBottom: spacing.md },
  row: { flexDirection: "row", gap: spacing.sm, marginBottom: spacing.md },
  note: { color: colors.ink, lineHeight: 20 },
  section: { fontSize: 18, fontWeight: "900", marginTop: spacing.lg, marginBottom: spacing.sm },
  stop: { flexDirection: "row", gap: spacing.md, paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.line },
  stopIndex: { color: colors.primary, fontWeight: "900", width: 24 },
  stopName: { color: colors.ink, fontWeight: "800" },
  stopZone: { color: colors.muted, marginTop: 2 }
});
