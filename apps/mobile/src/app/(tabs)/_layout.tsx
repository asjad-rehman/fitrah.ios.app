import { Tabs } from 'expo-router';
import { colors, fonts } from '../../design/tokens';
import { TabGlyph } from '../../design/icons';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.forestDark,
        tabBarInactiveTintColor: colors.muted,
        // Five labels share a fixed-height bar; scaled text is cut off mid-word.
        tabBarAllowFontScaling: false,
        tabBarLabelStyle: { fontSize: 13, fontFamily: fonts.displaySemi },
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          minHeight: 60,
          paddingTop: 6,
        },
        headerStyle: { backgroundColor: colors.canvas },
        headerTintColor: colors.forest,
        headerTitleStyle: { fontFamily: fonts.display, fontSize: 20 },
        // The bar has a fixed height, so a scaled title is cut off; the lesson and
        // guide headers are native and already stay at this size.
        headerTitleAllowFontScaling: false,
        headerShadowVisible: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Journey',
          headerShown: false,
          tabBarLabel: 'Journey',
          tabBarAccessibilityLabel: 'Journey tab',
          tabBarIcon: ({ color, focused }) => (
            <TabGlyph kind="journey" color={color} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="practice"
        options={{
          title: 'Practice',
          tabBarLabel: 'Practice',
          tabBarAccessibilityLabel: 'Practice tab — directly accessible guides',
          tabBarIcon: ({ color, focused }) => (
            <TabGlyph kind="practice" color={color} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="quests"
        options={{
          title: 'Quests',
          tabBarLabel: 'Quests',
          tabBarAccessibilityLabel: 'Quests tab',
          tabBarIcon: ({ color, focused }) => (
            <TabGlyph kind="quests" color={color} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="ask"
        options={{
          title: 'Ask',
          tabBarLabel: 'Ask',
          tabBarAccessibilityLabel: 'Ask tab',
          tabBarIcon: ({ color, focused }) => (
            <TabGlyph kind="ask" color={color} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarLabel: 'Profile',
          tabBarAccessibilityLabel: 'Profile and preferences tab',
          tabBarIcon: ({ color, focused }) => (
            <TabGlyph kind="profile" color={color} focused={focused} />
          ),
        }}
      />
    </Tabs>
  );
}
