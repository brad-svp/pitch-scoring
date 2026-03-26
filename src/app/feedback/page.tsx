

"use client";

import { useState, useEffect, Suspense } from 'react';
import { useScorecardStore, useJudgesStore } from '@/hooks/use-scorecard-store';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Download, Sparkles, Loader, Clock, ArrowLeft } from 'lucide-react';
import type { Nonprofit } from '@/types';
import { Skeleton } from '@/components/ui/skeleton';
import { SCORING_CATEGORIES } from '@/lib/constants';
import { useAuth } from '@/hooks/use-auth';
import { useRouter, useSearchParams } from 'next/navigation';
import React from 'react';
import { Separator } from '@/components/ui/separator';
import { useSettingsStore } from '@/hooks/use-settings-store';
import { summarizeFeedback } from '@/ai/flows/summarize-feedback-flow';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';

function AiSummary({ notes, nonprofitName }: { notes: string[], nonprofitName: string }) {
    const [summary, setSummary] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleGenerateSummary = async () => {
        setLoading(true);
        setError('');
        setSummary('');
        try {
            const result = await summarizeFeedback({ notes, nonprofitName });
            setSummary(result.summary);
        } catch (err) {
            console.error("Error generating summary:", err);
            setError('Failed to generate summary. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Sparkles className="text-primary" />
                    AI-Powered Feedback Summary
                </CardTitle>
                <CardDescription>
                    Click the button to generate a summary of all written feedback from the judges.
                </CardDescription>
            </CardHeader>
            <CardContent>
                {summary && (
                    <div className="whitespace-pre-wrap p-4 bg-muted rounded-lg text-muted-foreground italic">
                        {summary}
                    </div>
                )}
                {loading && (
                    <div className="flex items-center justify-center gap-2 h-24">
                        <Loader className="animate-spin" />
                        <p>Generating summary...</p>
                    </div>
                )}
                 {error && <p className="text-destructive text-center">{error}</p>}
            </CardContent>
            <CardFooter>
                 <Button onClick={handleGenerateSummary} disabled={loading}>
                    <Sparkles className="mr-2" />
                    {summary ? 'Regenerate Summary' : 'Generate Summary'}
                </Button>
            </CardFooter>
        </Card>
    );
}

function FeedbackScoreboard({ nonprofitId }: { nonprofitId?: string }) {
    const { allJudgesScores, loadAllJudgesAndScores } = useJudgesStore();
    const { nonprofits, settings, nonprofitsLoaded } = useSettingsStore();
    const { user } = useAuth();
    const [loading, setLoading] = useState(true);

    const nonprofit = nonprofits.find(np => np.id === nonprofitId);
    
    const showScores = user?.role === 'admin' || user?.role === 'judge' || !settings.hideScoresInFeedback;

    useEffect(() => {
        if (nonprofitsLoaded) {
            loadAllJudgesAndScores().finally(() => setLoading(false));
        }
    }, [nonprofitsLoaded, loadAllJudgesAndScores]);

    const submittedJudges = allJudgesScores?.filter(j => j.scorecard?.isSubmitted) || [];

    const scoresForNonprofit = submittedJudges
        .map(j => ({
            judgeName: j.judge.name,
            scorecardEntry: j.scorecard?.scores?.[nonprofitId || ''] || null,
        }))
        .filter(item => item.scorecardEntry !== null && (item.scorecardEntry.notes || (item.scorecardEntry.scores && Object.values(item.scorecardEntry.scores).some(s => s > 0))))
        .map(item => ({
             judgeName: item.judgeName,
             scores: item.scorecardEntry!.scores,
             notes: item.scorecardEntry!.notes,
             totalScore: Object.values(item.scorecardEntry!.scores).reduce((sum, score) => sum + score, 0)
        }));
    
    const allNotes = scoresForNonprofit
        .map(s => s.notes)
        .filter((note): note is string => !!note && note.trim().length > 0);

    const formatTime = (totalSeconds: number | undefined) => {
        if (totalSeconds === undefined) return null;
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;
        return `${minutes}:${seconds.toString().padStart(2, '0')}`;
    };

    const handleExport = () => {
        if (!nonprofit) return;
        
        const headers = [
            "Judge Name",
            ...(showScores ? SCORING_CATEGORIES.map(c => c.title) : []),
            ...(showScores ? ["Total Score"] : []),
            "Notes"
        ];
        
        const rows = scoresForNonprofit.map(score => {
             const rowData = [
                `"${score.judgeName}"`,
                ...(showScores ? SCORING_CATEGORIES.map(c => score.scores[c.id] || 0) : []),
                ...(showScores ? [score.totalScore] : []),
                `"${score.notes?.replace(/"/g, '""') || ''}"` // Escape quotes in notes
            ];
            return rowData.join(',');
        });

        const csvContent = [headers.join(','), ...rows].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        if (link.href) {
            URL.revokeObjectURL(link.href);
        }
        link.href = URL.createObjectURL(blob);
        link.download = `${nonprofit.name}-feedback-${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    if (loading || !nonprofit || !nonprofitsLoaded) {
        return (
            <Card>
                <CardHeader>
                    <Skeleton className="h-8 w-1/2" />
                    <Skeleton className="h-5 w-3/4" />
                </CardHeader>
                <CardContent>
                    <Skeleton className="h-48 w-full" />
                </CardContent>
            </Card>
        )
    }
    
    if (scoresForNonprofit.length === 0) {
        return (
             <Card>
                <CardHeader>
                     <CardTitle>Feedback for {nonprofit.name}</CardTitle>
                    <CardDescription>Review submitted feedback from all judges.</CardDescription>
                </CardHeader>
                <CardContent>
                     <p className="text-center p-8 text-muted-foreground col-span-full">No judges have submitted scores for this nonprofit yet.</p>
                </CardContent>
             </Card>
        );
    }
    
    return (
        <div className="space-y-8">
            {allNotes.length > 0 && nonprofit.name && (
                <AiSummary notes={allNotes} nonprofitName={nonprofit.name} />
            )}
            <Card>
                <CardHeader className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                    <div>
                        <CardTitle>Detailed Feedback for {nonprofit.name}</CardTitle>
                        <CardDescription>Review submitted feedback from all judges.</CardDescription>
                    </div>
                    <div className="flex flex-col md:flex-row items-start md:items-center gap-4">
                        {nonprofit.presentationTime !== undefined && (
                            <div className="flex items-center gap-2 text-sm text-muted-foreground border rounded-md p-2">
                                <span>Official Time:</span>
                                <span className={cn(
                                    "font-mono font-semibold",
                                    nonprofit.presentationTime > 180 && "text-destructive"
                                )}>
                                    {formatTime(nonprofit.presentationTime)}
                                </span>
                            </div>
                        )}
                        <Button onClick={handleExport} variant="outline">
                            <Download className="mr-2"/>
                            Export to CSV
                        </Button>
                    </div>
                </CardHeader>
                <CardContent className="space-y-8">
                    {scoresForNonprofit.map(({ judgeName, scores, totalScore, notes }) => (
                        <Card key={judgeName} className="bg-muted/50">
                            <CardHeader>
                                <CardTitle className="text-xl">{judgeName}'s Feedback</CardTitle>
                            </CardHeader>
                            <CardContent>
                                {showScores && (
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                {SCORING_CATEGORIES.map(c => <TableHead key={c.id} className="text-center">{c.title}</TableHead>)}
                                                <TableHead className="text-center font-bold">Total Score</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            <TableRow>
                                                {SCORING_CATEGORIES.map(c => <TableCell key={c.id} className="text-center text-lg">{scores?.[c.id] || '-'}</TableCell>)}
                                                <TableCell className="font-bold text-center text-2xl">{totalScore > 0 ? totalScore : '-'}</TableCell>
                                            </TableRow>
                                        </TableBody>
                                    </Table>
                                )}
                                {notes && (
                                    <div className={showScores ? "mt-4" : ""}>
                                        {showScores && <Separator />}
                                        <div className={showScores ? "pt-4" : ""}>
                                            <h4 className="font-semibold text-muted-foreground">Notes</h4>
                                            <p className="text-muted-foreground italic mt-2 whitespace-pre-wrap">{notes}</p>
                                        </div>
                                    </div>
                                )}
                                {!notes && !showScores && (
                                    <p className="text-muted-foreground text-center p-4">No notes were provided for this feedback.</p>
                                )}
                            </CardContent>
                        </Card>
                    ))}
                </CardContent>
            </Card>
        </div>
    )
}

function FeedbackPageContent() {
    const { user, loading } = useAuth();
    const router = useRouter();
    const searchParams = useSearchParams();
    const { settings, loadInitialNonprofits, settingsLoaded } = useSettingsStore();

    const urlNonprofitId = searchParams.get('nonprofitId');
    const nonprofitId = user?.role === 'admin' && urlNonprofitId ? urlNonprofitId : user?.nonprofitId;

    useEffect(() => {
        const unsubscribe = loadInitialNonprofits();
        return () => unsubscribe();
    }, [loadInitialNonprofits]);
    
    useEffect(() => {
        // Redirect non-authenticated users
        if (!loading && !user) {
            router.push('/');
        }
    }, [user, loading, router])

    if (loading || !user || !settingsLoaded) {
        return (
            <div className="flex items-center justify-center h-screen">
                <p>Loading...</p>
            </div>
        )
    }

    const checkAccess = () => {
        const now = new Date();
        const start = settings.feedbackAccessStartDate ? parseISO(settings.feedbackAccessStartDate) : null;
        const end = settings.feedbackAccessEndDate ? parseISO(settings.feedbackAccessEndDate) : null;
        
        // Admins and judges always have access
        if (user.role === 'admin' || user.role === 'judge') return true;

        if (user.role === 'np') {
            if (!start && !end) return true; // Open access if no dates are set
            
            let hasAccess = true;
            if (start && now < start) hasAccess = false;
            if (end && now > end) hasAccess = false;
            
            return hasAccess;
        }

        return false;
    };
    
    if (!checkAccess()) {
        const start = settings.feedbackAccessStartDate ? parseISO(settings.feedbackAccessStartDate) : null;
        const end = settings.feedbackAccessEndDate ? parseISO(settings.feedbackAccessEndDate) : null;

        let message = "The feedback portal is currently closed.";
        if (start && new Date() < start) {
            message = `The feedback portal will open on ${format(start, "PPP 'at' p")}.`;
        } else if (end && new Date() > end) {
            message = `The feedback portal closed on ${format(end, "PPP 'at' p")}.`;
        }

        return (
             <div className="container max-w-screen-lg mx-auto p-4 md:p-8">
                 <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2"><Clock /> Access Closed</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-center p-8 text-muted-foreground">{message}</p>
                    </CardContent>
                </Card>
            </div>
        )
    }


    if (!nonprofitId) {
        return (
            <div className="container max-w-screen-lg mx-auto p-4 md:p-8">
                 <Card>
                    <CardHeader>
                        <CardTitle>No Nonprofit Association</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-center p-8 text-muted-foreground">
                            Your account is not associated with a nonprofit, so you cannot view this page.
                        </p>
                    </CardContent>
                </Card>
            </div>
        )
    }

    return (
        <div className="container max-w-screen-lg mx-auto p-4 md:p-8 space-y-8">
            {user?.role === 'admin' && (
                 <Button variant="outline" onClick={() => router.push('/admin')} className="mb-4">
                    <ArrowLeft className="mr-2" />
                    Back to Admin Dashboard
                </Button>
            )}
            <FeedbackScoreboard nonprofitId={nonprofitId} />
        </div>
    );
}

export default function FeedbackPage() {
    return (
        <Suspense fallback={<div className="flex items-center justify-center h-screen"><p>Loading...</p></div>}>
            <FeedbackPageContent />
        </Suspense>
    );
}
