'use client';

import useSWR from 'swr';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import type { User } from '@/lib/definitions';

const fetcher = async (url: string) => {
  const res = await fetch(url);
  if (!res.ok) {
    const error = new Error('An error occurred while fetching the data.') as any;
    try {
      error.info = await res.json();
    } catch (e) {
      error.info = { error: 'Failed to parse error response.' };
    }
    error.status = res.status;
    throw error;
  }
  return res.json();
};

export function useUser() {
  const { data, error, isLoading, mutate } = useSWR<{ user: Omit<User, 'passwordHash'> }>('/api/auth/me', fetcher);
  const router = useRouter();

  useEffect(() => {
    // If the error status is 401, it means the user is not authenticated.
    // The middleware should handle redirection, but this is a client-side safeguard.
    if (error && error.status === 401) {
      router.push('/auth/login');
    }
  }, [error, router]);

  return {
    user: data?.user,
    isLoading,
    isError: error,
    mutate,
  };
}
