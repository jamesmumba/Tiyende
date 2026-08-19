import { FlatList } from "react-native";
import { EmptyState, Screen } from "../components/UI";
import { RouteCard } from "../components/TransitCards";
import { lusakaRoutes } from "../constants/sampleData";
import { useAppStore } from "../store/appStore";

export function SavedRoutesScreen() {
  const savedRouteIds = useAppStore((state) => state.savedRouteIds);
  const routes = lusakaRoutes.filter((route) => savedRouteIds.includes(route.id));
  return (
    <Screen>
      <FlatList
        data={routes}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ gap: 12 }}
        ListEmptyComponent={<EmptyState title="No saved routes" body="Save Lusaka city bus or minibus routes from route detail." />}
        renderItem={({ item }) => <RouteCard route={item} saved />}
      />
    </Screen>
  );
}
