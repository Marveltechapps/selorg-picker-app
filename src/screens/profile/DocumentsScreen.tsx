import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Screen } from '../../components/common/Screen';
import { AppHeader } from '../../components/common/AppHeader';
import { IconChip } from '../../components/cards/IconChip';
import { StatusBadge } from '../../components/badges/StatusBadge';
import { OutlineButton } from '../../components/buttons/OutlineButton';
import { colors, weight } from '../../theme';
import { useUI } from '../../hooks/useUI';
import { useApiResource } from '../../hooks/useApiResource';
import { profileApi } from '../../services/api/profileApi';
import { mockDocuments } from '../../mock/documents';

export const DocumentsScreen: React.FC = () => {
  const { toast } = useUI();
  const { data } = useApiResource(() => profileApi.getDocuments());
  const documents = data ?? mockDocuments;
  return (
    <Screen scroll edges={['top']}>
      <AppHeader title="Documents" />
      <View style={styles.body}>
        {documents.map(d => (
          <Pressable
            key={d.id}
            style={styles.row}
            onPress={() => toast(d.pending ? 'Upload licence (demo)' : `Opening ${d.name.split(' ')[0]}…`)}>
            <IconChip name="file" color={d.pending ? colors.amber : colors.primary} bg={d.pending ? colors.amberBg : colors.primarySoftBg} />
            <View style={styles.flex1}>
              <Text style={[styles.name, weight(800)]}>{d.name}</Text>
              <Text style={styles.num}>{d.num}</Text>
            </View>
            <StatusBadge label={d.pending ? 'Upload' : 'Verified'} tone={d.pending ? 'warning' : 'success'} small />
          </Pressable>
        ))}
        <OutlineButton label="Add another document" icon="plus" onPress={() => toast('Add document (demo)')} dashed style={styles.addBtn} />
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  body: { padding: 16, paddingBottom: 28 },
  flex1: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 13, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 14, padding: 15, marginBottom: 10 },
  name: { fontSize: 14.5 },
  num: { fontSize: 12, color: colors.inkMuted, fontFamily: 'monospace' },
  addBtn: { marginTop: 6 },
});
