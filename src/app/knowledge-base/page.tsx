
'use client';

import React, {useState, useRef} from 'react';
import {Button} from '@/components/ui/button';
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from '@/components/ui/card';
import {Textarea} from '@/components/ui/textarea';
import {Loader, Sparkles, FileText, Upload, User, Shield, Briefcase} from 'lucide-react';
import {answerQuestion} from '@/ai/flows/knowledge-base-flow';
import {Label} from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
  DialogClose
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { GUIDE_CONTENT } from '@/lib/guides';


const sampleDocuments = [
    { name: "Judge's Guide", role: "Judge", icon: User, content: GUIDE_CONTENT.judge },
    { name: "Admin Dashboard Manual", role: "Admin", icon: Shield, content: GUIDE_CONTENT.admin },
    { name: "Nonprofit's Guide", role: "Nonprofit", icon: Briefcase, content: GUIDE_CONTENT.nonprofit },
];

// Simple parser to find URLs and wrap them in <a> tags
const renderWithLinks = (text: string) => {
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    return text.split('\n').map((line, index) => (
      <React.Fragment key={index}>
        {line.split(urlRegex).map((part, i) =>
          urlRegex.test(part) ? (
            <a href={part} key={i} className="text-primary underline hover:text-primary/80" target="_blank" rel="noopener noreferrer">
              {part}
            </a>
          ) : (
            part
          )
        )}
        <br />
      </React.Fragment>
    ));
};

export default function KnowledgeBasePage() {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const answerRef = useRef<HTMLDivElement>(null);

  const handleAskQuestion = async () => {
    if (!question.trim()) {
      setError('Please enter a question.');
      return;
    }
    setLoading(true);
    setError('');
    setAnswer('');
    
    try {
      const result = await answerQuestion({question});
      setAnswer(result.answer);
      setTimeout(() => {
        answerRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } catch (err) {
      console.error('Error getting answer:', err);
      setError('Failed to get an answer. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container max-w-screen-md mx-auto p-4 md:p-8 space-y-8">
      <Card>
        <CardHeader>
          <CardTitle className="text-3xl flex items-center gap-2">
            <Sparkles className="text-primary" />
            AI Assistant
          </CardTitle>
          <CardDescription className="text-lg">
            Have a question about the scoring rubric or app functionality? Ask our AI assistant.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="question-input" className="text-base">
              Your Question
            </Label>
            <Textarea
              id="question-input"
              placeholder="e.g., How do I finalize my scores?"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              rows={3}
              disabled={loading}
            />
          </div>
          <Button onClick={handleAskQuestion} disabled={loading}>
            {loading && !answer ? (
              <>
                <Loader className="mr-2 animate-spin" />
                Getting Answer...
              </>
            ) : (
              'Ask Question'
            )}
          </Button>

          {error && <p className="text-destructive text-center">{error}</p>}

          {(answer || loading) && (
            <div ref={answerRef} className="space-y-4 pt-4 border-t">
                 <h3 className="text-xl font-semibold">Answer</h3>
                {loading && !answer ? (
                     <div className="flex items-center justify-center gap-2 h-24">
                        <Loader className="animate-spin" />
                        <p>Generating answer...</p>
                    </div>
                ) : (
                    <div className="whitespace-pre-wrap p-4 bg-muted rounded-lg text-muted-foreground">
                        {answer}
                    </div>
                )}
            </div>
          )}
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader>
            <div>
                <CardTitle className="text-3xl flex items-center gap-2">
                    <FileText className="text-primary" />
                    User Guides
                </CardTitle>
                <CardDescription className="text-lg">
                    Find detailed user guides and documentation for each role.
                </CardDescription>
            </div>
        </CardHeader>
        <CardContent>
            <div className="space-y-4">
                {sampleDocuments.map((doc, index) => (
                    <Dialog key={doc.name}>
                        <div className="flex items-center justify-between">
                           <div className="flex items-center gap-4">
                                <doc.icon className="h-6 w-6 text-muted-foreground" />
                                <div className="flex flex-col">
                                    <span className="font-medium">{doc.name}</span>
                                    <span className="text-sm text-muted-foreground">{doc.role} Guide</span>
                                </div>
                           </div>
                            <DialogTrigger asChild>
                               <Button variant="outline">
                                   View
                               </Button>
                            </DialogTrigger>
                        </div>
                         {index < sampleDocuments.length - 1 && <Separator />}
                        <DialogContent className="sm:max-w-3xl">
                            <DialogHeader>
                                <DialogTitle className="text-2xl">{doc.name}</DialogTitle>
                                <DialogDescription>{doc.role} Guide</DialogDescription>
                            </DialogHeader>
                            <ScrollArea className="max-h-[70vh] p-4 border rounded-md">
                                <div className="text-sm text-muted-foreground font-sans">
                                    {renderWithLinks(doc.content)}
                                </div>
                            </ScrollArea>
                            <DialogClose asChild>
                                <Button type="button">Close</Button>
                            </DialogClose>
                        </DialogContent>
                    </Dialog>
                ))}
            </div>
        </CardContent>
      </Card>

    </div>
  );
}
