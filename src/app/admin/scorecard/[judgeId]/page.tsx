
"use client";

import { useEffect, useState } from 'react';
import { useScorecardStore } from '@/hooks/use-scorecard-store';
import { NonprofitCard } from '@/components/nonprofit-card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Save, ArrowLeft } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { useRouter, useParams } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { useSettingsStore } from '@/hooks/use-settings-store';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Accordion } from '@/components/ui/accordion';


interface Judge {
    uid: string;
    name: string;
    email: string;
}

export default function AdminEditScorecardPage() {
  const { nonprofits, saveData, isLoaded, loadInitialData } = useScorecardStore();
  const { nonprofits: rawNonprofits, nonprofitsLoaded, loadInitialNonprofits } = useSettingsStore();
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const params = useParams();
  const judgeId = params.judgeId as string;
  const { toast } = useToast();
  const [judge, setJudge] = useState<Judge | null>(null);
  const [judgeLoading, setJudgeLoading] = useState(true);

  useEffect(() => {
     const fetchJudge = async () => {
        if (!judgeId) return;
        setJudgeLoading(true);
        const judgeDoc = await getDoc(doc(db, 'users', judgeId));
        if (judgeDoc.exists()) {
            setJudge({ uid: judgeDoc.id, ...judgeDoc.data() } as Judge);
        } else {
            toast({ title: "Error", description: "Judge not found.", variant: "destructive" });
            router.push('/admin');
        }
        setJudgeLoading(false);
    }
    fetchJudge();
  }, [judgeId, router, toast]);

  useEffect(() => {
    const unsubscribe = loadInitialNonprofits();
    return () => unsubscribe();
  }, [loadInitialNonprofits]);

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    if (user && user.role === 'admin' && judgeId && nonprofitsLoaded) {
        unsubscribe = loadInitialData(judgeId, rawNonprofits);
    } else if (!authLoading && user?.role !== 'admin') {
        router.push('/');
    }
    return () => {
        if (unsubscribe) {
            unsubscribe();
        }
    }
  }, [user, judgeId, authLoading, router, nonprofitsLoaded, rawNonprofits, loadInitialData]);


  const handleSave = async () => {
    if (!judgeId) return;
    try {
        await saveData(judgeId);
        toast({
            title: "Scores Saved",
            description: `Scores for ${judge?.name || 'the judge'} have been saved.`,
        });
    } catch (e) {
         toast({
            title: "Error",
            description: "Could not save scores. Please try again.",
            variant: "destructive"
        });
    }
  }

  if (authLoading || !isLoaded || judgeLoading || !nonprofitsLoaded) {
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
  
  if (!user || user.role !== 'admin') {
     return null;
  }


  return (
    <div className="container max-w-screen-lg mx-auto p-4 md:p-8">
        <div className="mb-8">
            <Button variant="outline" onClick={() => router.push('/admin')} className="mb-4">
                <ArrowLeft className="mr-2" />
                Back to Admin
            </Button>
            <CardTitle className="text-4xl">Edit Scorecard</CardTitle>
            <CardDescription className="text-lg mt-1">
                You are editing the scorecard for <span className="font-semibold text-primary">{judge?.name || judge?.email}</span>.
            </CardDescription>
        </div>
      
      {nonprofits.length === 0 && (
         <div className="text-center py-16 border-2 border-dashed rounded-lg">
            <h3 className="text-xl font-medium">No Nonprofits Found</h3>
            <p className="text-muted-foreground mt-2">Go to the Admin page to add some nonprofits to score.</p>
        </div>
      )}

      {nonprofits.length > 0 && (
         <Accordion type="single" collapsible className="w-full space-y-8">
          {nonprofits.map((nonprofit, index) => (
            <NonprofitCard key={nonprofit.id} nonprofit={nonprofit} rank={index + 1} isLocked={false} />
          ))}
        </Accordion>
      )}

      {nonprofits.length > 0 && (
         <div className="mt-12 flex justify-end">
            <Button size="lg" onClick={handleSave}>
                <Save className="mr-2" />
                Save Scorecard
            </Button>
         </div>
      )}
    </div>
  );
}
