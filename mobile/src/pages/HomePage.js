import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../context/AuthContext';

export default function HomePage() {
  const { employee } = useAuth();
  return (
    <View className="flex-1 bg-white px-6 pt-8">
      <Text className="text-sm font-medium text-neutral-500">Welcome back,</Text>
      <Text className="mt-1 text-3xl font-bold text-ink">{employee?.name}</Text>
      <Text className="mt-3 text-base leading-6 text-neutral-600">Ready to collect customer feedback?</Text>
      <Pressable className="mt-8 h-14 items-center justify-center rounded-lg bg-black" onPress={() => router.push('/feedback')}>
        <Text className="text-base font-semibold text-white">Start feedback</Text>
      </Pressable>
    </View>
  );
}
