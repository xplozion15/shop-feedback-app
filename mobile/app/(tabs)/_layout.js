import { Pressable, Text, View } from "react-native";
import { Tabs } from "expo-router";
import { ClipboardList, House, LogOut, Users } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "../../context/AuthContext";

function LogoutButton({ top }) {
  const { signOut } = useAuth();

  return (
    <Pressable
      accessibilityLabel="Log out"
      className="absolute right-4 z-10 h-10 flex-row items-center justify-center gap-2 rounded-full border border-sky-200 bg-white px-3"
      style={{ top }}
      onPress={signOut}
      hitSlop={8}
    >
      <LogOut size={18} color="#0284c7" />
      <Text className="text-sm font-semibold text-sky-700">Logout</Text>
    </Pressable>
  );
}

export default function TabsLayout() {
  const insets = useSafeAreaInsets();

  return (
    <View className="flex-1">
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: "#0284c7",
          tabBarInactiveTintColor: "#64748b",
          tabBarStyle: {
            height: 64,
            paddingTop: 6,
            paddingBottom: 7,
            borderTopColor: "#e2e8f0",
          },
          tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
          headerShown: false,
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            tabBarLabel: "Home",
            tabBarIcon: ({ color, size }) => (
              <House size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="feedback"
          options={{
            tabBarLabel: "Feedback",
            tabBarIcon: ({ color, size }) => (
              <ClipboardList size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="customers"
          options={{
            tabBarLabel: "Customers",
            tabBarIcon: ({ color, size }) => (
              <Users size={size} color={color} />
            ),
          }}
        />
      </Tabs>
      <LogoutButton top={insets.top + 8} />
    </View>
  );
}
