import React, { useState } from 'react';
import { AlertCircle, ArrowRight, CheckCircle2, Loader2 } from 'lucide-react';
import { useAdvisory } from '../context/AdvisoryContext';
import { useLanguage } from '../context/LanguageContext';
import { validateNewsletterEmailWithZod } from '../utils/enquirySchemas';

interface NewsletterSignupProps {
  heading?: string;
}

type SignupStatus = 'idle' | 'submitting' | 'error' | 'success' | 'duplicate';

export function NewsletterSignup({ heading }: NewsletterSignupProps) {
  const { siteConfig, subscribeNewsletter } = useAdvisory();
  const { t } = useLanguage();
  const [email, setEmail] = useState('');
  const [touched, setTouched] = useState(false);
  const [status, setStatus] = useState<SignupStatus>('idle');
  const [feedback, setFeedback] = useState('');

  const runValidation = (value: string): boolean => {
    const result = validateNewsletterEmailWithZod(value);
    if (!result.success) {
      setStatus('error');
      setFeedback(result.error || 'Please enter a valid email address.');
      return false;
    }
    if (status === 'error') {
      setStatus('idle');
      setFeedback('');
    }
    return true;
  };

  const handleChange = (value: string) => {
    setEmail(value);
    if (touched || status === 'error') {
      runValidation(value);
    } else if (status === 'success' || status === 'duplicate') {
      setStatus('idle');
      setFeedback('');
    }
  };

  const handleBlur = () => {
    if (!email.trim()) return;
    setTouched(true);
    runValidation(email);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);

    const parsed = validateNewsletterEmailWithZod(email);
    if (!parsed.success || !parsed.email) {
      setStatus('error');
      setFeedback(parsed.error || 'Please enter a valid email address.');
      return;
    }

    setStatus('submitting');
    setFeedback('');

    try {
      const result = await subscribeNewsletter(parsed.email);
      if (result.error) {
        setStatus('error');
        setFeedback(result.error);
        return;
      }
      if (result.alreadySubscribed) {
        setStatus('duplicate');
        setFeedback('This email is already subscribed to TiyaSo Advisory updates.');
      } else {
        setStatus('success');
        setFeedback(
          'Subscribed. You will receive our monthly advisory briefings and regulatory updates.'
        );
        setEmail('');
        setTouched(false);
      }
    } catch {
      setStatus('error');
      setFeedback('Unable to process your subscription right now. Please try again.');
    }
  };

  const isSubmitting = status === 'submitting';
  const inputBorderClass =
    status === 'error'
      ? 'border-rose-500 focus:border-rose-400'
      : touched && email.trim() && status !== 'submitting'
        ? 'border-emerald-500/80 focus:border-emerald-400'
        : 'border-slate-700 focus:border-[#E0A82E]';

  return (
    <div className="space-y-3">
      <h3 className="text-xs sm:text-sm font-semibold text-white">
        {heading || siteConfig.newsletterHeading}
      </h3>
      <form onSubmit={handleSubmit} noValidate className="space-y-2">
        <label htmlFor="footer-newsletter-email" className="sr-only">
          Email address for newsletter
        </label>
        <div className="flex gap-2">
          <input
            id="footer-newsletter-email"
            type="email"
            autoComplete="email"
            value={email}
            disabled={isSubmitting}
            aria-invalid={status === 'error'}
            aria-describedby={feedback ? 'footer-newsletter-feedback' : undefined}
            onChange={(e) => handleChange(e.target.value)}
            onBlur={handleBlur}
            placeholder={t('footer.newsletterPlaceholder')}
            className={`flex-1 min-w-0 h-11 sm:h-10 px-3 text-base sm:text-sm rounded-xl sm:rounded-lg bg-slate-900 border text-white placeholder:text-slate-400 focus:outline-none transition-colors disabled:opacity-60 ${inputBorderClass}`}
          />
          <button
            type="submit"
            disabled={isSubmitting}
            aria-label="Subscribe to newsletter"
            className="h-11 sm:h-10 px-4 sm:px-3.5 rounded-xl sm:rounded-lg bg-[#C8921F] hover:bg-[#E0A82E] text-[#061229] font-semibold text-sm inline-flex items-center gap-1 shrink-0 transition-colors active:scale-95 disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <>
                <span>Join</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </>
            )}
          </button>
        </div>

        {feedback && status !== 'idle' && status !== 'submitting' && (
          <p
            id="footer-newsletter-feedback"
            role={status === 'error' ? 'alert' : 'status'}
            className={`text-xs flex items-start gap-1.5 ${
              status === 'error' ? 'text-rose-400' : 'text-emerald-400'
            }`}
          >
            {status === 'error' ? (
              <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5 mt-0.5 shrink-0" aria-hidden="true" />
            )}
            <span>{feedback}</span>
          </p>
        )}
      </form>
    </div>
  );
}
