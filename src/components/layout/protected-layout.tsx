'use client';

import { useUser } from '@/hooks/use-auth';
import { AppHeader } from './app-header';
import { Loader2 } from 'lucide-react';

export function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useUser();

  if (isLoading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    // The middleware should handle redirection, but this is a fallback.
    // Returning null or a loading indicator while router pushes.
    return null;
  }

  return (
    <div className="flex flex-col min-h-screen">
      <AppHeader user={user} />
      <main className="flex-grow container mx-auto px-4 py-8">
        {children}
      </main>
    </div>
  );
}
