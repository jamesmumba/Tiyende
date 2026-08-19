import { useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { CompositeScreenProps } from "@react-navigation/native";
import { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { EmptyState, Input, Screen, SectionHeader } from "../components/UI";
import { RouteCard } from "../components/TransitCards";
import { MainTabsParamList, RootStackParamList } from "../navigation/types";
import { searchRoutes } from "../services/transitApi";
import { useAppStore } from "../store/appStore";
import { colors, spacing } from "../constants/theme";

type Props = CompositeScreenProps<BottomTabScreenProps<MainTabsParamList, "SearchTrack">, NativeStackScreenProps<RootStackParamList>>;
const filters = ["all", "city_bus", "minibus", "intercity"];

export function RouteSearchScreen({ navigation }: Props) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const { recentSearches, savedRouteIds, addRecentSearch } = useAppStore();
  const routes = useQuery({ queryKey: ["routes", query, filter], queryFn: () => searchRoutes(query, filter) });

  return (
    <Screen>
      <Text style={styles.title}>Search and track</Text>
      <Text style={styles.subtitle}>Find Lusaka routes by destination, stop, route code, or mode.</Text>
      <View style={styles.searchShell}>
        <Ionicons name="search" size={20} color={colors.primary} />
        <Input placeholder="Route, stop, bus number, destination" value={query} onChangeText={setQuery} onSubmitEditing={() => addRecentSearch(query)} style={styles.searchInput} />
      </View>
      <View style={styles.filters}>
        {filters.map((item) => (
          <Pressable key={item} onPress={() => setFilter(item)} style={[styles.filterChip, filter === item && styles.filterChipActive]}>
            <Text style={[styles.filterText, filter === item && styles.filterTextActive]}>{item.replace("_", " ")}</Text>
          </Pressable>
        ))}
      </View>
      {recentSearches.length ? (
        <>
          <SectionHeader title="Recent searches" />
          <View style={styles.recent}>{recentSearches.map((item) => <Pressable key={item} onPress={() => setQuery(item)}><Text style={styles.recentItem}>{item}</Text></Pressable>)}</View>
        </>
      ) : null}
      <SectionHeader title="Routes" action={`${routes.data?.length ?? 0} found`} />
      {routes.isFetching ? <ActivityIndicator color={colors.primary} style={{ marginBottom: spacing.md }} /> : null}
      <FlatList
        data={routes.data ?? []}
        contentContainerStyle={{ gap: spacing.md, paddingBottom: spacing.xl }}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={<EmptyState title="No routes found" body="Try Kabwata, Manda Hill, Chilenje, or a stop name." />}
        renderItem={({ item }) => <RouteCard route={item} saved={savedRouteIds.includes(item.id)} onPress={() => { addRecentSearch(query || item.shortName); navigation.navigate("RouteDetail", { routeId: item.id }); }} />}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 28, fontWeight: "900", color: colors.ink, marginVertical: spacing.lg },
  subtitle: { color: colors.muted, marginTop: -spacing.md, marginBottom: spacing.lg, lineHeight: 20 },
  searchShell: { flexDirection: "row", alignItems: "center", gap: spacing.sm, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 16, paddingHorizontal: spacing.md },
  searchInput: { flex: 1, borderWidth: 0, backgroundColor: "transparent", paddingHorizontal: 0 },
  filters: { flexDirection: "row", gap: spacing.sm, flexWrap: "wrap", marginVertical: spacing.md },
  filterChip: { borderRadius: 999, backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 10 },
  filterChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterText: { color: colors.ink, fontWeight: "800", textTransform: "capitalize" },
  filterTextActive: { color: "#fff" },
  recent: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginBottom: spacing.md },
  recentItem: { color: colors.primary, backgroundColor: colors.primarySoft, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 999, fontWeight: "700" }
});
