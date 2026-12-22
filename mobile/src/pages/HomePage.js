import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';

export default function HomePage() {
  const { employee, signOut } = useAuth();
  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top', 'bottom']}>
      <View className="flex-1 justify-center px-6">
        <Text className="text-3xl font-bold text-ink">You’re signed in</Text>
        <Text className="mt-3 text-base leading-6 text-neutral-600">Welcome, {employee?.name}. Your home screen will be added next.</Text>
        <Pressable className="mt-8 h-12 items-center justify-center rounded-lg border border-ink" onPress={signOut}>
          <Text className="text-base font-semibold text-ink">Log out</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
