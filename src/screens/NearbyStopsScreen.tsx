import { FlatList, Text } from "react-native";
import { Card, Screen } from "../components/UI";
import { lusakaRoutes } from "../constants/sampleData";

export function NearbyStopsScreen() {
  const stops = lusakaRoutes.flatMap((route) => route.stops.map((stop) => ({ ...stop, route: route.shortName })));
  return (
    <Screen>
      <FlatList
        data={stops}
        keyExtractor={(item) => `${item.id}-${item.route}`}
        contentContainerStyle={{ gap: 12 }}
        renderItem={({ item }) => <Card><Text style={{ fontWeight: "900", fontSize: 16 }}>{item.name}</Text><Text style={{ color: "#66736D", marginTop: 4 }}>{item.zone} · Route {item.route} · ETAs simulated where vehicles are active</Text></Card>}
      />
    </Screen>
  );
}
