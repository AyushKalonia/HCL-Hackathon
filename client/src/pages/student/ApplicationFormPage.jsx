import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, CheckCircle2, Lock, Save } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { ErrorBanner } from '../../components/shared/ErrorBanner';
import { PageHeader } from '../../components/shared/PageHeader';
import { StatusBadge } from '../../components/shared/StatusBadge';
import {
  Alert,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardSkeleton,
  Input,
  Select,
} from '../../components/ui';
import { getMyApplication, updateMyApplication } from '../../services/applicationService';
import { notifyError, notifySuccess } from '../../app/ToastContext';
import {
  EDITABLE_APPLICATION_STATUSES,
  INTAKE_OPTIONS,
  PROGRAM_OPTIONS,
} from '../../utils/constants';
import { formatDateTime } from '../../utils/formatters';

const applicationSchema = z.object({
  personalDetails: z.object({
    fullName: z.string().min(2, 'Full name is required'),
    dateOfBirth: z.string().min(1, 'Date of birth is required'),
    email: z.string().email('Valid email is required'),
    phone: z.string().min(7, 'Phone number is required'),
  }),
  academicDetails: z.object({
    class10Board: z.string().min(2, 'Class 10 board is required'),
    class10Year: z.string().min(4, 'Passing year is required'),
    class10Percentage: z.string().min(1, 'Percentage/CGPA is required'),
    class12Board: z.string().min(2, 'Class 12 board is required'),
    class12Year: z.string().min(4, 'Passing year is required'),
    class12Percentage: z.string().min(1, 'Percentage/CGPA is required'),
  }),
  programName: z.string().min(2, 'Select a program'),
  intake: z.string().min(4, 'Select an intake'),
});

const SECTIONS = [
  { id: 'personal', label: '1. Personal Details' },
  { id: 'academic', label: '2. Academic Details' },
  { id: 'program', label: '3. Program & Intake' },
];

export function ApplicationFormPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('personal');
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [savedAt, setSavedAt] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(applicationSchema),
  });

  const loadApplication = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await getMyApplication();
      const app = res.application || res;
      setApplication(app);
      reset({
        personalDetails: app.personalDetails || {},
        academicDetails: app.academicDetails || {},
        programName: app.programName || PROGRAM_OPTIONS[0],
        intake: app.intake || INTAKE_OPTIONS[0],
      });
    } catch (err) {
      setLoadError(err.message || 'Failed to load application.');
    } finally {
      setLoading(false);
    }
  }, [reset]);

  useEffect(() => {
    loadApplication();
  }, [loadApplication]);

  const isEditable = EDITABLE_APPLICATION_STATUSES.includes(application?.status);

  const saveDraft = async (values, goToReview = false) => {
    setSaveError('');
    try {
      const res = await updateMyApplication(values);
      setApplication(res.application || res);
      setSavedAt(new Date().toISOString());
      notifySuccess('Draft saved', 'Your application details have been updated.');
      if (goToReview) {
        navigate('/student/application/review');
      }
    } catch (err) {
      const msg = err.message || 'Unable to save draft.';
      setSaveError(msg);
      notifyError('Save failed', msg);
    }
  };

  const onInvalid = (formErrors) => {
    if (formErrors.personalDetails) {
      setActiveTab('personal');
    } else if (formErrors.academicDetails) {
      setActiveTab('academic');
    } else if (formErrors.programName || formErrors.intake) {
      setActiveTab('program');
    }
  };

  const tabHasError = {
    personal: Boolean(errors.personalDetails),
    academic: Boolean(errors.academicDetails),
    program: Boolean(errors.programName || errors.intake),
  };

  if (loading) {
    return <CardSkeleton lines={6} />;
  }

  if (loadError) {
    return <ErrorBanner message={loadError} onRetry={loadApplication} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Application Form"
        subtitle={`Application ${application?.applicationNumber || '—'} • ${application?.programName || ''
          }`}
        actions={<StatusBadge status={application?.status} />}
      />

      {!isEditable && (
        <Alert variant="info" title="Application is currently locked for editing">
          <span className="inline-flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5" />
            Editing is only available while status is Draft or Action Required.
          </span>
        </Alert>
      )}

      {saveError && (
        <Alert variant="error" title="Could not save changes">
          {saveError}
        </Alert>
      )}

      {savedAt && (
        <Alert variant="success" title="Draft saved">
          Last saved at {formatDateTime(savedAt)}.
        </Alert>
      )}

      {/* Section Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {SECTIONS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${activeTab === tab.id
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
          >
            <span>{tab.label}</span>
            {tabHasError[tab.id] && (
              <span
                className={`h-2 w-2 rounded-full ${activeTab === tab.id ? 'bg-amber-300' : 'bg-rose-500'
                  }`}
                aria-label="Section has validation errors"
              />
            )}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit((vals) => saveDraft(vals, false), onInvalid)} className="space-y-5">
        {activeTab === 'personal' && (
          <Card>
            <CardHeader>
              <CardTitle>Personal Details</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Full Name"
                disabled={!isEditable}
                error={errors.personalDetails?.fullName?.message}
                {...register('personalDetails.fullName')}
              />
              <Input
                label="Date of Birth"
                type="date"
                disabled={!isEditable}
                helperText="Must match your official Class 10 Marksheet."
                error={errors.personalDetails?.dateOfBirth?.message}
                {...register('personalDetails.dateOfBirth')}
              />
              <Input
                label="Email Address"
                type="email"
                disabled={!isEditable}
                error={errors.personalDetails?.email?.message}
                {...register('personalDetails.email')}
              />
              <Input
                label="Phone Number"
                disabled={!isEditable}
                error={errors.personalDetails?.phone?.message}
                {...register('personalDetails.phone')}
              />
            </CardContent>
          </Card>
        )}

        {activeTab === 'academic' && (
          <Card>
            <CardHeader>
              <CardTitle>Academic Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <h4 className="mb-3 text-sm font-semibold text-slate-800">Class 10</h4>
                <div className="grid gap-4 sm:grid-cols-3">
                  <Input
                    label="Board"
                    disabled={!isEditable}
                    error={errors.academicDetails?.class10Board?.message}
                    {...register('academicDetails.class10Board')}
                  />
                  <Input
                    label="Passing Year"
                    disabled={!isEditable}
                    error={errors.academicDetails?.class10Year?.message}
                    {...register('academicDetails.class10Year')}
                  />
                  <Input
                    label="Percentage / CGPA"
                    disabled={!isEditable}
                    error={errors.academicDetails?.class10Percentage?.message}
                    {...register('academicDetails.class10Percentage')}
                  />
                </div>
              </div>

              <div className="border-t border-slate-100 pt-5">
                <h4 className="mb-3 text-sm font-semibold text-slate-800">Class 12</h4>
                <div className="grid gap-4 sm:grid-cols-3">
                  <Input
                    label="Board"
                    disabled={!isEditable}
                    error={errors.academicDetails?.class12Board?.message}
                    {...register('academicDetails.class12Board')}
                  />
                  <Input
                    label="Passing Year"
                    disabled={!isEditable}
                    error={errors.academicDetails?.class12Year?.message}
                    {...register('academicDetails.class12Year')}
                  />
                  <Input
                    label="Percentage / CGPA"
                    disabled={!isEditable}
                    error={errors.academicDetails?.class12Percentage?.message}
                    {...register('academicDetails.class12Percentage')}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {activeTab === 'program' && (
          <Card>
            <CardHeader>
              <CardTitle>Program & Intake</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <Select
                label="Program Name"
                disabled={!isEditable}
                error={errors.programName?.message}
                {...register('programName')}
              >
                {PROGRAM_OPTIONS.map((prog) => (
                  <option key={prog} value={prog}>
                    {prog}
                  </option>
                ))}
              </Select>
              <Select
                label="Intake Year"
                disabled={!isEditable}
                error={errors.intake?.message}
                {...register('intake')}
              >
                {INTAKE_OPTIONS.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </Select>
            </CardContent>
          </Card>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <span>Changes are validated and synced with your application record.</span>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {isEditable && (
              <Button type="submit" variant="outline" loading={isSubmitting}>
                <Save className="h-4 w-4" />
                Save Draft
              </Button>
            )}
            <Button
              type="button"
              onClick={
                isEditable
                  ? handleSubmit((vals) => saveDraft(vals, true), onInvalid)
                  : () => navigate('/student/application/review')
              }
              loading={isSubmitting}
            >
              {isEditable ? 'Save & Review' : 'Go to Review'}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
