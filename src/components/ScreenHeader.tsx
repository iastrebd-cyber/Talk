import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Menu } from 'lucide-react-native';
import { colors } from '../theme/colors';
import { fonts } from '../theme/typography';
import { RootStackParamList } from '../types/navigation';

interface Props {
  title: string;
  right?: React.ReactNode;
}

// Shared screen header: title on the left, hamburger (→ year calendar) on the right.
export default function ScreenHeader({ title, right }: Props) {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.right}>
        {right}
        <TouchableOpacity
          onPress={() => navigation.navigate('YearCalendar')}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          accessibilityLabel="Open year calendar"
        >
          <Menu size={26} color={colors.text} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  title: { fontSize: 24, fontFamily: fonts.headingBold, color: colors.text },
  right: { flexDirection: 'row', alignItems: 'center', gap: 16 },
});
