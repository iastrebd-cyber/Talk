import React from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { NavigationContainer } from '@react-navigation/native';
import { User, LayoutDashboard, Ticket, ShieldCheck } from 'lucide-react-native';

import { useAuth } from '../context/AuthContext';
import { colors } from '../theme/colors';
import { fonts } from '../theme/typography';
import { RootStackParamList, AdminStackParamList } from '../types/navigation';

import EnterEmailScreen from '../screens/auth/EnterEmailScreen';
import VerifyOtpScreen from '../screens/auth/VerifyOtpScreen';
import PendingAccessScreen from '../screens/auth/PendingAccessScreen';
import DashboardScreen from '../screens/DashboardScreen';
import PromoScreen from '../screens/PromoScreen';
import ProfileScreen from '../screens/ProfileScreen';
import YearCalendarScreen from '../screens/YearCalendarScreen';
import AdminStudentsScreen from '../screens/admin/AdminStudentsScreen';
import AdminAttendanceScreen from '../screens/admin/AdminAttendanceScreen';
import StudentDetailScreen from '../screens/admin/StudentDetailScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator<RootStackParamList>();
const AdminStack = createNativeStackNavigator<AdminStackParamList>();

function AdminNavigator() {
  return (
    <AdminStack.Navigator screenOptions={{ headerShown: false }}>
      <AdminStack.Screen name="AdminStudents" component={AdminStudentsScreen} />
      <AdminStack.Screen name="AdminAttendance" component={AdminAttendanceScreen} />
      <AdminStack.Screen name="StudentDetail" component={StudentDetailScreen} />
    </AdminStack.Navigator>
  );
}

// Three tabs for students (Dashboard / Promo / Profile); admins get an extra Admin tab.
function MainTabs() {
  const { isAdmin } = useAuth();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 12 },
        tabBarStyle: { borderTopColor: colors.border, height: 60, paddingBottom: 8, paddingTop: 6 },
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{ tabBarIcon: ({ color, size }) => <LayoutDashboard color={color} size={size} /> }}
      />
      <Tab.Screen
        name="Promo"
        component={PromoScreen}
        options={{ tabBarIcon: ({ color, size }) => <Ticket color={color} size={size} /> }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ tabBarIcon: ({ color, size }) => <User color={color} size={size} /> }}
      />
      {isAdmin && (
        <Tab.Screen
          name="Admin"
          component={AdminNavigator}
          options={{ tabBarIcon: ({ color, size }) => <ShieldCheck color={color} size={size} /> }}
        />
      )}
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const { session, profile, loading, isAdmin } = useAuth();

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const signedIn = !!session?.user;
  // A student whose email an admin has not linked to a group yet has no data to show.
  const awaitingAccess = signedIn && !isAdmin && !profile?.group_id;

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!signedIn ? (
          <>
            <Stack.Screen name="EnterEmail" component={EnterEmailScreen} />
            <Stack.Screen name="VerifyOtp" component={VerifyOtpScreen} />
          </>
        ) : awaitingAccess ? (
          <Stack.Screen name="PendingAccess" component={PendingAccessScreen} />
        ) : (
          <>
            <Stack.Screen name="Main" component={MainTabs} />
            <Stack.Screen
              name="YearCalendar"
              component={YearCalendarScreen}
              options={{ presentation: 'modal' }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },
});
