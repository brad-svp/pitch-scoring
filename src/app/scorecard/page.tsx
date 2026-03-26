
"use client";

import { useEffect } from 'react';
import { useScorecardStore } from '@/hooks/use-scorecard-store';
import { useSettingsStore } from '@/hooks/use-settings-store';
import { NonprofitCard } from '@/components/nonprofit-card';
import { Skeleton } from '@/components/ui/skeleton';
import { ScoringRubricDialog } from '@/components/scoring-rubric-dialog';
import { Button } from '@/components/ui/button';
import { Lock } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { ScoringCriteriaDialog } from '@/components/scoring-criteria-dialog';
import { Accordion } from '@/components/ui/accordion';


export default function ScorecardPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  
  const { nonprofits, isSubmitted, isLoaded, finalizeScores, loadInitialData, ensureScorecardExists } = useScorecardStore();
  const { nonprofits: rawNonprofits, nonprofitsLoaded, loadInitialNonprofits } = useSettingsStore();

  // Step 1: Ensure user is authenticated and scorecard document exists
  useEffect(() => {
    if (user && user.role === 'judge') {
        ensureScorecardExists(user.uid);
    } else if (!authLoading && user && user.role !== 'judge') {
      router.push('/');
    }
  }, [user, authLoading, ensureScorecardExists, router]);
  
  // Step 2: Load nonprofits list
  useEffect(() => {
    const unsubscribe = loadInitialNonprofits();
    return () => unsubscribe();
  }, [loadInitialNonprofits]);

  // Step 3: Once nonprofits are loaded, load the scorecard data
  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    if (user && nonprofitsLoaded) {
      unsubscribe = loadInitialData(user.uid);
    }
    return () => {
        if (unsubscribe) {
            unsubscribe();
        }
    }
  }, [user, nonprofitsLoaded, loadInitialData]);

  const handleFinalize = async () => {
    if (!user) return;
    try {
        await finalizeScores(user.uid);
        toast({
            title: "Scores Finalized",
            description: "Thank you! Your scores have been locked.",
        });
        router.push('/thank-you');
    } catch (e) {
         toast({
            title: "Error",
            description: "Could not finalize scores. Please try again.",
            variant: "destructive"
        });
    }
  }

  const nonprofitsToDisplay = (user?.role === 'judge') && user.nonprofitId
    ? nonprofits.filter(np => np.id !== user.nonprofitId)
    : nonprofits;


  if (authLoading || !isLoaded || !nonprofitsLoaded || !user) {
    return (
      <div className="container max-w-screen-lg mx-auto p-4 md:p-8">
        <div className="grid gap-8">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-64 w-full rounded-lg" />
            <Skeleton className="h-64 w-full rounded-lg" />
            <Skeleton className="h-64 w-full rounded-lg" />
        </div>
      </div>
    )
  }
  
  if (user.role !== 'judge') {
     return (
        <div className="flex items-center justify-center h-screen">
            <p>Redirecting...</p>
        </div>
     );
  }

  return (
    <div className="container max-w-screen-lg mx-auto p-4 md:p-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Fast Pitch Judging
          </h1>
          <p className="text-muted-foreground mt-1">
            Scoring as <span className="font-semibold text-primary">{user.displayName || user.email}</span>
          </p>
        </div>
        <div className="flex gap-2">
            <ScoringCriteriaDialog />
            <ScoringRubricDialog />
        </div>
      </div>
      
      {nonprofitsToDisplay.length === 0 && (
         <div className="text-center py-16 border-2 border-dashed rounded-lg">
            <h3 className="text-xl font-medium">No Nonprofits Found</h3>
            <p className="text-muted-foreground mt-2">An admin may need to add nonprofits to the system.</p>
        </div>
      )}

      {isSubmitted && (
         <div className="mb-8 p-4 text-center bg-green-100 dark:bg-green-900/30 border border-green-200 dark:border-green-800 rounded-lg">
            <h3 className="text-lg font-semibold text-green-800 dark:text-green-200">Your scores have been submitted and are locked.</h3>
            <p className="text-green-700 dark:text-green-300">If you need to make changes, please contact an administrator.</p>
        </div>
      )}

      {nonprofitsToDisplay.length > 0 && (
         <Accordion type="single" collapsible className="w-full space-y-8" defaultValue={nonprofitsToDisplay[0]?.id}>
            {nonprofitsToDisplay.map((nonprofit, index) => (
                <NonprofitCard key={nonprofit.id} nonprofit={nonprofit} rank={index + 1} isLocked={isSubmitted} />
            ))}
        </Accordion>
      )}

      {nonprofitsToDisplay.length > 0 && !isSubmitted && (
         <div className="mt-12 flex justify-end">
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button size="lg">
                    <Lock className="mr-2" />
                    Finalize & Submit Scores
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This action will save any pending changes, lock your scores and notes, and they cannot be changed afterward.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleFinalize}>Continue & Finalize</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
         </div>
      )}
    </div>
  );
}
