import { useState } from 'react';
import { router } from 'expo-router';
import { View } from 'react-native';
import { DiscoveryRow, Segments } from '@/ui/DiscoveryUI';
import { LearningScreen } from '@/ui/LearningScreen';
import { useFocusedData } from '@/core/useFocusedData';
import { Copy, Pending } from '@/ui/Learning';
import { Button } from '@/ui/UI';
import { useAuth } from '@/core/auth';
import type { Page } from '@/models/learning';
import type { AdminWritingItem } from '@/models/writing-reviews';

const statuses = [
  { id: 'pending', label: 'Chờ chấm' },
  { id: 'published', label: 'Đã gửi' },
] as const;

export default function AdminWritingQueue() {
  const { user } = useAuth();
  const [status, setStatus] = useState<'pending' | 'published'>('pending');
  const [page, setPage] = useState(1);
  const allowed = user?.role === 'ADMIN';
  const queue = useFocusedData<Page<AdminWritingItem>>(allowed ? `/admin/writing?status=${status}&page=${page}` : null);
  return (
    <LearningScreen title="Chấm bài Writing" back>
      {allowed ? (
        <>
          <Segments items={statuses} selected={status} onChange={(next) => { setStatus(next); setPage(1); }} />
          <Pending {...queue} />
          {queue.data?.items.length === 0 && <Copy>{status === 'pending' ? 'Chưa có bài chờ chấm.' : 'Chưa gửi kết quả nào.'}</Copy>}
          {queue.data?.items.map((item) => (
            <DiscoveryRow
              key={item.id}
              icon={item.reviewState === 'PUBLISHED' ? 'checkmark-done-outline' : 'document-text-outline'}
              title={item.lesson.title}
              caption={item.reviewState === 'DRAFT' ? 'Phiếu chấm nháp' : undefined}
              detail={`${item.studentName} · ${new Date(item.submittedAt).toLocaleString('vi-VN')}`}
              onPress={() => router.push({ pathname: '/admin/writing/[id]', params: { id: item.id } })}
            />
          ))}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {page > 1 && <Button secondary label="Trang trước" onPress={() => setPage(page - 1)} />}
            {queue.data?.hasMore && <Button secondary label="Trang sau" onPress={() => setPage(page + 1)} />}
          </View>
        </>
      ) : <Copy>Trang này dành cho quản trị viên.</Copy>}
    </LearningScreen>
  );
}
