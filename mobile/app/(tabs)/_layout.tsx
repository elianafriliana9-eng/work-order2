import { Tabs } from "expo-router";
import { DigiCareBottomNavBar } from "@/components/navigation/DigiCareBottomNavBar";
import { COLORS } from "@/theme/tokens";

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <DigiCareBottomNavBar {...props} />}
      screenOptions={{
        headerStyle: { backgroundColor: COLORS.surface },
        headerTitleStyle: { fontWeight: "800", fontSize: 17 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          headerShown: false,
        }}
      />
      <Tabs.Screen
        name="tickets"
        options={{
          title: "Tiket",
          headerTitle: "Tiket Saya",
        }}
      />
      <Tabs.Screen
        name="new-order"
        options={{
          title: "Buat Tiket",
          headerTitle: "Buat Tiket Baru",
        }}
      />
      <Tabs.Screen
        name="assets"
        options={{
          title: "Aset",
          headerTitle: "Aset & BAST",
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profil",
        }}
      />
    </Tabs>
  );
}
