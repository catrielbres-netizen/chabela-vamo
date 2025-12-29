
'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  createUserWithEmailAndPassword,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  ConfirmationResult,
} from 'firebase/auth';
import { auth } from '@/firebase/config';
import { createUserDoc } from '@/lib/user';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import Link from 'next/link';
import { getDocs, collection, query, where, limit } from 'firebase/firestore';
import { db } from '@/firebase/config';


// Schemas for each step
const phoneSchema = z.object({
  phone: z.string().min(10, 'Ingresá un número de 10 dígitos.'),
});

const otpSchema = z.object({
  otp: z.string().length(6, 'El código debe tener 6 caracteres.'),
});

const accountSchema = z
  .object({
    email: z.string().email('Ingresá un email válido.'),
    password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres.'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Las contraseñas no coinciden.',
    path: ['confirmPassword'],
  });

type Step = 'phone' | 'otp' | 'account';

export default function RegisterPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<Step>('phone');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);

  // Memoize reCAPTCHA setup
  const setupRecaptcha = useCallback(() => {
    if (typeof window === 'undefined' || window.recaptchaVerifier) return;
    
    // Ensure the container is empty before creating a new verifier
    const recaptchaContainer = document.getElementById('recaptcha-container');
    if (recaptchaContainer) {
        recaptchaContainer.innerHTML = '';
    }

    window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
      size: 'invisible',
      callback: () => {
        // reCAPTCHA solved, allow signInWithPhoneNumber.
      },
      'expired-callback': () => {
        // Reset reCAPTCHA
        window.recaptchaVerifier?.clear();
        setupRecaptcha();
      }
    });
  }, []);

  useEffect(() => {
    setupRecaptcha();
  }, [setupRecaptcha]);

  // Form hooks
  const phoneForm = useForm<z.infer<typeof phoneSchema>>({
    resolver: zodResolver(phoneSchema),
    defaultValues: { phone: '' },
  });

  const otpForm = useForm<z.infer<typeof otpSchema>>({
    resolver: zodResolver(otpSchema),
    defaultValues: { otp: '' },
  });

  const accountForm = useForm<z.infer<typeof accountSchema>>({
    resolver: zodResolver(accountSchema),
    defaultValues: { email: '', password: '', confirmPassword: '' },
  });

  const checkPhoneNumberExists = async (phone: string) => {
    const usersRef = collection(db, 'users');
    const q = query(usersRef, where('telefono', '==', phone), limit(1));
    const snapshot = await getDocs(q);
    return !snapshot.empty;
  };

  // --- Step 1: Phone submission ---
  const onPhoneSubmit = async (values: z.infer<typeof phoneSchema>) => {
    if (!window.recaptchaVerifier) return;
    setError(null);
    setLoading(true);

    const formattedPhone = `+549${values.phone}`;
    
    try {
      const phoneExists = await checkPhoneNumberExists(formattedPhone);
      if (phoneExists) {
        setError('Este número de teléfono ya está registrado. Por favor, iniciá sesión.');
        setLoading(false);
        return;
      }
      
      setPhoneNumber(formattedPhone);

      // We sign out any previous anonymous user from OTP to avoid conflicts
      if (auth.currentUser && auth.currentUser.isAnonymous) {
        await auth.signOut();
      }
      const confirmation = await signInWithPhoneNumber(auth, formattedPhone, window.recaptchaVerifier);
      setConfirmationResult(confirmation);
      setStep('otp');
      toast({
        title: 'Código enviado',
        description: `Te enviamos un código de verificación a ${formattedPhone}.`,
      });
    } catch (err: any) {
      console.error('Error enviando SMS:', err);
      setError('No se pudo enviar el SMS. Verificá el número e intentá de nuevo.');
      // Reset reCAPTCHA on error
      if (window.recaptchaVerifier) {
        window.recaptchaVerifier.clear();
      }
      setupRecaptcha();
    } finally {
      setLoading(false);
    }
  };

  // --- Step 2: OTP verification ---
  const onOtpSubmit = async (values: z.infer<typeof otpSchema>) => {
    if (!confirmationResult) return;
    setError(null);
    setLoading(true);

    try {
      await confirmationResult.confirm(values.otp);
      // User is now signed in via phone. Now they need to set their email/password.
      setStep('account');
      toast({
        title: '¡Teléfono verificado!',
        description: 'Ahora, creá tu cuenta.',
      });
    } catch (err: any) => {
      console.error('Error al verificar el código:', err);
      setError('El código es incorrecto o ha expirado. Intentá de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  // --- Step 3: Account (email/password) creation ---
  const onAccountSubmit = async (values: z.infer<typeof accountSchema>) => {
    setError(null);
    setLoading(true);

    try {
      // Create user with email and password
      const userCredential = await createUserWithEmailAndPassword(auth, values.email, values.password);
      const user = userCredential.user;

      // Create the user document in Firestore with all the info
      await createUserDoc(user.uid, values.email, phoneNumber, 'passenger');

      toast({
        title: '¡Cuenta creada!',
        description: 'Ya casi estás. Solo necesitamos unos datos más.',
      });

      router.replace('/dashboard/complete-profile');
    } catch (err: any) {
      console.error('Error en la creación de cuenta:', err);
      if (err.code === 'auth/email-already-in-use') {
        setError('Este email ya está en uso. Probá con otro.');
      } else {
        setError('Ocurrió un error inesperado. Por favor, intentá de nuevo.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen -m-6 bg-muted/40">
        <Card className="w-full max-w-sm">
        <div id="recaptcha-container"></div>
        <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
            <Icons.logo className="w-12 h-12 text-primary" />
            </div>
            <CardTitle className="text-3xl font-headline">
            {step === 'phone' && 'Creá tu Cuenta en VamO'}
            {step === 'otp' && 'Verificá tu Teléfono'}
            {step === 'account' && 'Finalizá tu Registro'}
            </CardTitle>
            <CardDescription>
            {step === 'phone' && 'Empezá verificando tu número de celular.'}
            {step === 'otp' && `Te enviamos un código a ${phoneNumber}.`}
            {step === 'account' &&
                '¡Teléfono verificado! Ahora creá tu contraseña y agregá tu email.'}
            </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
            {error && <p className="text-sm text-center font-medium text-destructive">{error}</p>}

            {step === 'phone' && (
            <Form {...phoneForm}>
                <form onSubmit={phoneForm.handleSubmit(onPhoneSubmit)} className="space-y-4">
                <FormField
                    control={phoneForm.control}
                    name="phone"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Celular (sin 0 y sin 15)</FormLabel>
                        <FormControl>
                        <div className="flex items-center">
                            <span className="border border-r-0 rounded-l-md px-3 py-2 bg-muted text-muted-foreground text-sm">
                            +54 9
                            </span>
                            <Input
                            type="tel"
                            placeholder="1123456789"
                            {...field}
                            className="rounded-l-none"
                            disabled={loading}
                            autoFocus
                            />
                        </div>
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                <Button type="submit" className="w-full font-bold" disabled={loading}>
                    {loading ? <Loader2 className="animate-spin" /> : 'Enviar Código SMS'}
                </Button>
                </form>
            </Form>
            )}

            {step === 'otp' && (
            <Form {...otpForm}>
                <form onSubmit={otpForm.handleSubmit(onOtpSubmit)} className="space-y-4">
                <FormField
                    control={otpForm.control}
                    name="otp"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Código de Verificación</FormLabel>
                        <FormControl>
                        <Input
                            type="tel"
                            {...field}
                            disabled={loading}
                            autoFocus
                            maxLength={6}
                            placeholder="------"
                            className="text-center tracking-[1em]"
                        />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                <Button type="submit" className="w-full font-bold" disabled={loading}>
                    {loading ? <Loader2 className="animate-spin" /> : 'Verificar y Continuar'}
                </Button>
                </form>
            </Form>
            )}

            {step === 'account' && (
            <Form {...accountForm}>
                <form onSubmit={accountForm.handleSubmit(onAccountSubmit)} className="space-y-4">
                <FormField
                    control={accountForm.control}
                    name="email"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Email</FormLabel>
                        <FormControl>
                        <Input type="email" {...field} disabled={loading} autoFocus />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                <FormField
                    control={accountForm.control}
                    name="password"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Crear Contraseña</FormLabel>
                        <FormControl>
                        <Input type="password" {...field} disabled={loading} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                <FormField
                    control={accountForm.control}
                    name="confirmPassword"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Confirmar Contraseña</FormLabel>
                        <FormControl>
                        <Input type="password" {...field} disabled={loading} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                <Button type="submit" className="w-full font-bold" disabled={loading}>
                    {loading ? <Loader2 className="animate-spin" /> : 'Finalizar y Crear Cuenta'}
                </Button>
                </form>
            </Form>
            )}
        </CardContent>
        <CardFooter className="flex flex-col gap-4">
             <Button variant="link" size="sm" className="w-full" onClick={() => setStep('phone')} disabled={loading || step === 'phone'}>
                {step !== 'phone' && 'Volver a ingresar número'}
            </Button>
            <p className="text-xs text-muted-foreground">
                ¿Ya tenés cuenta?{' '}
                <Link href="/login" className="font-bold text-primary hover:underline">
                    Ingresá acá
                </Link>
            </p>
        </CardFooter>
        </Card>
    </div>
  );
}

declare global {
  interface Window {
    recaptchaVerifier?: RecaptchaVerifier;
  }
}
