import { Pressable, ScrollView, Text, View } from "react-native";
import {
  ArrowRight,
  ClipboardPlus,
  MessageSquareText,
} from "lucide-react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../../context/AuthContext";

export default function HomePage() {
  const { employee } = useAuth();
  return (
    <SafeAreaView className="flex-1 bg-sky-50" edges={["top"]}>
      <ScrollView
        className="flex-1"
        contentContainerClassName="flex-grow justify-center px-5 py-8"
        keyboardShouldPersistTaps="handled"
      >
        <Text className="text-sm font-semibold uppercase tracking-widest text-sky-700">
          Shop Feedback App
        </Text>
        <Text className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
          Good to see you, {employee?.name?.split(" ")[0] || "there"}.
        </Text>
        <Text className="mt-3 text-base leading-6 text-slate-600">
          Collect a quick, useful response before your customer leaves.
        </Text>
        <View className="mt-10 rounded-3xl border border-sky-100 bg-white p-6">
          <View className="h-12 w-12 items-center justify-center rounded-2xl bg-sky-600">
            <MessageSquareText size={24} color="#fff" />
          </View>
          <Text className="mt-5 text-xl font-bold text-sky-950">
            Ready for feedback?
          </Text>
          <Text className="mt-2 text-sm leading-5 text-sky-900">
            Start with the customer’s phone number. We’ll guide you through the
            rest.
          </Text>
          <Pressable
            onPress={() => router.push("/feedback")}
            className="mt-6 flex-row items-center justify-between rounded-2xl bg-sky-600 px-5 py-4"
          >
            <View className="flex-row items-center gap-3">
              <ClipboardPlus size={20} color="#fff" />
              <Text className="text-base font-bold text-white">
                Start feedback
              </Text>
            </View>
            <ArrowRight size={20} color="#fff" />
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
