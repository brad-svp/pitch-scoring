
"use client";

import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useSettingsStore } from '@/hooks/use-settings-store';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose
} from '@/components/ui/dialog';
import { auth } from '@/lib/firebase';
import { useScorecardStore } from '@/hooks/use-scorecard-store';


function ForgotPasswordDialog() {
  const { sendPasswordReset } = useAuth();
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [open, setOpen] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);
    setLoading(true);
    try {
      await sendPasswordReset(email);
      setSuccess(true);
      toast({ title: "Password Reset Email Sent", description: "Please check your inbox." });
    } catch (err: any) {
      setError(err.message || 'Failed to send password reset email.');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenChange = (isOpen: boolean) => {
    setOpen(isOpen);
    if (!isOpen) {
        // Reset state on close
        setEmail('');
        setError(null);
        setSuccess(false);
        setLoading(false);
    }
  }

  return (
     <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
         <Button variant="link" className="px-0 h-auto text-sm">Forgot Password?</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Forgot Password</DialogTitle>
          <DialogDescription>
            Enter your email address and we'll send you a link to reset your password.
          </DialogDescription>
        </DialogHeader>
        {success ? (
             <div className="py-4 text-center">
                 <p className="text-green-600">A password reset link has been sent to your email address.</p>
             </div>
        ) : (
            <form onSubmit={handleSubmit} className="space-y-4 py-4">
                 {error && (
                    <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Error</AlertTitle>
                    <AlertDescription>{error}</AlertDescription>
                    </Alert>
                )}
                <div className="space-y-2">
                    <Label htmlFor="reset-email">Email Address</Label>
                    <Input id="reset-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required disabled={loading}/>
                </div>
                 <DialogFooter>
                    <DialogClose asChild>
                        <Button type="button" variant="outline" disabled={loading}>Cancel</Button>
                    </DialogClose>
                    <Button type="submit" disabled={loading}>
                        {loading ? 'Sending...' : 'Send Reset Link'}
                    </Button>
                </DialogFooter>
            </form>
        )}
      </DialogContent>
    </Dialog>
  )
}

function LoginForm() {
  const { login } = useAuth();
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(email, password);
      // Redirection is now handled in the useAuth hook
    } catch (err: any) {
      if (err.code === 'auth/invalid-credential' || err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password') {
        setError('Invalid email or password. Please try again.');
      } else {
        setError(err.message || 'Failed to log in.');
      }
    } finally {
        setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Login Failed</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </div>
      <div className="space-y-2">
        <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <ForgotPasswordDialog />
        </div>
        <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
      </div>
      <Button type="submit" className="w-full" disabled={loading}>{loading ? 'Logging in...' : 'Login'}</Button>
    </form>
  );
}

function RegisterForm() {
    const { register, login } = useAuth();
    const { nonprofits, loadInitialNonprofits } = useSettingsStore();
    const { toast } = useToast();
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [password, setPassword] = useState('');
    const [role, setRole] = useState<'judge' | 'np' | ''>('');
    const [nonprofitId, setNonprofitId] = useState<string | ''>('');
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [activeTab, setActiveTab] = useState('login');

    useEffect(() => {
        const unsubscribe = loadInitialNonprofits();
        return () => unsubscribe();
    }, [loadInitialNonprofits]);

    const sortedNonprofits = useMemo(() => {
        return [...nonprofits].sort((a, b) => a.name.localeCompare(b.name));
    }, [nonprofits]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        if (!role) {
            setError("Please select a role.");
            return;
        }

        if (role === 'np' && !nonprofitId) {
            setError("Please select your nonprofit.");
            return;
        }

        if (password.length < 6) {
            setError("Password must be at least 6 characters long.");
            return;
        }
        
        setLoading(true);
        try {
            const additionalData: { name: string; phone: string; role: 'judge' | 'np'; nonprofitId?: string; } = { 
                name, 
                phone, 
                role, 
                nonprofitId: role === 'np' ? nonprofitId : undefined,
            };
            await register(email, password, additionalData);
            await login(email, password); // Log the user in to trigger redirection
        } catch (err: any) {
            if (err.code === 'auth/email-already-in-use') {
                 setError("An account with this email already exists. Please log in or use the 'Forgot Password?' link.");
            } else {
                setError(err.message || 'Failed to register.');
            }
        } finally {
            setLoading(false);
        }
    };
    
    return (
        <form onSubmit={handleSubmit} className="space-y-4">
             {error && (
                <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Error</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
                </Alert>
            )}
            <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <Input id="name" type="text" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
             <div className="space-y-2">
                <Label htmlFor="email-reg">Email</Label>
                <Input id="email-reg" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="space-y-2">
                <Label htmlFor="phone">Phone Number</Label>
                <Input id="phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required />
            </div>
            <div className="space-y-2">
                <Label htmlFor="password-reg">Password</Label>
                <Input id="password-reg" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
             <div className="space-y-2">
                <Label htmlFor="role">My role is:</Label>
                 <Select value={role} onValueChange={(value: 'judge' | 'np') => setRole(value)}>
                    <SelectTrigger id="role" className="w-full">
                        <SelectValue placeholder="Select a role" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="judge">Judge</SelectItem>
                        <SelectItem value="np">Nonprofit</SelectItem>
                    </SelectContent>
                </Select>
            </div>
            {role === 'np' && (
                 <div className="space-y-2 animate-in fade-in-0">
                    <Label htmlFor="nonprofit">Your Nonprofit</Label>
                    <Select value={nonprofitId} onValueChange={setNonprofitId}>
                        <SelectTrigger id="nonprofit" className="w-full">
                            <SelectValue placeholder="Select a Nonprofit" />
                        </SelectTrigger>
                        <SelectContent>
                             {sortedNonprofits.map(np => (
                                <SelectItem key={np.id} value={np.id}>{np.name}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            )}
            <Button type="submit" className="w-full" disabled={loading}>{loading ? 'Registering...' : 'Create Account'}</Button>
        </form>
    );
}

export default function AuthPage() {
    return (
        <div className="container max-w-screen-sm mx-auto p-4 md:p-8 flex flex-col items-center justify-center min-h-[calc(100vh-10rem)]">
            <Tabs defaultValue="login" className="w-[400px]">
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="login">Login</TabsTrigger>
                    <TabsTrigger value="register">Register</TabsTrigger>
                </TabsList>
                <TabsContent value="login">
                    <Card>
                    <CardHeader>
                        <CardTitle>Welcome Back</CardTitle>
                        <CardDescription>Enter your credentials to access your scorecard.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <LoginForm />
                    </CardContent>
                    </Card>
                </TabsContent>
                <TabsContent value="register">
                    <Card>
                    <CardHeader>
                        <CardTitle>Create an Account</CardTitle>
                        <CardDescription>Fill out the form to register as a new judge or nonprofit.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <RegisterForm />
                    </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    );
}
