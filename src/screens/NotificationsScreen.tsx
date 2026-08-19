import { FlatList, Text } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { Badge, Card, EmptyState, Screen } from "../components/UI";
import { getNotifications } from "../services/transitApi";
import { timeAgo } from "../utils/format";

export function NotificationsScreen() {
  const notifications = useQuery({ queryKey: ["notifications"], queryFn: getNotifications });
  return (
    <Screen>
      <FlatList
        data={notifications.data ?? []}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ gap: 12 }}
        ListEmptyComponent={<EmptyState title="No alerts" body="Trip reminders, delay alerts, arrival alerts, and confirmations will appear here." />}
        renderItem={({ item }) => <Card><Badge label={item.category} tone={item.read ? "neutral" : "success"} /><Text style={{ fontSize: 17, fontWeight: "900", marginTop: 10 }}>{item.title}</Text><Text style={{ color: "#66736D", marginTop: 4 }}>{item.body}</Text><Text style={{ color: "#66736D", marginTop: 8 }}>{timeAgo(item.createdAt)}</Text></Card>}
      />
    </Screen>
  );
}
