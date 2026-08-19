import { Text } from "react-native";
import { Controller, useForm } from "react-hook-form";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Button, Input, Screen } from "../components/UI";
import { RootStackParamList } from "../navigation/types";

type Form = { origin: string; destination: string; passengers: string; seatClass: string };

export function IntercitySearchScreen({ navigation }: NativeStackScreenProps<RootStackParamList, "IntercitySearch">) {
  const { control, handleSubmit } = useForm<Form>({ defaultValues: { origin: "Lusaka", destination: "Ndola", passengers: "1", seatClass: "any" } });
  return (
    <Screen>
      <Text style={{ fontSize: 28, fontWeight: "900", marginVertical: 24 }}>Find intercity coach tickets</Text>
      <Controller control={control} name="origin" render={({ field }) => <Input label="Origin" value={field.value} onChangeText={field.onChange} />} />
      <Controller control={control} name="destination" render={({ field }) => <Input label="Destination" value={field.value} onChangeText={field.onChange} />} />
      <Controller control={control} name="passengers" render={({ field }) => <Input label="Passengers" keyboardType="number-pad" value={field.value} onChangeText={field.onChange} />} />
      <Controller control={control} name="seatClass" render={({ field }) => <Input label="Seat class" value={field.value} onChangeText={field.onChange} placeholder="any, standard, executive" />} />
      <Button title="Search trips" onPress={handleSubmit((values) => navigation.navigate("IntercityResults", { ...values, passengers: Number(values.passengers) || 1 }))} />
    </Screen>
  );
}
