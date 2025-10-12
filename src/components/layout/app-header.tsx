'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BookOpen, LogOut, User as UserIcon, MessageSquare } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { User } from '@/lib/definitions';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useSWRConfig } from 'swr';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

export function AppHeader({ user }: { user: Omit<User, 'passwordHash'> }) {
  const router = useRouter();
  const pathname = usePathname();
  const { toast } = useToast();
  const { cache } = useSWRConfig();

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    (cache as Map<any, any>)?.clear(); // Clear SWR cache
    toast({
      title: 'Logged Out',
      description: 'You have been successfully logged out.',
    });
    router.push('/auth/login');
  };

  const getInitials = (email: string) => {
    return email.charAt(0).toUpperCase();
  };

  const navLinks = [
      { href: '/', label: 'Dashboard' },
      { href: '/diary', label: 'Diary' },
      { href: '/cbt', label: 'CBT Chat' },
      { href: '/api-docs', label: 'API Docs' },
  ]

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 items-center">
        <div className="mr-4 flex items-center">
          <Link href="/" className="flex items-center gap-2 mr-6">
            <BookOpen className="h-6 w-6 text-primary" />
            <span className="font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              Cogito
            </span>
          </Link>
           <nav className="hidden items-center gap-6 text-sm md:flex">
            {navLinks.map(link => (
                 <Link
                    key={link.href}
                    href={link.href}
                    className={cn(
                        "transition-colors hover:text-foreground/80",
                        pathname === link.href ? "text-foreground" : "text-foreground/60"
                    )}
                >
                    {link.label}
                </Link>
            ))}
          </nav>
        </div>
        
        <div className="flex flex-1 items-center justify-end gap-4">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                <Avatar className="h-8 w-8">
                  <AvatarFallback>{getInitials(user.email)}</AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="end" forceMount>
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium leading-none">
                    {user.email}
                  </p>
                  <p className="text-xs leading-none text-muted-foreground">
                    Signed In
                  </p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleLogout}>
                <LogOut className="mr-2 h-4 w-4" />
                <span>Log out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
