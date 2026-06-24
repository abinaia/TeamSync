'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import Link from 'next/link';
import apiClient from '@/lib/api-client';
import { useAuthStore } from '@/lib/auth-store';

const registerSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  name: z.string().min(2, 'Name must be at least 2 characters'),
});

type RegisterFormData = z.infer<typeof registerSchema>;

export function RegisterForm() {
  const router = useRouter();
  const { setUser, setError } = useAuthStore();
  const [isLoading, setIsLoading] = useState(false);
  const [generalError, setGeneralError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (data: RegisterFormData) => {
    setIsLoading(true);
    setGeneralError(null);

    try {
      const response = await apiClient.post('/auth/register', data);

      setUser(response.data.user);
      router.push('/dashboard');
    } catch (error: any) {
      const message = error.response?.data?.message || 'Registration failed';
      setGeneralError(message);
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-transparent px-4 py-10">
      <div className="pointer-events-none absolute left-0 top-10 h-72 w-72 -translate-x-1/3 rounded-full bg-primary/20 blur-3xl" />
      <div className="pointer-events-none absolute right-0 bottom-16 h-64 w-64 translate-x-1/2 rounded-full bg-success/20 blur-3xl" />

      <div className="relative z-10 w-full max-w-md rounded-card border border-neutral-200 bg-white/95 p-8 shadow-soft backdrop-blur-sm">
        <div className="mb-6">
          <span className="inline-flex rounded-full bg-primary/10 px-3 py-1 text-sm font-semibold text-primary">
            TeamSync
          </span>
          <h1 className="mt-5 text-h1 font-bold text-neutral-900">Create Account</h1>
          <p className="mt-2 text-body text-neutral-600">Sign up to keep team work flowing smoothly.</p>
        </div>

        {generalError && (
          <div className="mb-4 rounded-card bg-danger/10 px-4 py-3 text-danger text-sm">
            {generalError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-2">Full Name</label>
            <input
              {...register('name')}
              type="text"
              className={`form-input ${errors.name ? 'border-danger bg-danger/5' : ''}`}
              placeholder="John Doe"
            />
            {errors.name && (
              <p className="mt-2 text-caption text-danger">{errors.name.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-2">Email</label>
            <input
              {...register('email')}
              type="email"
              className={`form-input ${errors.email ? 'border-danger bg-danger/5' : ''}`}
              placeholder="name@example.com"
            />
            {errors.email && (
              <p className="mt-2 text-caption text-danger">{errors.email.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-2">Password</label>
            <input
              {...register('password')}
              type="password"
              className={`form-input ${errors.password ? 'border-danger bg-danger/5' : ''}`}
              placeholder="••••••••"
            />
            {errors.password && (
              <p className="mt-2 text-caption text-danger">{errors.password.message}</p>
            )}
          </div>

          <button type="submit" disabled={isLoading} className="form-button w-full">
            {isLoading ? 'Creating account...' : 'Sign Up'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-neutral-600">
          Already have an account?{' '}
          <Link href="/login" className="text-primary font-medium hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
