
"use client";

import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle, Loader } from 'lucide-react';
import { useScorecardStore } from '@/hooks/use-scorecard-store';
import { useAuth } from '@/hooks/use-auth';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function ThankYouPage() {
  const { user, loading: authLoading, logout } = useAuth();
  const { isSubmitted, isLoaded, loadInitialData } = useScorecardStore();
  const router = useRouter();

  // This check is important for when an admin unlocks a scorecard
  useEffect(() => {
    if (isLoaded && !isSubmitted && user?.role === 'judge') {
      router.push('/scorecard');
    }
  }, [isLoaded, isSubmitted, user, router]);

  if (authLoading || !user) {
    return (
      <div className="container max-w-screen-sm mx-auto p-4 md:p-8 flex items-center justify-center min-h-[calc(100vh-10rem)]">
        <Loader className="h-10 w-10 animate-spin" />
      </div>
    );
  }

  // Handle admins or other roles landing here
  if (user.role !== 'judge') {
     return (
        <div className="container max-w-screen-sm mx-auto p-4 md:p-8 flex items-center justify-center min-h-[calc(100vh-10rem)]">
            <Card className="w-full text-center">
                <CardHeader>
                    <CardTitle className="text-3xl pt-4">Dashboard</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <p className="text-muted-foreground">
                        This page is intended for judges after they submit their scores.
                    </p>
                    <Button onClick={() => router.push('/')}>Return to Dashboard</Button>
                </CardContent>
            </Card>
        </div>
     );
  }

  const handleReturn = () => {
    logout();
    router.push('/welcome');
  }

  return (
    <div className="container max-w-screen-sm mx-auto p-4 md:p-8 flex items-center justify-center min-h-[calc(100vh-10rem)]">
      <Card className="w-full text-center">
        <CardHeader>
          <div className="mx-auto bg-primary text-primary-foreground rounded-full h-16 w-16 flex items-center justify-center">
            <CheckCircle className="h-10 w-10" />
          </div>
          <CardTitle className="text-3xl pt-4">Thank You!</CardTitle>
          <CardDescription className="text-lg">
            Your scores have been submitted successfully.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-muted-foreground">
             You can now log out. If you need to make changes, please contact an administrator to have your scorecard unlocked.
          </p>
          <div className="flex justify-center items-center gap-4">
            <Button onClick={handleReturn} variant="outline">
              Log Out
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
