
"use client";

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { SCORING_CATEGORIES } from '@/lib/constants';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { useAuth } from '@/hooks/use-auth';
import { ArrowRight } from 'lucide-react';


export default function WelcomeScreen() {
    const { user, loading } = useAuth();

    const gradingScale = [
        { rating: "9 or 10", level: "Excellent", description: "Excellent coverage of key elements demonstrating relevance, capability, and success in fulfilling the criteria." },
        { rating: "7 or 8", level: "Very Good", description: "Significant and substantial inclusion of the content and details that clearly shows fulfillment of the criteria." },
        { rating: "5 or 6", level: "Good", description: "Reasonable inclusion of content and details that demonstrate fulfillment of the criteria." },
        { rating: "3 or 4", level: "Fair", description: "Some attempts to address the criteria, but insufficient content or development." },
        { rating: "1 or 2", level: "Poor", description: "Little to no evidence of considering this area in the pitch." },
    ];
  
  return (
    <div className="container max-w-screen-lg mx-auto p-4 md:p-8 space-y-8">
        <div className="text-center mb-8 pt-8">
            <h1 className="text-4xl font-bold">Welcome, {user && user.displayName ? user.displayName : "Judges"}!</h1>
        </div>
        <Card>
            <CardHeader>
                <CardTitle className="text-3xl">How to Judge</CardTitle>
                <CardDescription className="text-lg">Thank you for participating and giving your valuable feedback to the cohort.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div>
                    <p className="text-muted-foreground">You will score each nonprofit on the following five categories. Please use the 10-point grading scale detailed below.</p>
                </div>

                <Accordion type="single" collapsible className="w-full">
                {SCORING_CATEGORIES.map(({ id, title, description, icon: Icon }) => (
                     <AccordionItem value={id} key={id}>
                        <AccordionTrigger className="text-lg hover:no-underline">
                             <div className="flex items-center gap-4">
                                <Icon className="h-6 w-6 text-primary" />
                                {title}
                            </div>
                        </AccordionTrigger>
                        <AccordionContent className="text-base pl-14">
                            {description}
                        </AccordionContent>
                    </AccordionItem>
                ))}
                </Accordion>
            </CardContent>
        </Card>

        <Card>
            <CardHeader>
                <CardTitle>10-Point Grading Scale</CardTitle>
                <CardDescription>Score each pitch component from 1-10 based on the descriptions above with 1 being the lowest and 10 being the highest.</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="space-y-6">
                    {gradingScale.map(({rating, level, description}) => (
                         <div key={rating} className="flex flex-col md:flex-row items-start md:items-center gap-4 md:gap-6 border-b pb-6 last:border-b-0 last:pb-0">
                            <div className="flex-shrink-0 w-full md:w-48 text-left md:text-center">
                               <div className="text-2xl font-bold text-primary">{rating}</div>
                               <div className="text-lg font-semibold">{level}</div>
                           </div>
                           <div className="text-muted-foreground pt-2 md:pt-0 md:border-l-2 md:pl-6 w-full">{description}</div>
                       </div>
                    ))}
                </div>
            </CardContent>
        </Card>
        
         <div className="text-center py-8">
            {!loading && user ? (
                <>
                    <h3 className="text-xl font-medium">You're logged in.</h3>
                    <p className="text-muted-foreground mt-2">Ready to start scoring? Head to your dashboard.</p>
                    <Button asChild className='mt-4' size="lg">
                        <Link href="/">
                            Go to Your Dashboard
                            <ArrowRight className="ml-2" />
                        </Link>
                    </Button>
                </>
            ) : (
                <>
                    <h3 className="text-xl font-medium">Ready to start?</h3>
                    <p className="text-muted-foreground mt-2">Please log in or register to begin scoring.</p>
                    <Button asChild className='mt-4' size="lg">
                        <Link href="/auth">Login / Register</Link>
                    </Button>
                </>
            )}
        </div>
    </div>
  )
}
