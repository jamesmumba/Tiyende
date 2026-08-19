import { StyleSheet, Text, View } from "react-native";
import { colors } from "../constants/theme";

export function SplashScreen() {
  return (
    <View style={styles.wrap}>
      <Text style={styles.logo}>Tiyende</Text>
      <Text style={styles.sub}>Lusaka transit, moving clearly.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.primary },
  logo: { color: "#fff", fontSize: 42, fontWeight: "900" },
  sub: { color: "#DFF5E7", marginTop: 8, fontWeight: "600" }
});
