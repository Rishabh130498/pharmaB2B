import { create } from 'zustand';
import { apiService } from '../api/client';

interface AdminState {
  pendingKycCount: number;
  setPendingKycCount: (count: number) => void;
  fetchPendingKycCount: () => Promise<void>;
}

export const useAdminStore = create<AdminState>((set) => ({
  pendingKycCount: 0,
  setPendingKycCount: (count) => set({ pendingKycCount: count }),
  fetchPendingKycCount: async () => {
    try {
      const res = await apiService.get('/admin/dashboard');
      if (res.data?.success && res.data?.data) {
        set({ pendingKycCount: res.data.data.pendingVerifications || 0 });
      }
    } catch (err) {
      // In case backend is unreachable, we keep 0 or fallback
    }
  },
}));
