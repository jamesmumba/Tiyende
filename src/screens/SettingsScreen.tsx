import { Switch, Text, View } from "react-native";
import { useState } from "react";
import { Card, Screen } from "../components/UI";

export function SettingsScreen() {
  const [delayAlerts, setDelayAlerts] = useState(true);
  const [arrivalAlerts, setArrivalAlerts] = useState(true);
  return (
    <Screen>
      <Card>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <View><Text style={{ fontWeight: "900" }}>Delay alerts</Text><Text style={{ color: "#66736D" }}>Notify when saved routes are delayed.</Text></View>
          <Switch value={delayAlerts} onValueChange={setDelayAlerts} />
        </View>
      </Card>
      <Card>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <View><Text style={{ fontWeight: "900" }}>Arrival reminders</Text><Text style={{ color: "#66736D" }}>Local notifications near departure.</Text></View>
          <Switch value={arrivalAlerts} onValueChange={setArrivalAlerts} />
        </View>
      </Card>
    </Screen>
  );
}
