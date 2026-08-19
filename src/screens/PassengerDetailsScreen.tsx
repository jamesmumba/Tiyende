import { Text } from "react-native";
import { Controller, useForm } from "react-hook-form";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Button, Input, Screen } from "../components/UI";
import { RootStackParamList } from "../navigation/types";

type Form = { passengerName: string; phone: string; email: string };

export function PassengerDetailsScreen({ navigation }: NativeStackScreenProps<RootStackParamList, "PassengerDetails">) {
  const { control, handleSubmit } = useForm<Form>({ defaultValues: { passengerName: "", phone: "", email: "" } });
  return (
    <Screen>
      <Text style={{ fontSize: 28, fontWeight: "900", marginVertical: 24 }}>Passenger details</Text>
      <Controller control={control} name="passengerName" render={({ field }) => <Input label="Full name" value={field.value} onChangeText={field.onChange} />} />
      <Controller control={control} name="phone" render={({ field }) => <Input label="Phone" keyboardType="phone-pad" value={field.value} onChangeText={field.onChange} />} />
      <Controller control={control} name="email" render={({ field }) => <Input label="Email receipt" keyboardType="email-address" autoCapitalize="none" value={field.value} onChangeText={field.onChange} />} />
      <Button title="Review reservation" onPress={handleSubmit((values) => navigation.navigate("PaymentSummary", { passengerName: values.passengerName, phone: values.phone }))} />
    </Screen>
  );
}
