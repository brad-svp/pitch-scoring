
"use client";

import { useState, useEffect } from 'react';
import type { Nonprofit, ScoringCategory, Scores } from '@/types';
import { useScorecardStore } from '@/hooks/use-scorecard-store';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { SCORING_CATEGORIES, getRatingForScore } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { CheckCircle, Save, ChevronDown } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import Image from 'next/image';
import { AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

interface NonprofitCardProps {
  nonprofit: Nonprofit;
  rank: number;
  isLocked: boolean;
}

export function NonprofitCard({ nonprofit, rank, isLocked }: NonprofitCardProps) {
  const { updateScore, updateNotes, saveData, isDirty } = useScorecardStore();
  const { user } = useAuth();
  const { toast } = useToast();

  const { scores = {}, notes = '' } = nonprofit.scorecardEntry || {};
  const totalScore = Object.values(scores).reduce((sum, score) => sum + score, 0);

  const handleScoreChange = (category: string, value: number) => {
    if (isLocked) return;
    updateScore(nonprofit.id, category as ScoringCategory, value);
  };
  
  const handleNotesChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (isLocked) return;
    updateNotes(nonprofit.id, e.target.value);
  }

  const handleSave = async () => {
    if (isLocked || !user) return;
    await saveData(user.uid);
    toast({
        title: "Progress Saved",
        description: "Your scores and notes have been saved successfully."
    })
  };

  return (
    <AccordionItem value={nonprofit.id} className="border-b-0">
        <Card className={cn("overflow-hidden shadow-md hover:shadow-lg transition-shadow duration-300 w-full animate-in fade-in-0 zoom-in-95 data-[state=open]:border-primary data-[state=open]:shadow-primary/20", isLocked && "opacity-70 bg-secondary")}>
            <AccordionTrigger className="p-6 data-[state=open]:border-b hover:no-underline [&_svg.chevron]:data-[state=open]:rotate-180">
                <div className="flex flex-col sm:flex-row items-start gap-4 w-full">
                    <div className="flex-shrink-0">
                    {nonprofit.logoUrl ? (
                            <div className="w-[100px] h-[100px] rounded-md relative overflow-hidden border bg-border p-2 flex items-center justify-center">
                                <Image src={nonprofit.logoUrl} alt={`${nonprofit.name} logo`} fill style={{ objectFit: 'contain' }} />
                            </div>
                        ) : (
                            <div className={cn("flex items-center justify-center w-16 h-16 rounded-full font-bold text-2xl bg-secondary text-secondary-foreground border data-[state=open]:bg-accent data-[state=open]:text-accent-foreground")}>
                                {rank}
                            </div>
                        )}
                    </div>
                    <div className="flex-1 text-left">
                    <CardTitle className="text-2xl font-headline">{nonprofit.name}</CardTitle>
                    <CardDescription className="mt-1">{nonprofit.description}</CardDescription>
                    </div>
                    <div className="text-right flex-shrink-0 pt-2 sm:pt-0">
                        <div className="flex flex-col items-end">
                            <div className="flex items-center gap-2">
                                <p className="text-sm text-muted-foreground">Total Score</p>
                            </div>
                            <p className="text-5xl font-bold text-primary transition-colors">{totalScore}</p>
                        </div>
                    </div>
                     <div className="self-center md:hidden">
                        <ChevronDown className="h-5 w-5 shrink-0 transition-transform duration-200 chevron" />
                    </div>
                </div>
            </AccordionTrigger>
            <AccordionContent>
                <CardContent className="p-6 pt-0">
                    <div className="border-t pt-6 grid gap-y-8 gap-x-4">
                    {SCORING_CATEGORIES.map(({ id, title, icon: Icon }) => (
                        <div key={id} className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-4 items-center">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <Icon className="h-6 w-6 text-primary/70 shrink-0" />
                                <span className="font-medium text-base">{title}</span>
                            </div>
                            <div className="text-center font-bold w-32 md:hidden">
                                <div className="text-xl bg-muted rounded-md p-2">{scores[id] || 0}</div>
                                <div className="text-xs font-semibold uppercase text-muted-foreground mt-1 h-4">
                                    {getRatingForScore(scores[id] || 0)}
                                </div>
                            </div>
                        </div>
                        <div className="md:col-start-1 flex flex-wrap gap-2">
                            {Array.from({ length: 11 }, (_, i) => i).map(value => (
                                <Button
                                    key={value}
                                    variant={scores[id] === value ? 'default' : 'outline'}
                                    size="icon"
                                    className="h-10 w-10 rounded-full"
                                    onClick={() => handleScoreChange(id, value)}
                                    disabled={isLocked}
                                >
                                    {value}
                                </Button>
                            ))}
                        </div>
                        <div className="hidden md:block text-center font-bold w-32">
                            <div className="text-xl bg-muted rounded-md p-2">{scores[id] || 0}</div>
                            <div className="text-xs font-semibold uppercase text-muted-foreground mt-1 h-4">
                                {getRatingForScore(scores[id] || 0)}
                            </div>
                        </div>
                        </div>
                    ))}
                    </div>
                    <Separator className="my-6" />
                    <div className="space-y-2">
                    <Label htmlFor={`notes-${nonprofit.id}`} className="text-lg font-semibold">Notes</Label>
                    <Textarea 
                        id={`notes-${nonprofit.id}`}
                        placeholder="Add your notes for this nonprofit..." 
                        value={notes}
                        onChange={handleNotesChange}
                        disabled={isLocked}
                        rows={4}
                        className="text-base"
                    />
                    </div>
                </CardContent>
                {!isLocked && (
                    <CardFooter className="bg-muted/50 p-3 flex justify-end items-center gap-4">
                        {!isDirty(nonprofit.id) && <span className="text-sm text-primary flex items-center gap-1"><CheckCircle className="h-4 w-4" /> All changes saved!</span>}
                        <Button onClick={handleSave} disabled={!isDirty(nonprofit.id) || isLocked}>
                            <Save className="mr-2" />
                            Save Progress
                        </Button>
                    </CardFooter>
                )}
            </AccordionContent>
        </Card>
    </AccordionItem>
  );
}
