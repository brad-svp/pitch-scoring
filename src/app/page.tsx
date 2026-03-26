
"use client";

import { useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/hooks/use-auth';
import { useRouter } from 'next/navigation';
import { ArrowRight, Loader } from 'lucide-react';
import { useScorecardStore } from '@/hooks/use-scorecard-store';

export default function HomePage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  // This page is now just a dashboard for authenticated users.
  // The main auth routing is handled in the useAuth hook.
  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/welcome');
    }
  }, [user, authLoading, router]);

  if (authLoading || !user) {
    return (
      <div className="container max-w-screen-md mx-auto p-4 md:p-8 flex flex-col items-center justify-center min-h-[calc(100vh-10rem)] space-y-4">
        <Loader className="h-10 w-10 animate-spin" />
        <p>Loading...</p>
      </div>
    );
  }

  const getDashboardInfo = () => {
    switch (user.role) {
      case 'admin':
        return {
          title: 'Admin Dashboard',
          description: 'Manage users, nonprofits, and view overall results.',
          link: '/admin',
          linkText: 'Go to Admin Dashboard'
        };
      case 'np':
        return {
          title: 'Feedback Dashboard',
          description: 'View detailed feedback and scores from the judges.',
          link: '/feedback',
          linkText: 'View Your Feedback'
        };
      case 'judge':
        return {
          title: 'Judge Dashboard',
          description: 'Access your scorecard to rank and provide feedback for nonprofits.',
          link: '/scorecard',
          linkText: 'Go to Scorecard'
        };
      default:
        return {
          title: 'Welcome',
          description: 'Your account is being set up. Please check back later.',
          link: '#',
          linkText: 'No action available'
        };
    }
  };

  const dashboardInfo = getDashboardInfo();

  const getRoleDisplayName = (role: string) => {
    switch (role) {
      case 'np':
        return 'a Nonprofit';
      case 'admin':
        return 'an Admin';
      case 'judge':
        return 'a Judge';
      default:
        return `a(n) ${role}`;
    }
  };

  return (
    <div className="container max-w-screen-md mx-auto p-4 md:p-8 flex items-center justify-center min-h-[calc(100vh-10rem)]">
        <Card className="w-full">
            <CardHeader>
                <CardTitle className="text-3xl">Welcome, {user.displayName || user.email}!</CardTitle>
                <CardDescription>
                    You are logged in as {getRoleDisplayName(user.role)}.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <div className="p-6 border rounded-lg bg-muted/50">
                    <h3 className="font-semibold text-xl">{dashboardInfo.title}</h3>
                    <p className="text-muted-foreground mt-2">{dashboardInfo.description}</p>
                    <Button asChild className="mt-4" disabled={dashboardInfo.link === '#'}>
                        <Link href={dashboardInfo.link}>
                            {dashboardInfo.linkText}
                            <ArrowRight className="ml-2" />
                        </Link>
                    </Button>
                </div>
            </CardContent>
        </Card>
    </div>
  );
}
