

"use client";

import { useState, useEffect, useRef, forwardRef, useMemo } from 'react';
import { useScorecardStore, useJudgesStore, useResults } from '@/hooks/use-scorecard-store';
import { useSettingsStore } from '@/hooks/use-settings-store';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from '@/components/ui/dialog';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { PlusCircle, Edit, Trash2, Lock, Unlock, UserCog, Settings, ArrowDownAZ, CalendarIcon, Clock, EyeOff, ListOrdered, ArrowUp, ArrowDown, BarChart3, Users, Edit2, Shield, AlertTriangle, Download, Eye, Timer } from 'lucide-react';
import type { Nonprofit, AppUser } from '@/types';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { SCORING_CATEGORIES } from '@/lib/constants';
import { useAuth } from '@/hooks/use-auth';
import { useRouter } from 'next/navigation';
import { collection, doc, getDocs, setDoc, query, updateDoc, where, deleteDoc, writeBatch } from 'firebase/firestore';
import { db, storage } from '@/lib/firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import React from 'react';
import Image from 'next/image';
import { Switch } from '@/components/ui/switch';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { format, parseISO, setHours, setMinutes } from 'date-fns';
import { Separator } from '@/components/ui/separator';

const NAV_ITEMS = [
    { id: 'results', label: 'Results', icon: BarChart3 },
    { id: 'timing-penalties', label: 'Timing & Penalties', icon: Timer },
    { id: 'access-window', label: 'Access Window', icon: Clock },
    { id: 'display-settings', label: 'Display Settings', icon: Settings },
    { id: 'nonprofit-management', label: 'Nonprofit Management', icon: Shield },
    { id: 'user-management', label: 'User Management', icon: Users },
    { id: 'scorecards', label: 'Judge Scorecards', icon: Edit2 },
    { id: 'danger-zone', label: 'Danger Zone', icon: AlertTriangle },
];

function AdminNav({ activeSection, setActiveSection }: { activeSection: string, setActiveSection: (section: string) => void }) {
    const handleClick = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
        e.preventDefault();
        setActiveSection(id);
        document.getElementById(id)?.scrollIntoView({
            behavior: 'smooth'
        });
    };
    return (
        <div className="w-56">
            <nav className="sticky top-40 space-y-1">
                {NAV_ITEMS.map((item) => (
                    <a
                        key={item.id}
                        href={`#${item.id}`}
                        onClick={(e) => handleClick(e, item.id)}
                        className={cn(
                            "group flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                            activeSection === item.id
                                ? 'bg-primary text-primary-foreground'
                                : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                        )}
                    >
                        <item.icon className="h-5 w-5" />
                        <span>{item.label}</span>
                    </a>
                ))}
            </nav>
        </div>
    );
}

function AccessWindowSettings({ id }: { id: string }) {
    const { settings, setFeedbackAccessWindow, settingsLoaded } = useSettingsStore();
    const [isSaving, setIsSaving] = useState(false);
    const { toast } = useToast();

    const [startDate, setStartDate] = useState<Date | undefined>(
        settings.feedbackAccessStartDate ? parseISO(settings.feedbackAccessStartDate) : undefined
    );
    const [startTime, setStartTime] = useState<string>(
        settings.feedbackAccessStartDate ? format(parseISO(settings.feedbackAccessStartDate), 'HH:mm') : '00:00'
    );
    const [endDate, setEndDate] = useState<Date | undefined>(
        settings.feedbackAccessEndDate ? parseISO(settings.feedbackAccessEndDate) : undefined
    );
    const [endTime, setEndTime] = useState<string>(
        settings.feedbackAccessEndDate ? format(parseISO(settings.feedbackAccessEndDate), 'HH:mm') : '23:59'
    );

    useEffect(() => {
        setStartDate(settings.feedbackAccessStartDate ? parseISO(settings.feedbackAccessStartDate) : undefined);
        setStartTime(settings.feedbackAccessStartDate ? format(parseISO(settings.feedbackAccessStartDate), 'HH:mm') : '00:00');
        setEndDate(settings.feedbackAccessEndDate ? parseISO(settings.feedbackAccessEndDate) : undefined);
        setEndTime(settings.feedbackAccessEndDate ? format(parseISO(settings.feedbackAccessEndDate), 'HH:mm') : '23:59');
    }, [settings.feedbackAccessStartDate, settings.feedbackAccessEndDate]);

    const handleSave = async () => {
        setIsSaving(true);
        try {
            let finalStartDate: Date | undefined = startDate;
            if (finalStartDate) {
                const [hours, minutes] = startTime.split(':').map(Number);
                finalStartDate = setMinutes(setHours(finalStartDate, hours), minutes);
            }

            let finalEndDate: Date | undefined = endDate;
            if (finalEndDate) {
                const [hours, minutes] = endTime.split(':').map(Number);
                finalEndDate = setMinutes(setHours(finalEndDate, hours), minutes);
            }

            await setFeedbackAccessWindow(finalStartDate, finalEndDate);
            toast({
                title: "Success",
                description: "Feedback access window has been updated."
            });
        } catch (error) {
            toast({
                title: "Error",
                description: "Failed to update access window.",
                variant: "destructive",
            });
        } finally {
            setIsSaving(false);
        }
    };
    
    if (!settingsLoaded) {
        return (
            <Card id={id}>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Clock /> Nonprofit Access Window</CardTitle>
                    <CardDescription>Control when nonprofit users can view their feedback.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Skeleton className="h-24 w-full" />
                </CardContent>
            </Card>
        )
    }

    return (
        <Card id={id}>
            <CardHeader>
                 <CardTitle className="flex items-center gap-2"><Clock /> Nonprofit Access Window</CardTitle>
                <CardDescription>Control when nonprofit users can view their feedback. Leave dates blank for open access.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label>Feedback Available From</Label>
                        <div className="flex gap-2">
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button
                                    variant={"outline"}
                                    className={cn(
                                        "w-full justify-start text-left font-normal",
                                        !startDate && "text-muted-foreground"
                                    )}
                                    >
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {startDate ? format(startDate, "PPP") : <span>Pick a date</span>}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0">
                                    <Calendar
                                    mode="single"
                                    selected={startDate}
                                    onSelect={setStartDate}
                                    initialFocus
                                    />
                                </PopoverContent>
                            </Popover>
                            <Input 
                                type="time" 
                                value={startTime} 
                                onChange={e => setStartTime(e.target.value)}
                                className="w-[120px]"
                            />
                        </div>
                    </div>
                     <div className="space-y-2">
                        <Label>Feedback Available Until</Label>
                        <div className="flex gap-2">
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button
                                    variant={"outline"}
                                    className={cn(
                                        "w-full justify-start text-left font-normal",
                                        !endDate && "text-muted-foreground"
                                    )}
                                    >
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {endDate ? format(endDate, "PPP") : <span>Pick a date</span>}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0">
                                    <Calendar
                                    mode="single"
                                    selected={endDate}
                                    onSelect={setEndDate}
                                    initialFocus
                                    />
                                </PopoverContent>
                            </Popover>
                             <Input 
                                type="time" 
                                value={endTime} 
                                onChange={e => setEndTime(e.target.value)}
                                className="w-[120px]"
                            />
                        </div>
                    </div>
                </div>
                <div className="flex justify-end">
                    <Button onClick={handleSave} disabled={isSaving}>
                        {isSaving ? "Saving..." : "Save Access Window"}
                    </Button>
                </div>
            </CardContent>
        </Card>
    )
}

function TimingPenalties({ id }: { id: string }) {
    const { nonprofits, nonprofitsLoaded, settings, updateNonprofit } = useSettingsStore();
    const { toast } = useToast();

    const [editStates, setEditStates] = useState<Record<string, boolean>>({});
    const [timeInputs, setTimeInputs] = useState<Record<string, { minutes: string; seconds: string }>>({});
    const [penaltyInputs, setPenaltyInputs] = useState<Record<string, string>>({});
    
    useEffect(() => {
        if (nonprofitsLoaded) {
            const initialTimes: Record<string, { minutes: string; seconds: string }> = {};
            const initialPenalties: Record<string, string> = {};
            nonprofits.forEach(np => {
                const totalSeconds = np.presentationTime || 0;
                initialTimes[np.id] = {
                    minutes: Math.floor(totalSeconds / 60).toString(),
                    seconds: (totalSeconds % 60).toString().padStart(2, '0'),
                };
                initialPenalties[np.id] = (np.penaltyPoints || 0).toString();
            });
            setTimeInputs(initialTimes);
            setPenaltyInputs(initialPenalties);
        }
    }, [nonprofits, nonprofitsLoaded]);


    const sortedNonprofits = useMemo(() => {
        if (!nonprofitsLoaded) return [];
        let sorted = [...nonprofits];
        if (settings.order === 'alpha' || !settings.manualOrder || settings.manualOrder.length === 0) {
            sorted.sort((a,b) => a.name.localeCompare(b.name));
        } else { // manual order
            const orderMap = new Map(settings.manualOrder.map((id, index) => [id, index]));
            sorted.sort((a, b) => {
                const indexA = orderMap.get(a.id) ?? Infinity;
                const indexB = orderMap.get(b.id) ?? Infinity;
                if (indexA === Infinity && indexB === Infinity) {
                    return a.name.localeCompare(b.name); // fallback for new items
                }
                return indexA - indexB;
            });
        }
        return sorted;
    }, [nonprofits, nonprofitsLoaded, settings]);

    const handleTimeChange = (id: string, part: 'minutes' | 'seconds', value: string) => {
        setTimeInputs(prev => ({ ...prev, [id]: { ...prev[id], [part]: value } }));
    };

    const handlePenaltyChange = (id: string, value: string) => {
        setPenaltyInputs(prev => ({ ...prev, [id]: value }));
    };

    const handleSave = async (id: string, name: string) => {
        const time = timeInputs[id];
        const penalty = penaltyInputs[id];
        const minutes = parseInt(time.minutes, 10) || 0;
        const seconds = parseInt(time.seconds, 10) || 0;
        const totalSeconds = (minutes * 60) + seconds;
        const penaltyPoints = parseFloat(penalty) || 0;

        try {
            await updateNonprofit(id, { presentationTime: totalSeconds, penaltyPoints });
            toast({ title: "Saved", description: `Timing and penalties for ${name} have been updated.` });
            setEditStates(prev => ({ ...prev, [id]: false }));
        } catch (error) {
            toast({ title: "Error", description: "Failed to save data.", variant: "destructive" });
        }
    };

    const formatTime = (totalSeconds: number | undefined) => {
        if (totalSeconds === undefined) return '0:00';
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;
        return `${minutes}:${seconds.toString().padStart(2, '0')}`;
    };

    return (
        <Card id={id}>
            <CardHeader>
                <CardTitle className="flex items-center gap-2"><Timer /> Timing &amp; Penalties</CardTitle>
                <CardDescription>Enter presentation times and apply penalties for going over.</CardDescription>
            </CardHeader>
            <CardContent>
                 <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Nonprofit</TableHead>
                            <TableHead className="w-[180px]">Time (mm:ss)</TableHead>
                            <TableHead className="w-[180px]">Penalty (Points)</TableHead>
                            <TableHead className="text-right w-[120px]">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                     <TableBody>
                        {!nonprofitsLoaded && (
                            Array.from({ length: 3 }).map((_, i) => (
                                <TableRow key={i}>
                                    <TableCell><Skeleton className="h-5 w-3/4" /></TableCell>
                                    <TableCell><Skeleton className="h-10 w-full" /></TableCell>
                                    <TableCell><Skeleton className="h-10 w-full" /></TableCell>
                                    <TableCell><Skeleton className="h-10 w-20 float-right" /></TableCell>
                                </TableRow>
                            ))
                        )}
                        {nonprofitsLoaded && sortedNonprofits.map((np) => {
                            const isEditing = editStates[np.id] || np.presentationTime === undefined;
                            const totalSeconds = (parseInt(timeInputs[np.id]?.minutes || '0') * 60) + parseInt(timeInputs[np.id]?.seconds || '0');

                            return (
                                <TableRow key={np.id}>
                                    <TableCell className="font-medium">{np.name}</TableCell>
                                    <TableCell>
                                        {isEditing ? (
                                            <div className="flex items-center gap-1">
                                                <Input
                                                    type="number"
                                                    min="0"
                                                    value={timeInputs[np.id]?.minutes || ''}
                                                    onChange={(e) => handleTimeChange(np.id, 'minutes', e.target.value)}
                                                    className="w-16"
                                                    placeholder="mm"
                                                />
                                                <span>:</span>
                                                <Input
                                                    type="number"
                                                    min="0"
                                                    max="59"
                                                    value={timeInputs[np.id]?.seconds || ''}
                                                    onChange={(e) => handleTimeChange(np.id, 'seconds', e.target.value)}
                                                    className="w-16"
                                                    placeholder="ss"
                                                />
                                            </div>
                                        ) : (
                                            <span className={cn(
                                                "font-mono text-lg",
                                                (np.presentationTime || 0) > 180 && "text-destructive font-bold"
                                            )}>
                                                {formatTime(np.presentationTime)}
                                            </span>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <Input
                                            type="number"
                                            step="0.1"
                                            min="0"
                                            value={penaltyInputs[np.id] || ''}
                                            onChange={(e) => handlePenaltyChange(np.id, e.target.value)}
                                            className="w-24"
                                            placeholder="0.0"
                                            disabled={!isEditing}
                                        />
                                    </TableCell>
                                    <TableCell className="text-right">
                                        {isEditing ? (
                                             <Button onClick={() => handleSave(np.id, np.name)}>Save</Button>
                                        ) : (
                                            <Button variant="outline" onClick={() => setEditStates(prev => ({...prev, [np.id]: true}))}>Edit</Button>
                                        )}
                                    </TableCell>
                                </TableRow>
                            );
                        })}
                     </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
}

function DisplaySettings({ id }: { id: string }) {
    const { settings, setOrderPreference, setHideScoresPreference, settingsLoaded } = useSettingsStore();

    const handleOrderToggle = async (isManual: boolean) => {
        const order = isManual ? 'manual' : 'alpha';
        await setOrderPreference(order);
    };
    
    const handleHideScoresToggle = async (hide: boolean) => {
        await setHideScoresPreference(hide);
    };


    if (!settingsLoaded) {
        return (
            <Card id={id}>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Settings /> Display Settings</CardTitle>
                    <CardDescription>Manage how nonprofits are displayed across the app.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Skeleton className="h-24 w-full" />
                </CardContent>
            </Card>
        )
    }

    return (
        <Card id={id}>
            <CardHeader>
                 <CardTitle className="flex items-center gap-2"><Settings /> Display Settings</CardTitle>
                <CardDescription>Manage how nonprofits are displayed and what data is visible.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-4">
                        {settings.order === 'manual' ? <ListOrdered className="h-6 w-6" /> : <ArrowDownAZ className="h-6 w-6" />}
                        <div>
                            <Label htmlFor="order-toggle" className="font-semibold text-base">Nonprofit Order</Label>
                             <p className="text-sm text-muted-foreground">
                                Current order: <span className="font-medium text-primary">{settings.order === 'alpha' ? 'Alphabetical' : 'Manual'}</span>
                            </p>
                        </div>
                    </div>
                     <Switch
                        id="order-toggle"
                        checked={settings.order === 'manual'}
                        onCheckedChange={handleOrderToggle}
                     />
                </div>
                <p className="text-xs text-muted-foreground mt-2 px-1">Changes will apply to the judge scorecard and admin views.</p>
                <Separator />
                <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-4">
                        <EyeOff className="h-6 w-6" />
                        <div>
                            <Label htmlFor="hide-scores-toggle" className="font-semibold text-base">Hide Scores on Feedback Page</Label>
                             <p className="text-sm text-muted-foreground">
                                Currently: {settings.hideScoresInFeedback ? 'Scores are Hidden' : 'Scores are Visible'}
                            </p>
                        </div>
                    </div>
                     <Switch
                        id="hide-scores-toggle"
                        checked={!!settings.hideScoresInFeedback}
                        onCheckedChange={handleHideScoresToggle}
                     />
                </div>
                 <p className="text-xs text-muted-foreground mt-2 px-1">This only affects the view for Nonprofit users.</p>
            </CardContent>
        </Card>
    )
}

function NonprofitManagement({ id }: { id: string }) {
    const { removeNonprofit } = useScorecardStore();
    const { nonprofits, nonprofitsLoaded, settings, moveNonprofitUp, moveNonprofitDown } = useSettingsStore();
    const { toast } = useToast();
    const router = useRouter();

    const sortedNonprofits = useMemo(() => {
        if (!nonprofitsLoaded) return [];
        let sorted = [...nonprofits];
        if (settings.order === 'alpha' || !settings.manualOrder || settings.manualOrder.length === 0) {
            sorted.sort((a,b) => a.name.localeCompare(b.name));
        } else { // manual order
            const orderMap = new Map(settings.manualOrder.map((id, index) => [id, index]));
            sorted.sort((a, b) => {
                const indexA = orderMap.get(a.id) ?? Infinity;
                const indexB = orderMap.get(b.id) ?? Infinity;
                if (indexA === Infinity && indexB === Infinity) {
                    return a.name.localeCompare(b.name); // fallback for new items
                }
                return indexA - indexB;
            });
        }
        return sorted;
    }, [nonprofits, nonprofitsLoaded, settings]);

    const handleDelete = async (nonprofit: Omit<Nonprofit, 'scorecardEntry'>) => {
        await removeNonprofit(nonprofit.id);
        toast({ title: "Nonprofit Deleted", description: `${nonprofit.name} has been removed.`, variant: 'destructive' });
    };

    return (
        <Card id={id}>
            <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                    <CardTitle className="flex items-center gap-2"><Shield /> Nonprofit Management</CardTitle>
                    <CardDescription>Add, edit, or remove nonprofits from the scorecard.</CardDescription>
                </div>
                <NonprofitDialog>
                    <Button>
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Add Nonprofit
                    </Button>
                </NonprofitDialog>
            </CardHeader>
            <CardContent>
                <div className="border rounded-md">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                {settings.order === 'manual' && <TableHead className="w-[100px]">Order</TableHead>}
                                <TableHead className="w-[250px]">Name</TableHead>
                                <TableHead>Description</TableHead>
                                <TableHead className="text-right w-[160px]">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {!nonprofitsLoaded && (
                                Array.from({ length: 3 }).map((_, i) => (
                                    <TableRow key={i}>
                                         {settings.order === 'manual' && <TableCell><Skeleton className="h-8 w-20" /></TableCell>}
                                        <TableCell><Skeleton className="h-5 w-3-4" /></TableCell>
                                        <TableCell><Skeleton className="h-5 w-full" /></TableCell>
                                        <TableCell><Skeleton className="h-8 w-28 float-right" /></TableCell>
                                    </TableRow>
                                ))
                            )}
                            {nonprofitsLoaded && sortedNonprofits.length > 0 && sortedNonprofits.map((nonprofit, index) => (
                                <TableRow key={nonprofit.id}>
                                     {settings.order === 'manual' && (
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => moveNonprofitUp(nonprofit.id)}
                                                    disabled={index === 0}
                                                >
                                                    <ArrowUp className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => moveNonprofitDown(nonprofit.id)}
                                                    disabled={index === sortedNonprofits.length - 1}
                                                >
                                                    <ArrowDown className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        </TableCell>
                                    )}
                                    <TableCell className="font-medium">{nonprofit.name}</TableCell>
                                    <TableCell>{nonprofit.description}</TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex justify-end gap-2">
                                            <Button variant="ghost" size="icon" onClick={() => router.push(`/feedback?nonprofitId=${nonprofit.id}`)}>
                                                <Eye className="h-4 w-4" />
                                                <span className="sr-only">View as Nonprofit</span>
                                            </Button>
                                            <NonprofitDialog nonprofit={nonprofit}>
                                                <Button variant="ghost" size="icon">
                                                    <Edit className="h-4 w-4" />
                                                    <span className="sr-only">Edit</span>
                                                </Button>
                                            </NonprofitDialog>
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button variant="ghost" size="icon">
                                                        <Trash2 className="h-4 w-4 text-destructive" />
                                                        <span className="sr-only">Delete</span>
                                                    </Button>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent>
                                                    <AlertDialogHeader>
                                                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                        <AlertDialogDescription>
                                                            This action cannot be undone. This will permanently delete {nonprofit.name} and all associated scores.
                                                        </AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                        <AlertDialogAction onClick={() => handleDelete(nonprofit)}>Delete</AlertDialogAction>
                                                    </AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
                {nonprofitsLoaded && sortedNonprofits.length === 0 && <p className="text-center p-8 text-muted-foreground">No nonprofits to display. Add one to get started.</p>}
            </CardContent>
        </Card>
    );
}

function UserManagement({ id }: { id: string }) {
    const [users, setUsers] = useState<AppUser[]>([]);
    const [loading, setLoading] = useState(true);
    const [roleFilter, setRoleFilter] = useState('all');
    const { user: currentUser } = useAuth();
    const { nonprofits } = useSettingsStore();
    const { toast } = useToast();

    const sortedNonprofits = useMemo(() => {
        return [...nonprofits].sort((a, b) => a.name.localeCompare(b.name));
    }, [nonprofits]);

    const filteredAndSortedUsers = useMemo(() => {
        const sorted = [...users].sort((a, b) => (a.name || '').localeCompare(b.name || ''));
        if (roleFilter === 'all') {
            return sorted;
        }
        return sorted.filter(user => user.role === roleFilter);
    }, [users, roleFilter]);

    useEffect(() => {
        async function fetchUsers() {
            setLoading(true);
            try {
                const usersCollection = collection(db, 'users');
                const usersSnapshot = await getDocs(usersCollection);
                const usersData = usersSnapshot.docs.map(doc => ({
                    uid: doc.id,
                    ...doc.data()
                })).sort((a: any, b: any) => (a.name || '').localeCompare(b.name || '')) as AppUser[];
                setUsers(usersData);
            } catch (error) {
                console.error("Error fetching users from Firestore:", error);
                setUsers([]);
                 toast({
                    title: "Error",
                    description: "Failed to fetch users from Firestore.",
                    variant: "destructive",
                });
            } finally {
                setLoading(false);
            }
        }
        fetchUsers();
    }, [toast]);

    const handleRoleChange = async (uid: string, role: AppUser['role']) => {
        try {
            await updateDoc(doc(db, "users", uid), { role });
            setUsers(prevUsers => prevUsers.map(u => u.uid === uid ? { ...u, role } : u));
            const userToUpdate = users.find(u => u.uid === uid);
            toast({
                title: "Success",
                description: `${userToUpdate?.name || 'User'}'s role has been updated to ${role}.`
            });
        } catch (error) {
             toast({
                title: "Error",
                description: "Failed to update user role.",
                variant: "destructive",
            });
        }
    };

    const handleNonprofitChange = async (uid: string, nonprofitId: string) => {
        const updateData: { nonprofitId?: string } = {};
        if (nonprofitId === 'none') {
            updateData.nonprofitId = '';
        } else {
            updateData.nonprofitId = nonprofitId;
        }

        try {
            await updateDoc(doc(db, "users", uid), { nonprofitId: updateData.nonprofitId });
            setUsers(prevUsers => prevUsers.map(u => u.uid === uid ? { ...u, nonprofitId: updateData.nonprofitId } : u));
            
            const userToUpdate = users.find(u => u.uid === uid);
            if (nonprofitId === 'none') {
                 toast({
                    title: "Success",
                    description: `${userToUpdate?.name || 'User'}'s nonprofit association has been removed.`
                });
            } else {
                const nonprofit = nonprofits.find(np => np.id === nonprofitId);
                toast({
                    title: "Success",
                    description: `${userToUpdate?.name || 'User'} has been associated with ${nonprofit?.name}.`
                });
            }
        } catch (error) {
            toast({
                title: "Error",
                description: "Failed to update nonprofit association.",
                variant: "destructive",
            });
        }
    };

    const handleDeleteUser = async (uid: string) => {
        const userToDelete = users.find(u => u.uid === uid);
        if (!userToDelete) return;
        
        try {
            const batch = writeBatch(db);

            const userDocRef = doc(db, 'users', uid);
            batch.delete(userDocRef);

            const scorecardDocRef = doc(db, 'scorecards', uid);
            batch.delete(scorecardDocRef);

            await batch.commit();

            setUsers(prevUsers => prevUsers.filter(u => u.uid !== uid));
            toast({
                title: "User Deleted",
                description: `${userToDelete.name} has been permanently deleted from the database.`,
            });
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.message || "Failed to delete user data from the database.",
                variant: "destructive",
            });
        }
    }

    return (
        <Card id={id}>
            <CardHeader>
                 <CardTitle className="flex items-center gap-2"><UserCog /> User Management</CardTitle>
                <CardDescription>Manage user roles and permissions. Deleting a user only removes them from the application database, not from Firebase Authentication.</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-4">
                    <div className="flex items-center gap-2">
                        <Label htmlFor="role-filter">Filter by role:</Label>
                        <Select value={roleFilter} onValueChange={setRoleFilter}>
                            <SelectTrigger id="role-filter" className="w-[180px]">
                                <SelectValue placeholder="Select a role" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Users</SelectItem>
                                <SelectItem value="admin">Admin</SelectItem>
                                <SelectItem value="judge">Judge</SelectItem>
                                <SelectItem value="np">Nonprofit</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                     <p className="text-sm text-muted-foreground">
                        Showing {filteredAndSortedUsers.length} of {users.length} users.
                    </p>
                </div>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Name</TableHead>
                            <TableHead>Email</TableHead>
                            <TableHead>Role</TableHead>
                            <TableHead>Associated Nonprofit</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                             Array.from({ length: 3 }).map((_, i) => (
                                <TableRow key={i}>
                                    <TableCell><Skeleton className="h-5 w-3/4" /></TableCell>
                                    <TableCell><Skeleton className="h-5 w-full" /></TableCell>
                                    <TableCell><Skeleton className="h-10 w-28" /></TableCell>
                                    <TableCell><Skeleton className="h-10 w-36" /></TableCell>
                                    <TableCell><Skeleton className="h-10 w-20 float-right" /></TableCell>
                                </TableRow>
                            ))
                        ) : filteredAndSortedUsers.length > 0 ? (
                            filteredAndSortedUsers.map((user) => (
                                <TableRow key={user.uid}>
                                    <TableCell className="font-medium align-middle">{user.name}</TableCell>
                                    <TableCell className="align-middle">{user.email}</TableCell>
                                    <TableCell className="align-middle">
                                        <Select
                                            value={user.role}
                                            onValueChange={(value: AppUser['role']) => handleRoleChange(user.uid, value)}
                                            disabled={user.uid === currentUser?.uid}
                                        >
                                            <SelectTrigger className="w-[120px]">
                                                <SelectValue placeholder="Select role" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="judge">Judge</SelectItem>
                                                <SelectItem value="admin">Admin</SelectItem>
                                                <SelectItem value="np">Nonprofit</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </TableCell>
                                    <TableCell className="align-middle">
                                         <Select
                                            value={user.nonprofitId || 'none'}
                                            onValueChange={(value) => handleNonprofitChange(user.uid, value)}
                                        >
                                            <SelectTrigger className="w-[180px]">
                                                <SelectValue placeholder="Select Nonprofit..." />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="none">None</SelectItem>
                                                {sortedNonprofits.map(np => (
                                                    <SelectItem key={np.id} value={np.id}>{np.name}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </TableCell>
                                    <TableCell className="text-right align-middle">
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button 
                                                    variant="destructive" 
                                                    size="icon"
                                                    disabled={user.uid === currentUser?.uid}
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                    <span className="sr-only">Delete User</span>
                                                </Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent>
                                                <AlertDialogHeader>
                                                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                <AlertDialogDescription>
                                                    This action cannot be undone. This will permanently delete the database records for <span className="font-bold">{user.name}</span>. It will not remove their authentication record.
                                                </AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                <AlertDialogAction onClick={async () => await handleDeleteUser(user.uid)}>Delete from Database</AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    </TableCell>
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={5} className="p-8 text-center text-muted-foreground">
                                    No users found for the selected filter.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
}

function NonprofitForm({ nonprofit, onSave, onFinished }: { nonprofit?: Omit<Nonprofit, 'scorecardEntry'>, onSave: (data: {name: string, description: string }, logoFile?: File) => Promise<void>, onFinished: () => void }) {
    const [name, setName] = useState(nonprofit?.name || '');
    const [description, setDescription] = useState(nonprofit?.description || '');
    const [logoFile, setLogoFile] = useState<File>();
    const [preview, setPreview] = useState<string | undefined>(nonprofit?.logoUrl || undefined);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (nonprofit?.logoUrl) {
            setPreview(nonprofit.logoUrl);
        }
    }, [nonprofit?.logoUrl]);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setLogoFile(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setPreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!name || !description || isSaving) return;
        
        setIsSaving(true);
        try {
            await onSave({ name, description }, logoFile);
            onFinished();
        } catch (error) {
            console.error("Failed to save nonprofit:", error);
        } finally {
             setIsSaving(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="name" className="text-right">Name</Label>
                <Input id="name" value={name} onChange={(e) => setName(e.target.value)} className="col-span-3" required disabled={isSaving} />
            </div>
            <div className="grid grid-cols-4 items-start gap-4">
                <Label htmlFor="description" className="text-right pt-2">Description</Label>
                <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} className="col-span-3" required disabled={isSaving}/>
            </div>
            <div className="grid grid-cols-4 items-start gap-4">
                <Label htmlFor="logo" className="text-right pt-2">Logo</Label>
                <div className="col-span-3 space-y-4">
                    <Input id="logo" type="file" accept="image/*" onChange={handleFileChange} disabled={isSaving} />
                    {preview && (
                        <div className="w-[100px] h-[100px] rounded-md relative overflow-hidden border bg-border p-8">
                            <Image src={preview} alt="Logo preview" fill objectFit="contain" />
                        </div>
                    )}
                </div>
            </div>
             <DialogFooter>
                 <DialogClose asChild>
                    <Button type="button" variant="outline" disabled={isSaving}>Cancel</Button>
                </DialogClose>
                <Button type="submit" disabled={isSaving}>
                    {isSaving ? 'Saving...' : 'Save changes'}
                </Button>
            </DialogFooter>
        </form>
    );
};


function NonprofitDialog({ nonprofit, children }: { nonprofit?: Omit<Nonprofit, 'scorecardEntry'>, children: React.ReactNode }) {
  const { addNonprofit, updateNonprofit } = useSettingsStore();
  const [open, setOpen] = useState(false);
  const { toast } = useToast();

  const handleSave = async (data: { name: string, description: string }, logoFile?: File) => {
    const isEditing = !!nonprofit;
    const nonprofitId = isEditing ? nonprofit.id : doc(collection(db, 'nonprofits')).id;
    let finalLogoUrl = isEditing ? nonprofit.logoUrl : null;
    
    if (logoFile) {
      try {
        const storageRef = ref(storage, `nonprofit-logos/${nonprofitId}/${logoFile.name}`);
        const uploadResult = await uploadBytes(storageRef, logoFile);
        finalLogoUrl = await getDownloadURL(uploadResult.ref);
      } catch (error) {
        console.error("Error uploading logo:", error);
        toast({ title: "Error Uploading Logo", description: "Failed to upload logo. Please try again.", variant: "destructive" });
        throw error;
      }
    }
    
    const finalData = { ...data, logoUrl: finalLogoUrl };

    try {
      if (isEditing) {
        await updateNonprofit(nonprofitId, finalData);
        toast({ title: "Nonprofit Updated", description: `${finalData.name} has been updated.` });
      } else {
        await addNonprofit(nonprofitId, finalData);
        toast({ title: "Nonprofit Added", description: `${finalData.name} has been added.` });
      }
    } catch (error) {
      console.error("Error saving nonprofit to Firestore:", error)
      toast({ title: "Error Saving Data", description: "Could not save nonprofit data to the database.", variant: "destructive" });
      throw error;
    }
  };
  
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{nonprofit ? 'Edit Nonprofit' : 'Add Nonprofit'}</DialogTitle>
          <DialogDescription>
            {nonprofit ? 'Make changes to the nonprofit here.' : 'Add a new nonprofit to the list.'} Click save when you're done.
          </DialogDescription>
        </DialogHeader>
        <NonprofitForm nonprofit={nonprofit} onSave={handleSave} onFinished={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}


function AdminScoreboard({ id }: { id: string }) {
    const { allJudgesScores, toggleSubmitted, loadAllJudgesAndScores, deleteScorecard } = useJudgesStore();
    const { nonprofits } = useSettingsStore();
    const [loading, setLoading] = useState(true);
    const { toast } = useToast();
    const router = useRouter();

    useEffect(() => {
        loadAllJudgesAndScores().finally(() => setLoading(false));
    }, [loadAllJudgesAndScores]);

    const handleDelete = async (judgeId: string, judgeName: string) => {
        try {
            await deleteScorecard(judgeId);
            toast({ title: "Scorecard Deleted", description: `The scorecard for ${judgeName} has been deleted.` });
        } catch (error) {
            console.error("Error deleting scorecard:", error);
            toast({ title: "Error", description: "Could not delete scorecard.", variant: "destructive" });
        }
    }

    const handleExportAllData = () => {
        if (!allJudgesScores || !nonprofits) return;

        const headers = [
            "Judge Name",
            "Nonprofit Name",
            ...SCORING_CATEGORIES.map(c => c.title),
            "Total Score",
            "Notes"
        ];
        
        let csvRows: string[] = [];

        allJudgesScores.forEach(({ judge, scorecard }) => {
            if (scorecard) {
                nonprofits.forEach(np => {
                    const scorecardEntry = scorecard.scores?.[np.id];
                    if (scorecardEntry) {
                        const totalScore = Object.values(scorecardEntry.scores).reduce((sum, score) => sum + score, 0);
                        const rowData = [
                            `"${judge.name?.replace(/"/g, '""') || ''}"`,
                            `"${np.name.replace(/"/g, '""')}"`,
                            ...SCORING_CATEGORIES.map(c => scorecardEntry.scores[c.id] || 0),
                            totalScore,
                            `"${scorecardEntry.notes?.replace(/"/g, '""') || ''}"`
                        ];
                        csvRows.push(rowData.join(','));
                    }
                });
            }
        });

        const csvContent = [headers.join(','), ...csvRows].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        if (link.href) {
            URL.revokeObjectURL(link.href);
        }
        link.href = URL.createObjectURL(blob);
        link.download = `scorecard-data-${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        toast({ title: "Export Started", description: "Your CSV file is downloading." });
    };

    if (loading) {
        return (
            <Card id={id}>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Edit2 /> Judge Scorecards</CardTitle>
                    <CardDescription>View individual scorecards and manage submission status.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Skeleton className="h-48 w-full" />
                </CardContent>
            </Card>
        )
    }

    if (!allJudgesScores || allJudgesScores.length === 0) {
        return (
             <Card id={id}>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Edit2 /> Judge Scorecards</CardTitle>
                    <CardDescription>View individual scorecards and manage submission status.</CardDescription>
                </CardHeader>
                <CardContent>
                     <p className="text-center p-8 text-muted-foreground col-span-full">No judges have scored yet.</p>
                </CardContent>
             </Card>
        );
    }
    
    return (
        <Card id={id}>
            <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                    <CardTitle className="flex items-center gap-2"><Edit2 /> Judge Scorecards</CardTitle>
                    <CardDescription>View individual scorecards and manage submission status.</CardDescription>
                </div>
                 <Button onClick={handleExportAllData} variant="outline" disabled={!allJudgesScores || allJudgesScores.length === 0}>
                    <Download className="mr-2" />
                    Download All Data as CSV
                </Button>
            </CardHeader>
            <CardContent>
                <Accordion type="multiple" className="space-y-6">
                {allJudgesScores.map(({ judge, scorecard }) => {
                    const sortedNonprofits = [...nonprofits].sort((a, b) => a.name.localeCompare(b.name));
                    
                    const scoredNonprofits = sortedNonprofits.map(np => {
                        const scorecardEntry = scorecard?.scores ? scorecard.scores[np.id] : null;
                        const scores = scorecardEntry?.scores;
                        const notes = scorecardEntry?.notes;
                        const totalScore = scores ? Object.values(scores).reduce((sum, score) => sum + score, 0) : 0;
                        return { ...np, scores: scores || {}, totalScore, notes };
                    });

                    return (
                        <AccordionItem value={judge.uid} key={judge.uid}>
                             <Card className="bg-muted/50">
                                <div className="flex flex-row items-center justify-between w-full p-6">
                                    <AccordionTrigger className="p-0 hover:no-underline flex-1">
                                            <div>
                                                <CardTitle className="text-xl text-left">{judge.name}'s Scorecard</CardTitle>
                                                <CardDescription className="text-left">
                                                    {!scorecard && "No scores submitted yet."}
                                                    {scorecard && scorecard.isSubmitted && "Scores have been submitted and are locked."}
                                                    {scorecard && !scorecard.isSubmitted && "Scores are pending submission."}
                                                </CardDescription>
                                            </div>
                                    </AccordionTrigger>
                                    <div className="flex gap-2 ml-4">
                                        <Button variant="outline" onClick={(e) => { e.stopPropagation(); router.push(`/admin/scorecard/${judge.uid}`); }}>
                                            <Edit className="mr-2" /> {scorecard ? 'Edit' : 'Create'} Scorecard
                                        </Button>
                                        {scorecard && (
                                            <>
                                                <Button variant="outline" onClick={(e) => { e.stopPropagation(); toggleSubmitted(judge.uid, !scorecard?.isSubmitted); }}>
                                                    {scorecard?.isSubmitted ? <><Unlock className="mr-2" /> Unlock</> : <><Lock className="mr-2" /> Lock</>}
                                                </Button>
                                                 <AlertDialog>
                                                    <AlertDialogTrigger asChild>
                                                        <Button variant="destructive" size="icon" onClick={(e) => e.stopPropagation()}>
                                                            <Trash2 />
                                                        </Button>
                                                    </AlertDialogTrigger>
                                                    <AlertDialogContent>
                                                        <AlertDialogHeader>
                                                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                        <AlertDialogDescription>
                                                            This action cannot be undone. This will permanently delete the scorecard for {judge.name}.
                                                        </AlertDialogDescription>
                                                        </AlertDialogHeader>
                                                        <AlertDialogFooter>
                                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                        <AlertDialogAction onClick={() => handleDelete(judge.uid, judge.name)}>Delete</AlertDialogAction>
                                                        </AlertDialogFooter>
                                                    </AlertDialogContent>
                                                </AlertDialog>
                                            </>
                                        )}
                                    </div>
                                </div>
                                {scorecard && (
                                    <AccordionContent>
                                        <CardContent>
                                            <Table>
                                                <TableHeader>
                                                    <TableRow>
                                                        <TableHead>Nonprofit</TableHead>
                                                        {SCORING_CATEGORIES.map(c => <TableHead key={c.id} className="text-center">{c.title}</TableHead>)}
                                                        <TableHead className="text-center">Total</TableHead>
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                    {scoredNonprofits.map(np => (
                                                        <React.Fragment key={np.id}>
                                                            <TableRow>
                                                                <TableCell className="font-medium">{np.name}</TableCell>
                                                                {SCORING_CATEGORIES.map(c => <TableCell key={c.id} className="text-center">{np.scores[c.id] || '-'}</TableCell>)}
                                                                <TableCell className="font-bold text-center">{np.totalScore > 0 ? np.totalScore : '-'}</TableCell>
                                                            </TableRow>
                                                            {np.notes && (
                                                                <TableRow key={`${np.id}-notes`} className="bg-background/30">
                                                                    <TableCell colSpan={1} className="text-right font-semibold text-muted-foreground pr-4 align-top">Notes</TableCell>
                                                                    <TableCell colSpan={SCORING_CATEGORIES.length + 1} className="text-muted-foreground italic">
                                                                    {np.notes}
                                                                    </TableCell>
                                                                </TableRow>
                                                            )}
                                                        </React.Fragment>
                                                    ))}
                                                </TableBody>
                                            </Table>
                                        </CardContent>
                                    </AccordionContent>
                                )}
                             </Card>
                        </AccordionItem>
                    )
                })}
                </Accordion>
            </CardContent>
        </Card>
    )
}

function ResultsDashboard({ id }: { id: string }) {
    const { results, submittedJudgesCount } = useResults();
    const [showAll, setShowAll] = useState(false);
    const router = useRouter();
    
    const displayedResults = showAll ? results : results.slice(0, 5);

    const formatTime = (totalSeconds: number | undefined) => {
        if (totalSeconds === undefined || totalSeconds === 0) return null;
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;
        return `${minutes}:${seconds.toString().padStart(2, '0')}`;
    };

    if (submittedJudgesCount === 0) {
        return (
             <Card id={id}>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><BarChart3 /> Results</CardTitle>
                    <CardDescription>Aggregated scores from all submitted judges.</CardDescription>
                </CardHeader>
                <CardContent>
                    <p className="text-center p-8 text-muted-foreground">No judges have submitted their scores yet.</p>
                </CardContent>
             </Card>
        );
    }
    
    return (
        <Card id={id}>
            <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                    <CardTitle className="flex items-center gap-2"><BarChart3 /> Results</CardTitle>
                    <CardDescription>Aggregated scores from {submittedJudgesCount} submitted judge(s). The top {showAll ? results.length : 5} are shown.</CardDescription>
                </div>
                {results.length > 5 && (
                    <Button variant="outline" onClick={() => setShowAll(!showAll)}>
                        {showAll ? 'Show Top 5' : 'Show All'}
                    </Button>
                )}
            </CardHeader>
            <CardContent>
                 <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead className="w-12">Rank</TableHead>
                            <TableHead>Nonprofit</TableHead>
                            <TableHead className="text-center">Time</TableHead>
                            <TableHead className="text-right">Avg Score</TableHead>
                            <TableHead className="text-right">Penalty</TableHead>
                            <TableHead className="text-right">Adjusted Score</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {displayedResults.map((np, index) => (
                             <TableRow 
                                key={np.id} 
                                className={`cursor-pointer ${index < 3 ? 'bg-accent/20' : ''}`}
                                onClick={() => router.push(`/admin/nonprofit/${np.id}`)}
                             >
                                <TableCell>
                                    <div className="flex items-center justify-center font-bold text-lg h-8 w-8 rounded-full bg-primary text-primary-foreground">
                                        {index + 1}
                                    </div>
                                </TableCell>
                                <TableCell className="font-medium">{np.name}</TableCell>
                                <TableCell className={cn("text-center font-mono", (np.presentationTime || 0) > 180 && "text-destructive font-bold")}>
                                    {formatTime(np.presentationTime) || '-'}
                                </TableCell>
                                <TableCell className="text-right font-medium">{np.averageScore.toFixed(3)}</TableCell>
                                <TableCell className={cn("text-right font-medium", (np.penaltyPoints || 0) > 0 && "text-destructive")}>
                                    -{(np.penaltyPoints || 0).toFixed(1)}
                                </TableCell>
                                <TableCell className="text-right font-bold text-xl">{np.adjustedScore.toFixed(3)}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
}

function ResetScoresDialog() {
    const [open, setOpen] = useState(false);
    const [confirmationText, setConfirmationText] = useState("");
    const [isResetting, setIsResetting] = useState(false);
    const { resetAllScores } = useJudgesStore();
    const { toast } = useToast();

    const handleReset = async () => {
        setIsResetting(true);
        try {
            await resetAllScores();
            toast({
                title: "Scores Reset Successfully",
                description: "All scorecards have been reset to zero and unlocked.",
            });
            setOpen(false);
        } catch (error) {
            console.error("Error resetting scores:", error);
            toast({
                title: "Error",
                description: "Failed to reset scores. Please try again.",
                variant: "destructive",
            });
        } finally {
            setIsResetting(false);
            setConfirmationText("");
        }
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="destructive">Reset All Scores</Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Are you absolutely sure?</DialogTitle>
                    <DialogDescription>
                        This action cannot be undone. This will permanently reset all scores and notes for every judge to zero and unlock all scorecards.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <Label htmlFor="confirmation">To confirm, type "RESET" in the box below.</Label>
                    <Input
                        id="confirmation"
                        value={confirmationText}
                        onChange={(e) => setConfirmationText(e.target.value)}
                        autoComplete="off"
                        disabled={isResetting}
                    />
                </div>
                <DialogFooter>
                    <DialogClose asChild>
                         <Button variant="outline" disabled={isResetting}>Cancel</Button>
                    </DialogClose>
                    <Button
                        variant="destructive"
                        onClick={handleReset}
                        disabled={confirmationText !== 'RESET' || isResetting}
                    >
                        {isResetting ? "Resetting..." : "Reset All Scores"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

function DangerZone({ id }: { id: string }) {
    return (
        <Card id={id} className="border-destructive">
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-destructive"><AlertTriangle /> Danger Zone</CardTitle>
                <CardDescription>
                    These are high-risk actions that can result in permanent data loss. Proceed with extreme caution.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <div className="flex items-center justify-between p-4 bg-destructive/10 rounded-lg">
                    <div>
                        <h3 className="font-semibold text-destructive">Reset All Scores</h3>
                        <p className="text-sm text-destructive/80 mt-1">This will erase all scores and notes from every judge and unlock all scorecards.</p>
                    </div>
                    <ResetScoresDialog />
                </div>
            </CardContent>
        </Card>
    );
}


export default function AdminPage() {
    const { user, loading } = useAuth();
    const router = useRouter();
    const { nonprofitsLoaded, loadInitialNonprofits } = useSettingsStore();
    const { loadAllJudgesAndScores } = useJudgesStore();
    const [activeSection, setActiveSection] = useState('results');
    const observer = useRef<IntersectionObserver | null>(null);

    useEffect(() => {
        const unsubscribe = loadInitialNonprofits();
        return () => unsubscribe();
    }, [loadInitialNonprofits]);

    useEffect(() => {
        if (nonprofitsLoaded) {
            loadAllJudgesAndScores();
        }
    }, [nonprofitsLoaded, loadAllJudgesAndScores]);

    useEffect(() => {
        if (!loading && user?.role !== 'admin') {
            router.push('/');
        }
    }, [user, loading, router])

    useEffect(() => {
        const sections = NAV_ITEMS.map(({ id }) => document.getElementById(id)).filter(Boolean);
        if (sections.length === 0 || !nonprofitsLoaded) return;

        observer.current = new IntersectionObserver(
            (entries) => {
                const visibleEntries = entries.filter((e) => e.isIntersecting);

                if (visibleEntries.length > 0) {
                     const topEntry = visibleEntries.reduce((prev, current) => {
                        return prev.boundingClientRect.top < current.boundingClientRect.top ? prev : current;
                    });
            
                    if (topEntry?.target.id && activeSection !== topEntry.target.id) {
                         setActiveSection(topEntry.target.id);
                    }
                }
            },
            {
                root: null, // relative to document viewport
                rootMargin: '0px 0px -50% 0px',
                threshold: 0,
            }
        );

        sections.forEach((section) => {
            if (section) observer.current?.observe(section);
        });

        return () => {
            sections.forEach((section) => {
                if (section) observer.current?.unobserve(section);
            });
        };
    }, [nonprofitsLoaded, activeSection]);

    if (loading || !user || user.role !== 'admin' || !nonprofitsLoaded) {
        return (
            <div className="flex items-center justify-center h-screen">
                <p>Loading Admin...</p>
            </div>
        )
    }

    return (
        <div className="container max-w-screen-xl mx-auto p-4 md:p-8">
            <div className="flex gap-12">
                <AdminNav activeSection={activeSection} setActiveSection={setActiveSection} />
                <main className="flex-1 space-y-8">
                    <ResultsDashboard id="results" />
                    <TimingPenalties id="timing-penalties" />
                    <AccessWindowSettings id="access-window" />
                    <DisplaySettings id="display-settings" />
                    <NonprofitManagement id="nonprofit-management" />
                    <UserManagement id="user-management" />
                    <AdminScoreboard id="scorecards" />
                    <DangerZone id="danger-zone" />
                </main>
            </div>
        </div>
    );
}
