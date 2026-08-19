import { FlatList } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { EmptyState, Screen } from "../components/UI";
import { TripCard } from "../components/TransitCards";
import { RootStackParamList } from "../navigation/types";
import { searchTrips } from "../services/transitApi";
import { useAppStore } from "../store/appStore";

export function IntercityResultsScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "IntercityResults">) {
  const setSelectedTrip = useAppStore((state) => state.setSelectedTrip);
  const trips = useQuery({ queryKey: ["trips", route.params], queryFn: () => searchTrips(route.params) });
  return (
    <Screen>
      <FlatList
        data={trips.data ?? []}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ gap: 12 }}
        ListEmptyComponent={<EmptyState title="No trips found" body="Try another destination or seat class. Current seed data includes Ndola and Livingstone." />}
        renderItem={({ item }) => <TripCard trip={item} onPress={() => { setSelectedTrip(item); navigation.navigate("SeatSelection", { tripId: item.id }); }} />}
      />
    </Screen>
  );
}
