import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { CompositeScreenProps } from "@react-navigation/native";
import { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Button, Card, Input, Screen, SectionHeader, StatPill } from "../components/UI";
import { MainTabsParamList, RootStackParamList } from "../navigation/types";
import { colors, spacing } from "../constants/theme";

type Props = CompositeScreenProps<BottomTabScreenProps<MainTabsParamList, "Home">, NativeStackScreenProps<RootStackParamList>>;

const categories = [
  { title: "Intercity Coach", icon: "bus", target: "IntercitySearch" },
  { title: "City Bus", icon: "trail-sign", target: "SearchTrack" },
  { title: "Minibus", icon: "navigate", target: "SearchTrack" },
  { title: "Taxi / Ride-hail", icon: "car", target: "SearchTrack" }
] as const;

export function HomeScreen({ navigation }: Props) {
  return (
    <Screen scroll>
      <View style={styles.header}>
        <View>
          <Text style={styles.kicker}>Lusaka pilot</Text>
          <Text style={styles.title}>Move with confidence</Text>
          <Text style={styles.subtitle}>Routes, live ETAs, intercity seats, and alerts in one clean view.</Text>
        </View>
        <Pressable onPress={() => navigation.navigate("Notifications")} style={styles.iconButton}>
          <Ionicons name="notifications-outline" size={22} color={colors.primary} />
        </Pressable>
      </View>
      <Pressable onPress={() => navigation.navigate("SearchTrack")}>
        <View style={styles.searchShell}>
          <Ionicons name="search" size={20} color={colors.primary} />
          <Input editable={false} placeholder="Search route, stop, bus number..." style={styles.searchInput} />
        </View>
      </Pressable>
      <View style={styles.stats}>
        <StatPill value="3" label="Lusaka routes" />
        <StatPill value="2s" label="Tracking refresh" />
        <StatPill value="2" label="Coach trips" />
      </View>
      <View style={styles.quick}>
        <Button title="Nearby stops" variant="secondary" onPress={() => navigation.navigate("NearbyStops")} />
        <Button title="Saved routes" variant="secondary" onPress={() => navigation.navigate("SavedRoutes")} />
      </View>
      <View style={styles.promo}>
        <View style={styles.promoTop}>
          <View>
            <Text style={styles.promoEyebrow}>Featured intercity</Text>
            <Text style={styles.promoTitle}>Lusaka to Ndola</Text>
          </View>
          <Text style={styles.promoPrice}>K280</Text>
        </View>
        <Text style={styles.promoBody}>Reserve a seat, keep the QR reference, and pay through pilot operator channels.</Text>
        <Button title="Find intercity trips" onPress={() => navigation.navigate("IntercitySearch")} />
      </View>
      <SectionHeader title="Choose a mode" />
      <FlatList
        data={categories}
        numColumns={2}
        scrollEnabled={false}
        columnWrapperStyle={{ gap: spacing.md }}
        contentContainerStyle={{ gap: spacing.md, paddingTop: spacing.md }}
        keyExtractor={(item) => item.title}
        renderItem={({ item }) => (
          <Pressable style={styles.category} onPress={() => navigation.navigate(item.target as never)}>
            <View style={styles.categoryIcon}>
              <Ionicons name={item.icon as keyof typeof Ionicons.glyphMap} size={24} color={colors.primary} />
            </View>
            <Text style={styles.categoryText}>{item.title}</Text>
            <Ionicons name="chevron-forward" size={18} color={colors.muted} />
          </Pressable>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { marginTop: spacing.lg, flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: spacing.lg },
  kicker: { color: colors.primary, fontWeight: "900" },
  title: { color: colors.ink, fontSize: 31, fontWeight: "900", marginTop: 4, lineHeight: 36 },
  subtitle: { color: colors.muted, marginTop: spacing.sm, lineHeight: 20, maxWidth: 280 },
  iconButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" },
  searchShell: { marginTop: spacing.xl, flexDirection: "row", alignItems: "center", gap: spacing.sm, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 16, paddingHorizontal: spacing.md },
  searchInput: { flex: 1, borderWidth: 0, backgroundColor: "transparent", paddingHorizontal: 0 },
  stats: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.md },
  quick: { flexDirection: "row", gap: spacing.md, marginVertical: spacing.md },
  promo: { backgroundColor: colors.primaryDeep, borderRadius: 18, padding: spacing.lg, gap: spacing.md },
  promoTop: { flexDirection: "row", justifyContent: "space-between", gap: spacing.md },
  promoEyebrow: { color: colors.mint, fontWeight: "900", fontSize: 12 },
  promoTitle: { fontSize: 22, color: "#fff", fontWeight: "900", marginTop: 3 },
  promoPrice: { color: colors.accent, fontSize: 24, fontWeight: "900" },
  promoBody: { color: "#D8F0E2", lineHeight: 20 },
  category: { flex: 1, minHeight: 128, backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1, borderRadius: 14, padding: spacing.lg, justifyContent: "space-between" },
  categoryIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" },
  categoryText: { color: colors.ink, fontWeight: "900", marginTop: spacing.md }
});
