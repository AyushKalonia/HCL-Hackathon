import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, Eye, EyeOff, Shield, Sparkles, UserCheck } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { useAuth } from '../../app/AuthContext';
import { Alert, Button, Card, CardContent, CardHeader, CardTitle, Input } from '../../components/ui';

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export function LoginPage() {
  const { login, demoLogin } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');
  const [demoLoadingRole, setDemoLoadingRole] = useState(null);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    mode: 'onTouched',
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const redirectByRole = (role) => {
    if (role === 'admin' || role === 'reviewer') {
      navigate('/admin/dashboard', { replace: true });
    } else {
      navigate('/student/dashboard', { replace: true });
    }
  };

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const user = await login(values);
      redirectByRole(user.role);
    } catch (err) {
      setServerError(err.message || 'Sign in failed. Please check your credentials.');
    }
  };

  const handleDemoLogin = async (role) => {
    setServerError('');
    setDemoLoadingRole(role);
    try {
      const user = await demoLogin(role);
      redirectByRole(user.role);
    } catch (err) {
      setServerError(err.message || 'Demo login failed.');
    } finally {
      setDemoLoadingRole(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="text-center">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Sign in to EduVector</h1>
        <p className="mt-1 text-sm text-slate-500">
          Track your application, upload documents, and resolve verification items.
        </p>
      </div>

      {serverError && (
        <Alert variant="error" title="Sign in failed">
          {serverError}
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Account Sign In</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <Input
              label="Email address"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              error={errors.email?.message}
              {...register('email')}
            />
            <div className="relative">
              <Input
                label="Password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password"
                error={errors.password?.message}
                {...register('password')}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-[30px] text-slate-400 hover:text-slate-600"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <Button type="submit" loading={isSubmitting} className="w-full">
              Sign in
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <p className="mt-4 text-center text-sm text-slate-600">
            New applicant?{' '}
            <Link to="/auth/register" className="font-medium text-blue-600 hover:underline">
              Create student account
            </Link>
          </p>
        </CardContent>
      </Card>

      <Card className="border-blue-200 bg-blue-50/40">
        <CardContent className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-blue-700">
            <Sparkles className="h-3.5 w-3.5" />
            1-Click Demo Access (Synthetic Data)
          </div>
          <div className="grid gap-2.5">
            <Button
              variant="primary"
              loading={demoLoadingRole === 'student'}
              disabled={Boolean(demoLoadingRole)}
              onClick={() => handleDemoLogin('student')}
              className="w-full justify-start"
            >
              <UserCheck className="h-4 w-4 shrink-0" />
              Demo Login as Student (Aarav Sharma)
            </Button>
            <Button
              variant="outline"
              loading={demoLoadingRole === 'admin'}
              disabled={Boolean(demoLoadingRole)}
              onClick={() => handleDemoLogin('admin')}
              className="w-full justify-start bg-white"
            >
              <Shield className="h-4 w-4 shrink-0" />
              Demo Login as Admin / Reviewer
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
