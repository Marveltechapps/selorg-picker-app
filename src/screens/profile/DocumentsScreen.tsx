import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Screen } from '../../components/common/Screen';
import { AppHeader } from '../../components/common/AppHeader';
import { IconChip } from '../../components/cards/IconChip';
import { OutlineButton } from '../../components/buttons/OutlineButton';
import { Skeleton } from '../../components/feedback/Skeleton';
import { ErrorState } from '../../components/feedback/ErrorState';
import { colors, radius, weight } from '../../theme';
import { useUI } from '../../hooks/useUI';
import { DOC_LIST, TWO_SIDED_DOC_CODES } from '../../mock/documents';
import { profileApi } from '../../services/api/profileApi';
import { pickDocumentImage } from '../../services/media/pickDocumentImage';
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

function slotActionLabel(hasFile: boolean, status: DocUiStatus, approved: boolean): string {
  if (approved) return 'Uploaded';
  if (status === 'rejected') return 'Re-upload';
  return hasFile ? 'Replace' : 'Upload';
}

export const DocumentsScreen: React.FC = () => {
  const { toast } = useUI();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [docs, setDocs] = useState<DocumentDto[]>([]);
  const [slotUris, setSlotUris] = useState<Record<string, string>>({});
  const [docStatus, setDocStatus] = useState<Record<string, DocUiStatus>>({});
  const [uploadingSlot, setUploadingSlot] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ uri: string; title: string } | null>(null);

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
    () => DOC_LIST.filter(d => {
      const s = docStatus[d.code];
      return s === 'pending' || s === 'approved' || s === 'partial';
    }).length,
    [docStatus],
  );

  const onUpload = async (code: KycDocumentType, side: SlotSide) => {
    if (uploadingSlot) return;

    const label = DOC_LIST.find(d => d.code === code)?.label || 'document';
    const sideHint = side === 'front' ? ' (front)' : side === 'back' ? ' (back)' : '';
    const picked = await pickDocumentImage(`Upload ${label}${sideHint}`);
    if (!picked) return;

    const key = slotKey(code, side);
    const previousUri = slotUris[key];
    setUploadingSlot(key);
    setError(null);
    setSlotUris(prev => ({ ...prev, [key]: picked.uri }));

    const restorePrevious = () => {
      setSlotUris(prev => {
        const next = { ...prev };
        if (previousUri) next[key] = previousUri;
        else delete next[key];
        return next;
      });
    };

    try {
      const result = await profileApi.uploadKycDocument(code, picked.uri, {
        side: side === 'file' ? undefined : side,
        fileName: picked.fileName,
        mimeType: picked.mimeType || 'image/jpeg',
      });
      if (result?.url) {
        setSlotUris(prev => ({ ...prev, [key]: result.url as string }));
      }
      toast(`${label}${sideHint} uploaded`);
      await syncFromServer();
    } catch (e) {
      restorePrevious();
      const msg = e instanceof ApiError ? e.message : 'Upload failed. Please try again.';
      setError(msg);
      toast(msg);
    } finally {
      setUploadingSlot(null);
    }
  };

  return (
    <Screen scroll edges={['top']}>
      <AppHeader title="Documents" />
      <View style={styles.body}>
        {loading && !docs.length && !Object.keys(slotUris).length ? (
          <>
            <Skeleton height={88} style={styles.mb10} />
            <Skeleton height={88} style={styles.mb10} />
            <Skeleton height={88} />
          </>
        ) : null}

        {error && loading === false && !Object.keys(slotUris).length ? (
          <ErrorState title="Couldn't load documents" message={error} onRetry={() => {
            setLoading(true);
            void syncFromServer();
          }} />
        ) : null}

        {!!error && Object.keys(slotUris).length > 0 ? (
          <Text style={styles.inlineError}>{error}</Text>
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
                    <IconChip
                      name="file"
                      color={status === 'missing' ? colors.amber : colors.primary}
                      bg={status === 'missing' ? colors.amberBg : colors.primarySoftBg}
                    />
                    <View style={styles.flex1}>
                      <Text style={[styles.name, weight(800)]}>{d.label}</Text>
                      <Text style={styles.sub}>
                        {statusLabel(status, hasAny) === 'Not uploaded' ? d.sub : statusLabel(status, hasAny)}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.slots}>
                    {slots.map(side => {
                      const key = slotKey(d.code, side);
                      const uri = slotUris[key];
                      const uploading = uploadingSlot === key;
                      const approved = status === 'approved';
                      const sideLabel =
                        side === 'front' ? 'Front' : side === 'back' ? 'Back' : 'Front';

                      return (
                        <View key={key} style={styles.slot}>
                          <Pressable
                            onPress={() =>
                              uri
                                ? setPreview({ uri, title: `${d.label} · ${sideLabel}` })
                                : void onUpload(d.code, side)
                            }
                            disabled={!!uploadingSlot && !uploading}
                            style={styles.thumbWrap}>
                            {uri ? (
                              <Image source={{ uri }} style={styles.thumb} resizeMode="cover" />
                            ) : (
                              <View style={styles.thumbEmpty}>
                                <Text style={styles.plus}>+</Text>
                              </View>
                            )}
                            {uploading ? (
                              <View style={styles.thumbOverlay}>
                                <ActivityIndicator color={colors.white} size="small" />
                              </View>
                            ) : null}
                          </Pressable>

                          <View style={styles.slotMeta}>
                            <Text style={[styles.sideLabel, weight(700)]}>{sideLabel}</Text>
                            <View style={styles.slotActions}>
                              {uri ? (
                                <Pressable
                                  onPress={() => setPreview({ uri, title: `${d.label} · ${sideLabel}` })}
                                  hitSlop={6}
                                  style={styles.previewBtn}>
                                  <Text style={styles.previewText}>Preview</Text>
                                </Pressable>
                              ) : null}
                              <Pressable
                                onPress={() => void onUpload(d.code, side)}
                                disabled={!!uploadingSlot || approved}
                                style={[
                                  styles.uploadBtn,
                                  {
                                    backgroundColor: uri ? colors.amberBg : colors.amberBg,
                                    opacity: (uploadingSlot && !uploading) || approved ? 0.55 : 1,
                                  },
                                ]}>
                                {uploading ? (
                                  <ActivityIndicator color={colors.amberText2} size="small" />
                                ) : (
                                  <Text style={styles.uploadText}>
                                    {slotActionLabel(!!uri, status, approved)}
                                  </Text>
                                )}
                              </Pressable>
                            </View>
                          </View>
                        </View>
                      );
                    })}
                  </View>
                </View>
              );
            })}

            <OutlineButton
              label="Add another document"
              icon="plus"
              onPress={() => toast('Contact support to add extra document types')}
              dashed
              style={styles.addBtn}
            />
          </>
        ) : null}
      </View>

      <Modal
        visible={!!preview}
        transparent
        animationType="fade"
        onRequestClose={() => setPreview(null)}>
        <SafeAreaView style={styles.previewRoot} edges={['top', 'bottom']}>
          <Pressable style={styles.previewClose} onPress={() => setPreview(null)} hitSlop={8}>
            <Text style={styles.previewCloseText}>Close</Text>
          </Pressable>
          {preview ? (
            <Image source={{ uri: preview.uri }} style={styles.previewImage} resizeMode="contain" />
          ) : null}
          {preview ? <Text style={styles.previewTitle}>{preview.title}</Text> : null}
        </SafeAreaView>
      </Modal>
    </Screen>
  );
};

const styles = StyleSheet.create({
  body: { padding: 16, paddingBottom: 28 },
  mb10: { marginBottom: 10 },
  flex1: { flex: 1 },
  progress: { fontSize: 12, color: colors.inkMuted, marginBottom: 12 },
  inlineError: {
    fontSize: 12,
    color: colors.danger,
    fontWeight: '600',
    marginBottom: 10,
  },
  card: {
    borderWidth: 1,
    borderRadius: radius.xxl,
    padding: 14,
    marginBottom: 10,
    gap: 12,
  },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 13 },
  name: { fontSize: 14.5, color: colors.ink },
  sub: { fontSize: 12, color: colors.inkMuted, marginTop: 2 },
  slots: { gap: 10 },
  slot: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  thumbWrap: {
    width: 72,
    height: 52,
    borderRadius: radius.s,
    overflow: 'hidden',
    backgroundColor: colors.neutralGreenBg3,
  },
  thumb: { width: '100%', height: '100%' },
  thumbEmpty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.border,
    borderRadius: radius.s,
  },
  plus: { fontWeight: '700', fontSize: 18, color: colors.inkMuted2 },
  thumbOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(14,26,18,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotMeta: { flex: 1, gap: 6 },
  sideLabel: { fontSize: 12, color: colors.ink },
  slotActions: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  previewBtn: {
    borderRadius: radius.round,
    paddingVertical: 5,
    paddingHorizontal: 11,
    borderWidth: 1,
    borderColor: colors.primaryTintBorder,
    backgroundColor: colors.surface,
  },
  previewText: { fontWeight: '700', fontSize: 11, color: colors.primary },
  uploadBtn: {
    borderRadius: radius.round,
    paddingVertical: 5,
    paddingHorizontal: 11,
    minWidth: 78,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadText: { fontWeight: '700', fontSize: 11, color: colors.amberText2 },
  addBtn: { marginTop: 6 },
  previewRoot: {
    flex: 1,
    backgroundColor: colors.black,
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 48,
  },
  previewClose: {
    position: 'absolute',
    top: 12,
    right: 20,
    zIndex: 2,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: radius.round,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  previewCloseText: { fontWeight: '700', fontSize: 13, color: colors.white },
  previewImage: { width: '100%', height: '78%' },
  previewTitle: {
    marginTop: 12,
    textAlign: 'center',
    fontWeight: '600',
    fontSize: 13,
    color: colors.white,
  },
});
