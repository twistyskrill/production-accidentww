import { useEffect, useRef } from 'react';
import axios from 'axios';
import { useAuthStore } from '../store/auth';
import type { User } from '../../../shared/types';

export function useInitAuth() {
  const setAuth = useAuthStore((s) => s.setAuth);
  const done = useRef(false);

  useEffect(() => {
    if (done.current) return;
    done.current = true;

    axios
      .post<{ accessToken: string; user: User }>('/api/auth/refresh', {}, { withCredentials: true })
      .then(({ data }) => setAuth(data.user, data.accessToken))
      .catch(() => {});
  }, [setAuth]);
}
