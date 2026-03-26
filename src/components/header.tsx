
"use client";

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LogOut, LogIn } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { useEffect, useState } from 'react';
import Image from 'next/image';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { User as UserIcon } from 'lucide-react';
import { useScrollDirection } from '@/hooks/use-scroll-direction';

const useMounted = () => {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}

function UserNav() {
    const { user, logout } = useAuth();

    if (!user) return null;

    const getInitials = (name?: string | null) => {
        if (!name) return 'U';
        const parts = name.split(' ');
        if (parts.length > 1) {
            return parts[0][0] + parts[parts.length - 1][0];
        }
        return name[0];
    }

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                    <Avatar className="h-10 w-10">
                        <AvatarFallback>{getInitials(user.displayName)}</AvatarFallback>
                    </Avatar>
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="end" forceMount>
                <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                        <p className="text-sm font-medium leading-none">{user.displayName}</p>
                        <p className="text-xs leading-none text-muted-foreground">
                            {user.email}
                        </p>
                    </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                     <Link href="/account">
                        <UserIcon className="mr-2" />
                        Account
                    </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={logout}>
                    <LogOut className="mr-2" />
                    Log out
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    )
}

export function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useAuth();
  const isMounted = useMounted();
  const scrollDirection = useScrollDirection();
  
  const handleLogoClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    router.push(user ? '/' : '/welcome');
  };

  const headerClasses = cn(
    "sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60",
    isMounted && scrollDirection === 'down' ? '-translate-y-full transition-transform duration-300' : 'translate-y-0 transition-transform duration-300'
  );
  
  return (
    <header className={headerClasses}>
      <div className="container flex h-auto max-w-screen-2xl items-center justify-between px-[30px]">
         <Link href={user ? '/' : '/welcome'} onClick={handleLogoClick} className="mr-6 flex items-center space-x-2 pt-4 pb-4">
          <Image src="/logo-must.png" alt="must! charities Logo" width={250} height={100} priority />
        </Link>
       
        <div className="flex items-center justify-end gap-4">
          {isMounted && (
            <>
              <nav className="hidden md:flex items-center gap-6 text-sm">
                  <Link
                      href="/knowledge-base"
                      className={cn(
                      'transition-colors hover:text-foreground/80',
                      pathname === '/knowledge-base' ? 'text-foreground' : 'text-foreground/60'
                      )}
                  >
                      Knowledge Base
                  </Link>
                  {user?.role === 'judge' && (
                      <>
                          <Link
                              href="/scorecard"
                              className={cn(
                              'transition-colors hover:text-foreground/80',
                              pathname === '/scorecard' ? 'text-foreground' : 'text-foreground/60'
                              )}
                          >
                              Scorecard
                          </Link>
                          {user.nonprofitId && (
                              <Link
                                  href="/feedback"
                                  className={cn(
                                  'transition-colors hover:text-foreground/80',
                                  pathname?.startsWith('/feedback') ? 'text-foreground' : 'text-foreground/60'
                                  )}
                              >
                                  Feedback
                              </Link>
                          )}
                      </>
                  )}
                  {user?.role === 'admin' && (
                  <Link
                      href="/admin"
                      className={cn(
                      'transition-colors hover:text-foreground/80',
                      pathname?.startsWith('/admin') ? 'text-foreground' : 'text-foreground/60'
                      )}
                  >
                      Admin
                  </Link>
                  )}
                  {user?.role === 'np' && (
                      <Link
                          href="/feedback"
                          className={cn(
                          'transition-colors hover:text-foreground/80',
                          pathname?.startsWith('/feedback') ? 'text-foreground' : 'text-foreground/60'
                          )}
                      >
                          Feedback
                      </Link>
                  )}
              </nav>
              {user ? <UserNav /> : (
              pathname !== '/auth' && (
                  <Button asChild>
                  <Link href="/auth">
                      <LogIn className="mr-2" /> Login
                  </Link>
                  </Button>
              )
              )}
            </>
          )}
        </div>
      </div>
      <div className="container max-w-screen-2xl px-[30px] pb-2">
         <div className="border-b border-border/40"></div>
         <h2 className="text-4xl font-bold text-card-foreground pt-2">The Pitch Scoring Portal</h2>
      </div>
    </header>
  );
}
