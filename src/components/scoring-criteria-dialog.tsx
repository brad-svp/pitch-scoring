
"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { SCORING_CATEGORIES, RUBRIC_URL } from '@/lib/constants';
import Link from 'next/link';
import { ExternalLink, BookOpen } from 'lucide-react';

export function ScoringCriteriaDialog() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline">
          <BookOpen className="mr-2 h-4 w-4" />
          Scoring Criteria
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Scoring Criteria</DialogTitle>
          <DialogDescription>
            Use this as a guide for what to look for in each category. For full details, see the official rubric document.
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="max-h-[60vh] pr-4">
          <div className="space-y-4">
            {SCORING_CATEGORIES.map((category, index) => (
              <div key={category.id}>
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 pt-1">
                    <category.icon className="h-8 w-8 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg">{category.title}</h3>
                    <p className="text-muted-foreground">{category.description}</p>
                  </div>
                </div>
                {index < SCORING_CATEGORIES.length - 1 && <Separator className="my-4" />}
              </div>
            ))}
          </div>
        </ScrollArea>
        <div className="mt-4 flex justify-end">
            <Button asChild variant="link">
                <Link href={RUBRIC_URL} target="_blank" rel="noopener noreferrer">
                    View Full Rubric Document
                    <ExternalLink className="ml-2 h-4 w-4" />
                </Link>
            </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
