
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
import { BookMarked } from 'lucide-react';

export function ScoringRubricDialog() {
    const gradingScale = [
        { rating: "9 or 10", level: "Excellent", description: "Excellent coverage of key elements demonstrating relevance, capability, and success in fulfilling the criteria." },
        { rating: "7 or 8", level: "Very Good", description: "Significant and substantial inclusion of the content and details that clearly shows fulfillment of the criteria." },
        { rating: "5 or 6", level: "Good", description: "Reasonable inclusion of content and details that demonstrate fulfillment of the criteria." },
        { rating: "3 or 4", level: "Fair", description: "Some attempts to address the criteria, but insufficient content or development." },
        { rating: "1 or 2", level: "Poor", description: "Little to no evidence of considering this area in the pitch." },
    ];

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline">
          <BookMarked className="mr-2 h-4 w-4" />
          Scoring Rubric
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>10-Point Grading Scale</DialogTitle>
          <DialogDescription>
            Score each pitch component from 1-10 based on the descriptions above with 1 being the lowest and 10 being the highest.
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="max-h-[60vh] pr-4">
            <div className="space-y-4">
                {gradingScale.map(({rating, level, description}) => (
                        <div key={rating} className="flex items-start gap-4">
                        <div className="flex-shrink-0 w-48 flex flex-col justify-center items-center text-center h-full">
                            <div className="text-xl font-bold text-primary">{rating}</div>
                            <div className="text-lg font-semibold">{level}</div>
                        </div>
                        <div className="border-l-2 pl-4 text-muted-foreground flex items-center min-h-[4rem]">{description}</div>
                    </div>
                ))}
            </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
