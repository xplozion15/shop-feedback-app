import { Pressable, Text } from 'react-native';
import { Tabs } from 'expo-router';
import { ClipboardList, House, Users } from 'lucide-react-native';

import { useAuth } from '../../src/context/AuthContext';

function LogoutButton() {
  const { signOut } = useAuth();

  return (
    <Pressable className="mr-4" onPress={signOut} hitSlop={8}>
      <Text className="text-sm font-semibold text-black">Log out</Text>
    </Pressable>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#111827',
        tabBarInactiveTintColor: '#737373',
        headerTitleStyle: { fontWeight: '700' },
        headerShadowVisible: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Shop Feedback App',
          tabBarLabel: 'Home',
          tabBarIcon: ({ color, size }) => <House size={size} color={color} />,
          headerRight: () => <LogoutButton />,
        }}
      />
      <Tabs.Screen
        name="customers"
        options={{
          title: 'Customers',
          tabBarLabel: 'Customers',
          tabBarIcon: ({ color, size }) => <Users size={size} color={color} />,
        }}
      />
      <Tabs.Screen name="feedback" options={{ title: 'Feedback form', tabBarLabel: 'Feedback', tabBarIcon: ({ color, size }) => <ClipboardList size={size} color={color} /> }} />
    </Tabs>
  );
}
