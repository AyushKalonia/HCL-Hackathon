import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, Eye, EyeOff, GraduationCap, Shield, Sparkles, UserCheck } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { useAuth } from '../../app/AuthContext';
import { Alert, Button, Card, CardContent, CardHeader, CardTitle, Input } from '../../components/ui';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export function LoginPage() {
  const { login, demoLogin, logout } = useAuth();
  const navigate = useNavigate();
  const [portalMode, setPortalMode] = useState('student'); // 'student' | 'admin'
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
      if (portalMode === 'admin' && user.role !== 'admin' && user.role !== 'reviewer') {
        await logout();
        setServerError('This account is a student account. Switch to Student Sign In to continue.');
        return;
      }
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

  const isAdminMode = portalMode === 'admin';

  return (
    <div className="space-y-5">
      <div className="text-center">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Sign in to EduVector</h1>
        <p className="mt-1 text-sm text-slate-500">
          {isAdminMode
            ? 'Admissions staff & reviewer verification console.'
            : 'Track your application, upload documents, and resolve verification items.'}
        </p>
      </div>

      {/* Portal Mode Switcher */}
      <div className="grid grid-cols-2 rounded-xl border border-slate-200 bg-slate-100 p-1">
        <button
          type="button"
          onClick={() => {
            setPortalMode('student');
            setServerError('');
          }}
          className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition-all ${
            !isAdminMode
              ? 'bg-white text-blue-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <GraduationCap className="h-4 w-4" />
          Student Portal
        </button>
        <button
          type="button"
          onClick={() => {
            setPortalMode('admin');
            setServerError('');
          }}
          className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition-all ${
            isAdminMode
              ? 'bg-slate-900 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Shield className="h-4 w-4" />
          Admin / Reviewer
        </button>
      </div>

      {serverError && (
        <Alert variant="error" title="Sign in failed">
          {serverError}
        </Alert>
      )}

      <Card className={isAdminMode ? 'border-slate-300' : ''}>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>{isAdminMode ? 'Admin / Reviewer Sign In' : 'Student Sign In'}</CardTitle>
          {isAdminMode && (
            <span className="rounded-full bg-slate-900 px-2.5 py-0.5 text-[11px] font-semibold text-white">
              Staff Access
            </span>
          )}
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <Input
              label={isAdminMode ? 'Staff email address' : 'Email address'}
              type="email"
              autoComplete="email"
              placeholder={isAdminMode ? 'reviewer@demo.eduvector.in' : 'you@example.com'}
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
            <Button
              type="submit"
              loading={isSubmitting}
              className={`w-full ${isAdminMode ? 'bg-slate-900 hover:bg-slate-800' : ''}`}
            >
              {isAdminMode ? 'Sign in as Admin / Reviewer' : 'Sign in as Student'}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          {!isAdminMode && (
            <p className="mt-4 text-center text-sm text-slate-600">
              New applicant?{' '}
              <Link to="/auth/register" className="font-medium text-blue-600 hover:underline">
                Create student account
              </Link>
            </p>
          )}
        </CardContent>
      </Card>

      <Card className="border-slate-200 bg-slate-50/70">
        <CardContent className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
            <Sparkles className="h-3.5 w-3.5 text-blue-600" />
            Quick Demo Access
          </div>
          <div className="grid gap-2.5">
            <Button
              variant={isAdminMode ? 'outline' : 'primary'}
              loading={demoLoadingRole === 'student'}
              disabled={Boolean(demoLoadingRole)}
              onClick={() => handleDemoLogin('student')}
              className="w-full justify-start"
            >
              <UserCheck className="h-4 w-4 shrink-0" />
              Login as Student (Demo)
            </Button>
            <Button
              variant={isAdminMode ? 'primary' : 'outline'}
              loading={demoLoadingRole === 'admin'}
              disabled={Boolean(demoLoadingRole)}
              onClick={() => handleDemoLogin('admin')}
              className={`w-full justify-start ${
                isAdminMode ? 'bg-slate-900 hover:bg-slate-800 text-white' : 'bg-white'
              }`}
            >
              <Shield className="h-4 w-4 shrink-0" />
              Login as Admin / Reviewer
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
