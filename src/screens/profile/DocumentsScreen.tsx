import React, { useCallback, useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { MainStackNavigation } from '../../navigation/navigationTypes';
import { Screen } from '../../components/common/Screen';
import { AppHeader } from '../../components/common/AppHeader';
import { IconChip } from '../../components/cards/IconChip';
import { Skeleton } from '../../components/feedback/Skeleton';
import { ErrorState } from '../../components/feedback/ErrorState';
import { colors, radius, weight, shadows } from '../../theme';
import { DOC_LIST, TWO_SIDED_DOC_CODES } from '../../mock/documents';
import { profileApi } from '../../services/api/profileApi';
import { ApiError } from '../../services/api/client';
import type { DocumentDto, KycDocumentSide, KycDocumentType } from '../../types/api';

type SlotSide = KycDocumentSide | 'file';
type DocUiStatus = 'missing' | 'partial' | 'pending' | 'approved' | 'rejected';

const TWO_SIDED = new Set<string>(TWO_SIDED_DOC_CODES);

function isTwoSided(code: string): boolean {
  return TWO_SIDED.has(code);
}

function slotKey(code: string, side: SlotSide): string {
  return `${code}:${side}`;
}

function findDocRow(docs: DocumentDto[], code: string, side: SlotSide): DocumentDto | undefined {
  const rows = docs.filter(d => d.type.toLowerCase() === code);
  if (side === 'file') return rows[0];
  return rows.find(d => d.side === side) || (side === 'front' ? rows.find(d => !d.side) : undefined);
}

function mapStatus(raw: string | undefined, partial: boolean): DocUiStatus {
  const s = (raw || 'missing').toLowerCase();
  if (s === 'approved' || s === 'verified') return 'approved';
  if (s === 'pending') return 'pending';
  if (s === 'rejected') return 'rejected';
  if (partial) return 'partial';
  return 'missing';
}

function statusLabel(status: DocUiStatus, hasAny: boolean): string {
  if (status === 'approved') return 'Verified';
  if (status === 'rejected') return 'Rejected — re-upload';
  if (status === 'partial') return 'Front or back still needed';
  if (status === 'pending' || hasAny) return 'Uploaded · under review';
  return 'Not uploaded';
}

function ctaLabel(status: DocUiStatus, hasAny: boolean): string {
  if (status === 'approved') return 'View';
  if (status === 'rejected') return 'Re-upload';
  if (hasAny || status === 'partial' || status === 'pending') return 'Update';
  return 'Upload';
}

export const DocumentsScreen: React.FC = () => {
  const navigation = useNavigation<MainStackNavigation>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [docs, setDocs] = useState<DocumentDto[]>([]);
  const [slotUris, setSlotUris] = useState<Record<string, string>>({});
  const [docStatus, setDocStatus] = useState<Record<string, DocUiStatus>>({});

  const syncFromServer = useCallback(async () => {
    setError(null);
    try {
      const uploaded = await profileApi.listKycDocuments();
      const nextUris: Record<string, string> = {};
      const nextStatus: Record<string, DocUiStatus> = {};

      for (const d of DOC_LIST) {
        if (isTwoSided(d.code)) {
          for (const side of ['front', 'back'] as const) {
            const row = findDocRow(uploaded, d.code, side);
            if (row?.url) nextUris[slotKey(d.code, side)] = row.url;
          }
          const hasFront = Boolean(nextUris[slotKey(d.code, 'front')]);
          const hasBack = Boolean(nextUris[slotKey(d.code, 'back')]);
          const partial = hasFront !== hasBack;
          const frontRow = findDocRow(uploaded, d.code, 'front');
          const backRow = findDocRow(uploaded, d.code, 'back');
          const raw =
            frontRow?.status === 'rejected' || backRow?.status === 'rejected'
              ? 'rejected'
              : frontRow?.status || backRow?.status;
          nextStatus[d.code] = mapStatus(raw, partial);
        } else {
          const row = findDocRow(uploaded, d.code, 'file');
          if (row?.url) nextUris[slotKey(d.code, 'file')] = row.url;
          nextStatus[d.code] = mapStatus(row?.status, false);
        }
      }

      setDocs(uploaded);
      setSlotUris(nextUris);
      setDocStatus(nextStatus);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Couldn't load documents");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      void syncFromServer();
    }, [syncFromServer]),
  );

  const uploadedCount = useMemo(
    () =>
      DOC_LIST.filter(d => {
        const s = docStatus[d.code];
        return s === 'pending' || s === 'approved' || s === 'partial';
      }).length,
    [docStatus],
  );

  const openUpload = (code: KycDocumentType) => {
    navigation.navigate('UploadDocument', { type: code });
  };

  return (
    <Screen scroll edges={['top']} background={colors.white}>
      <AppHeader title="Documents" />
      <View style={styles.body}>
        {loading && !docs.length && !Object.keys(slotUris).length ? (
          <>
            <Skeleton height={96} radius={18} style={styles.mb10} />
            <Skeleton height={96} radius={18} style={styles.mb10} />
            <Skeleton height={96} radius={18} />
          </>
        ) : null}

        {error && loading === false && !Object.keys(slotUris).length ? (
          <ErrorState
            title="Couldn't load documents"
            message={error}
            onRetry={() => {
              setLoading(true);
              void syncFromServer();
            }}
          />
        ) : null}

        {!loading || Object.keys(slotUris).length > 0 || docs.length > 0 ? (
          <>
            <Text style={styles.progress}>
              {uploadedCount}/{DOC_LIST.length} documents in progress
            </Text>

            {DOC_LIST.map(d => {
              const status = docStatus[d.code] || 'missing';
              const twoSided = isTwoSided(d.code);
              const slots: SlotSide[] = twoSided ? ['front', 'back'] : ['file'];
              const hasAny = slots.some(s => !!slotUris[slotKey(d.code, s)]);
              const previewUri =
                slotUris[slotKey(d.code, twoSided ? 'front' : 'file')] ||
                slotUris[slotKey(d.code, 'back')];
              const done = status === 'pending' || status === 'approved';

              return (
                <View
                  key={d.code}
                  style={[
                    styles.card,
                    {
                      borderColor:
                        done || status === 'partial'
                          ? colors.primaryTintBorder
                          : status === 'rejected'
                            ? colors.dangerBorder
                            : colors.border,
                      backgroundColor:
                        done || status === 'partial'
                          ? colors.primarySoftBg
                          : status === 'rejected'
                            ? colors.dangerBg
                            : colors.surface,
                    },
                  ]}>
                  <View style={styles.cardHead}>
                    {previewUri ? (
                      <Image source={{ uri: previewUri }} style={styles.thumb} resizeMode="cover" />
                    ) : (
                      <IconChip
                        name="file"
                        color={status === 'missing' ? colors.amber : colors.primary}
                        bg={status === 'missing' ? colors.amberBg : colors.primarySoftBg}
                      />
                    )}
                    <View style={styles.flex1}>
                      <Text style={[styles.name, weight(800)]}>{d.label}</Text>
                      <Text style={styles.sub}>
                        {statusLabel(status, hasAny) === 'Not uploaded' ? d.sub : statusLabel(status, hasAny)}
                      </Text>
                    </View>
                  </View>

                  <Pressable
                    style={[
                      styles.uploadBtn,
                      status === 'approved' ? styles.uploadBtnView : null,
                    ]}
                    onPress={() => openUpload(d.code)}
                    accessibilityRole="button"
                    accessibilityLabel={`${ctaLabel(status, hasAny)} ${d.label}`}>
                    <Text
                      style={[
                        styles.uploadBtnText,
                        weight(700),
                        status === 'approved' ? styles.uploadBtnTextView : null,
                      ]}>
                      {ctaLabel(status, hasAny)}
                    </Text>
                  </Pressable>
                </View>
              );
            })}
          </>
        ) : null}
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  body: { padding: 16, paddingBottom: 28 },
  mb10: { marginBottom: 10 },
  flex1: { flex: 1 },
  progress: { fontSize: 12, color: colors.inkMuted, marginBottom: 12 },
  card: {
    borderWidth: 1,
    borderRadius: radius.xxl,
    padding: 16,
    marginBottom: 12,
    gap: 14,
    ...shadows.card,
  },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 13 },
  thumb: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.neutralGreenBg3,
  },
  name: { fontSize: 15, color: colors.ink },
  sub: { fontSize: 12.5, color: colors.inkMuted, marginTop: 3, lineHeight: 17 },
  uploadBtn: {
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadBtnView: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.primaryTintBorder,
  },
  uploadBtnText: { fontSize: 14, color: colors.white },
  uploadBtnTextView: { color: colors.primary },
});
