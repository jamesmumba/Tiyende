import { useState } from "react";
import { Alert, Text } from "react-native";
import { Controller, useForm } from "react-hook-form";
import { Button, Input, Screen } from "../components/UI";
import { supabase } from "../services/supabase";

export function ForgotPasswordScreen() {
  const [loading, setLoading] = useState(false);
  const { control, handleSubmit } = useForm<{ email: string }>({ defaultValues: { email: "" } });
  const onSubmit = async ({ email }: { email: string }) => {
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    setLoading(false);
    Alert.alert(error ? "Reset failed" : "Email sent", error?.message ?? "Open your email to continue.");
  };
  return (
    <Screen>
      <Text style={{ fontSize: 28, fontWeight: "900", marginVertical: 24 }}>Reset password</Text>
      <Controller control={control} name="email" render={({ field }) => <Input label="Email" autoCapitalize="none" value={field.value} onChangeText={field.onChange} />} />
      <Button title="Send reset link" loading={loading} onPress={handleSubmit(onSubmit)} />
    </Screen>
  );
}
