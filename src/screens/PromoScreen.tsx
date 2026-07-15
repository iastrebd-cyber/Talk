import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ticket } from 'lucide-react-native';
import ScreenHeader from '../components/ScreenHeader';
import Card from '../components/Card';
import { supabase } from '../api/supabase';
import { Promo } from '../types/db';
import { colors } from '../theme/colors';
import { fonts } from '../theme/typography';
import { strings } from '../constants/strings';

export default function PromoScreen() {
  const [promos, setPromos] = useState<Promo[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchPromos = useCallback(async () => {
    const { data } = await supabase
      .from('promos')
      .select('id, title, description, discount_code, partner_name, active')
      .order('created_at', { ascending: false });
    setPromos((data as Promo[]) ?? []);
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchPromos();
    }, [fetchPromos])
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title={strings.promo.title} />
      <FlatList
        data={promos}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={fetchPromos} />}
        ListEmptyComponent={
          loading ? null : (
            <View style={styles.emptyBox}>
              <Ticket size={40} color={colors.textMuted} />
              <Text style={styles.empty}>{strings.promo.empty}</Text>
            </View>
          )
        }
        renderItem={({ item }) => (
          <Card style={styles.card}>
            {!!item.partner_name && <Text style={styles.partner}>{item.partner_name}</Text>}
            <Text style={styles.title}>{item.title}</Text>
            {!!item.description && <Text style={styles.desc}>{item.description}</Text>}
            {!!item.discount_code && (
              <View style={styles.codeBox}>
                <Text style={styles.codeLabel}>{strings.promo.code}</Text>
                <Text style={styles.code}>{item.discount_code}</Text>
              </View>
            )}
          </Card>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  list: { paddingHorizontal: 20, paddingBottom: 32, flexGrow: 1 },
  emptyBox: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingTop: 80 },
  empty: {
    fontSize: 15,
    fontFamily: fonts.regular,
    color: colors.textMuted,
    textAlign: 'center',
    paddingHorizontal: 32,
  },
  card: { marginBottom: 14 },
  partner: {
    fontSize: 12,
    fontFamily: fonts.semiBold,
    color: colors.accent,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 4,
  },
  title: { fontSize: 18, fontFamily: fonts.heading, color: colors.text, marginBottom: 6 },
  desc: { fontSize: 15, fontFamily: fonts.regular, color: colors.textMuted, lineHeight: 22 },
  codeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    backgroundColor: colors.primaryLight,
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  codeLabel: { fontSize: 13, fontFamily: fonts.regular, color: colors.textMuted },
  code: { fontSize: 14, fontFamily: fonts.semiBold, color: colors.primary, letterSpacing: 1 },
});
