import { ReactNode } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, TextInputProps, View } from "react-native";
import { colors, radii, spacing } from "../constants/theme";

export function Screen({ children, scroll = false }: { children: ReactNode; scroll?: boolean }) {
  if (scroll) {
    return (
      <ScrollView style={styles.screen} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {children}
      </ScrollView>
    );
  }
  return <View style={styles.screen}>{children}</View>;
}

export function Card({ children, elevated = false }: { children: ReactNode; elevated?: boolean }) {
  return <View style={[styles.card, elevated && styles.elevated]}>{children}</View>;
}

export function Button({
  title,
  onPress,
  variant = "primary",
  loading
}: {
  title: string;
  onPress?: () => void;
  variant?: "primary" | "secondary" | "ghost";
  loading?: boolean;
}) {
  return (
    <Pressable onPress={onPress} style={[styles.button, styles[variant]]} disabled={loading}>
      {loading ? <ActivityIndicator color={variant === "primary" ? "#fff" : colors.primary} /> : <Text style={[styles.buttonText, variant !== "primary" && styles.secondaryText]}>{title}</Text>}
    </Pressable>
  );
}

export function Input(props: TextInputProps & { label?: string }) {
  return (
    <View style={styles.inputWrap}>
      {props.label ? <Text style={styles.label}>{props.label}</Text> : null}
      <TextInput placeholderTextColor="#8B9791" {...props} style={[styles.input, props.style]} />
    </View>
  );
}

export function Badge({ label, tone = "neutral" }: { label: string; tone?: "neutral" | "success" | "warning" | "danger" }) {
  return (
    <View style={[styles.badge, tone === "success" && styles.badgeSuccess, tone === "warning" && styles.badgeWarning, tone === "danger" && styles.badgeDanger]}>
      <Text style={styles.badgeText}>{label}</Text>
    </View>
  );
}

export function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyBody}>{body}</Text>
    </View>
  );
}

export function SectionHeader({ title, action }: { title: string; action?: string }) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {action ? <Text style={styles.sectionAction}>{action}</Text> : null}
    </View>
  );
}

export function StatPill({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.statPill}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, padding: spacing.lg },
  scrollContent: { paddingBottom: spacing.xxl },
  card: { backgroundColor: colors.surface, borderRadius: radii.md, padding: spacing.lg, borderWidth: 1, borderColor: colors.line },
  elevated: {
    shadowColor: "#062516",
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3
  },
  button: { minHeight: 48, borderRadius: radii.sm, alignItems: "center", justifyContent: "center", paddingHorizontal: spacing.lg },
  primary: { backgroundColor: colors.primary },
  secondary: { backgroundColor: colors.primarySoft },
  ghost: { backgroundColor: "transparent" },
  buttonText: { color: "#fff", fontWeight: "700", fontSize: 15 },
  secondaryText: { color: colors.primary },
  inputWrap: { gap: spacing.xs },
  label: { color: colors.ink, fontWeight: "700", fontSize: 13 },
  input: { minHeight: 48, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radii.sm, paddingHorizontal: spacing.md, color: colors.ink },
  badge: { alignSelf: "flex-start", backgroundColor: "#EEF2F0", borderRadius: 999, paddingVertical: 5, paddingHorizontal: 10 },
  badgeSuccess: { backgroundColor: "#DCFCE7" },
  badgeWarning: { backgroundColor: "#FEF3C7" },
  badgeDanger: { backgroundColor: "#FEE2E2" },
  badgeText: { color: colors.ink, fontWeight: "700", fontSize: 12 },
  empty: { padding: spacing.xl, alignItems: "center", gap: spacing.sm },
  emptyTitle: { fontSize: 18, fontWeight: "800", color: colors.ink },
  emptyBody: { color: colors.muted, textAlign: "center", lineHeight: 20 },
  sectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: spacing.xl, marginBottom: spacing.md },
  sectionTitle: { color: colors.ink, fontSize: 18, fontWeight: "900" },
  sectionAction: { color: colors.primary, fontWeight: "800" },
  statPill: { flex: 1, backgroundColor: colors.surfaceMuted, borderRadius: radii.sm, padding: spacing.md },
  statValue: { color: colors.ink, fontSize: 18, fontWeight: "900" },
  statLabel: { color: colors.muted, marginTop: 2, fontSize: 12, fontWeight: "700" }
});
