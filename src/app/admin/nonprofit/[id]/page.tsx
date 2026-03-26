
"use client";

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useJudgesStore } from '@/hooks/use-scorecard-store';
import { useSettingsStore } from '@/hooks/use-settings-store';
import type { Nonprofit } from '@/types';
import { SCORING_CATEGORIES } from '@/lib/constants';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import React from 'react';

export default function NonprofitDetailPage() {
    const router = useRouter();
    const params = useParams();
    const nonprofitId = params.id as string;

    const { nonprofits, nonprofitsLoaded, loadInitialNonprofits } = useSettingsStore();
    const { allJudgesScores, loadAllJudgesAndScores } = useJudgesStore();

    const [loading, setLoading] = useState(true);

    const nonprofit = nonprofits.find(np => np.id === nonprofitId);

    useEffect(() => {
        const unsubscribe = loadInitialNonprofits();
        return () => unsubscribe();
    }, [loadInitialNonprofits]);
    
    useEffect(() => {
        if (nonprofitsLoaded) {
            loadAllJudgesAndScores().finally(() => setLoading(false));
        }
    }, [nonprofitsLoaded, loadAllJudgesAndScores]);

    const submittedJudges = allJudgesScores?.filter(j => j.scorecard?.isSubmitted) || [];

    const scoresForNonprofit = submittedJudges
        .map(j => ({
            judgeName: j.judge.name,
            scorecardEntry: j.scorecard?.scores?.[nonprofitId] || null,
        }))
        .map(item => {
             const totalScore = item.scorecardEntry?.scores ? Object.values(item.scorecardEntry.scores).reduce((sum, score) => sum + score, 0) : 0;
             return {
                 judgeName: item.judgeName,
                 scores: item.scorecardEntry?.scores,
                 notes: item.scorecardEntry?.notes,
                 totalScore
             }
        })
        .filter(item => item.totalScore > 0);
    
    const categoryAverages = SCORING_CATEGORIES.map(category => {
        const scores = scoresForNonprofit.map(j => j.scores?.[category.id] || 0);
        const total = scores.reduce((sum, score) => sum + score, 0);
        const average = scores.length > 0 ? total / scores.length : 0;
        return {
            id: category.id,
            title: category.title,
            average: Math.round(average * 1000) / 1000
        };
    });

    const overallAverage = categoryAverages.reduce((sum, cat) => sum + cat.average, 0);

    if (loading || !nonprofitsLoaded || !allJudgesScores) {
        return (
            <div className="container max-w-screen-lg mx-auto p-4 md:p-8 space-y-8">
                 <Skeleton className="h-10 w-48 mb-8" />
                 <Card>
                    <CardHeader>
                        <Skeleton className="h-8 w-1/2" />
                        <Skeleton className="h-5 w-3/4" />
                    </CardHeader>
                     <CardContent>
                         <Skeleton className="h-48 w-full" />
                     </CardContent>
                 </Card>
            </div>
        )
    }

    if (!nonprofit) {
        return (
             <div className="container max-w-screen-lg mx-auto p-4 md:p-8 text-center">
                <p>Nonprofit not found.</p>
                 <Button variant="outline" onClick={() => router.push('/admin')} className="mt-4">
                    <ArrowLeft className="mr-2" />
                    Back to Admin
                </Button>
            </div>
        )
    }

    return (
        <div className="container max-w-screen-lg mx-auto p-4 md:p-8 space-y-8">
            <div>
                 <Button variant="outline" onClick={() => router.push('/admin')} className="mb-4">
                    <ArrowLeft className="mr-2" />
                    Back to Admin
                </Button>
                <CardTitle className="text-4xl">{nonprofit.name} Detail</CardTitle>
                <CardDescription className="text-lg mt-1">{nonprofit.description}</CardDescription>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Score Breakdown</CardTitle>
                    <CardDescription>Individual scores and notes from all submitted judges.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Judge</TableHead>
                                {SCORING_CATEGORIES.map(c => <TableHead key={c.id} className="text-center">{c.title}</TableHead>)}
                                <TableHead className="text-center font-bold">Total Score</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {scoresForNonprofit.length > 0 ? scoresForNonprofit.map(({ judgeName, scores, totalScore, notes }) => (
                                <React.Fragment key={judgeName}>
                                    <TableRow>
                                        <TableCell className="font-medium">{judgeName}</TableCell>
                                        {SCORING_CATEGORIES.map(c => <TableCell key={c.id} className="text-center">{scores?.[c.id] || '-'}</TableCell>)}
                                        <TableCell className="font-bold text-center">{totalScore > 0 ? totalScore : '-'}</TableCell>
                                    </TableRow>
                                    {notes && (
                                        <TableRow key={`${judgeName}-notes`} className="bg-muted/30">
                                            <TableCell colSpan={1} className="text-right font-semibold text-muted-foreground pr-4 align-top">Notes</TableCell>
                                            <TableCell colSpan={SCORING_CATEGORIES.length + 1} className="text-muted-foreground italic">
                                               {notes}
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </React.Fragment>
                            )) : (
                                 <TableRow>
                                    <TableCell colSpan={SCORING_CATEGORIES.length + 2} className="text-center text-muted-foreground p-8">
                                        No submitted scores for this nonprofit yet.
                                    </TableCell>
                                </TableRow>
                            )}
                             {scoresForNonprofit.length > 0 && (
                                <TableRow className="bg-muted font-bold">
                                    <TableCell>Average</TableCell>
                                    {categoryAverages.map(cat => (
                                        <TableCell key={cat.id} className="text-center">{cat.average}</TableCell>
                                    ))}
                                    <TableCell className="text-center text-xl">{Math.round(overallAverage * 1000) / 1000}</TableCell>
                                </TableRow>
                             )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    )
}
