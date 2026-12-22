import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export function AuthScreen({ title, subtitle, children, footerLabel, footerAction, onFooterPress }) {
  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top', 'bottom']}>
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerClassName="flex-grow justify-center px-6 py-8" keyboardShouldPersistTaps="handled">
        <View className="mb-10 gap-3">
          <Text className="text-3xl font-bold text-ink">{title}</Text>
          <Text className="text-base leading-6 text-neutral-600">{subtitle}</Text>
        </View>

        {children}

        <View className="mt-8 flex-row justify-center gap-1">
          <Text className="text-sm text-neutral-600">{footerLabel}</Text>
          <Pressable onPress={onFooterPress} hitSlop={8}>
            <Text className="text-sm font-semibold text-ink underline">{footerAction}</Text>
          </Pressable>
        </View>
      </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
