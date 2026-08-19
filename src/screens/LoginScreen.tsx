import { useState } from "react";
import { Alert, StyleSheet, Text } from "react-native";
import { useForm, Controller } from "react-hook-form";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { AuthStackParamList } from "../navigation/types";
import { Button, Input, Screen } from "../components/UI";
import { colors, spacing } from "../constants/theme";
import { supabase } from "../services/supabase";

type Form = { email: string; password: string };

export function LoginScreen({ navigation }: NativeStackScreenProps<AuthStackParamList, "Login">) {
  const [loading, setLoading] = useState(false);
  const { control, handleSubmit } = useForm<Form>({ defaultValues: { email: "", password: "" } });
  const onSubmit = async (values: Form) => {
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword(values);
    setLoading(false);
    if (error) Alert.alert("Login failed", error.message);
  };

  return (
    <Screen>
      <Text style={styles.title}>Welcome back</Text>
      <Text style={styles.body}>Sign in to track routes and manage tickets.</Text>
      <Controller control={control} name="email" render={({ field }) => <Input label="Email" autoCapitalize="none" keyboardType="email-address" value={field.value} onChangeText={field.onChange} />} />
      <Controller control={control} name="password" render={({ field }) => <Input label="Password" secureTextEntry value={field.value} onChangeText={field.onChange} />} />
      <Button title="Log in" loading={loading} onPress={handleSubmit(onSubmit)} />
      <Button title="Create account" variant="secondary" onPress={() => navigation.navigate("Register")} />
      <Button title="Forgot password" variant="ghost" onPress={() => navigation.navigate("ForgotPassword")} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { marginTop: spacing.xxl, fontSize: 32, fontWeight: "900", color: colors.ink },
  body: { color: colors.muted, marginBottom: spacing.xl, marginTop: spacing.sm },
});
