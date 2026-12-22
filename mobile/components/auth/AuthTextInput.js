import { Text, TextInput, View } from "react-native";

export function AuthTextInput({ label, error, ...inputProps }) {
  return (
    <View className="gap-2">
      <Text className="text-sm font-medium text-ink">{label}</Text>
      <TextInput
        className={`h-12 rounded-lg border bg-white px-4 text-base text-ink ${
          error ? "border-red-600" : "border-neutral-300"
        }`}
        placeholderTextColor="#737373"
        {...inputProps}
      />
      {error ? <Text className="text-sm text-red-600">{error}</Text> : null}
    </View>
  );
}
