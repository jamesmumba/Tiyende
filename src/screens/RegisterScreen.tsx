import { useState } from "react";
import { Alert, StyleSheet, Text } from "react-native";
import { Controller, useForm } from "react-hook-form";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { AuthStackParamList } from "../navigation/types";
import { Button, Input, Screen } from "../components/UI";
import { colors, spacing } from "../constants/theme";
import { supabase } from "../services/supabase";

type Form = { email: string; password: string; phone: string };

export function RegisterScreen({ navigation }: NativeStackScreenProps<AuthStackParamList, "Register">) {
  const [loading, setLoading] = useState(false);
  const { control, handleSubmit } = useForm<Form>({ defaultValues: { email: "", password: "", phone: "" } });
  const onSubmit = async ({ email, password, phone }: Form) => {
    setLoading(true);
    const { error } = await supabase.auth.signUp({ email, password, options: { data: { phone } } });
    setLoading(false);
    if (error) Alert.alert("Registration failed", error.message);
    else Alert.alert("Check your email", "Confirm your account, then log in.", [{ text: "OK", onPress: () => navigation.replace("Login") }]);
  };

  return (
    <Screen>
      <Text style={styles.title}>Create account</Text>
      <Controller control={control} name="email" render={({ field }) => <Input label="Email" autoCapitalize="none" value={field.value} onChangeText={field.onChange} />} />
      <Controller control={control} name="phone" render={({ field }) => <Input label="Phone for OTP pilot" keyboardType="phone-pad" value={field.value} onChangeText={field.onChange} />} />
      <Controller control={control} name="password" render={({ field }) => <Input label="Password" secureTextEntry value={field.value} onChangeText={field.onChange} />} />
      <Button title="Register" loading={loading} onPress={handleSubmit(onSubmit)} />
    </Screen>
  );
}

const styles = StyleSheet.create({ title: { marginTop: spacing.xxl, marginBottom: spacing.xl, fontSize: 32, fontWeight: "900", color: colors.ink } });
