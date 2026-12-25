import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ExternalLink,
  Globe,
  Heart,
  Instagram,
  MessageCircle,
  Sparkles,
} from 'lucide-react';
import { AppHeader } from '../components/AppHeader';
import { InstallAppButton } from '../components/InstallAppButton';
import { ThemeCardCorners, ThemeDivider, ThemeHeroBanner } from '../components/theme/ThemeDecor';
import { useTheme } from '../context/ThemeContext';
import { getWhatsappConfig } from '../services/quizService';
import { DEFAULT_WHATSAPP_CONFIG, type WhatsappConfig } from '../types/quiz';

export function AboutPage() {
  const { effectiveGreeting, themeMeta } = useTheme();
  const [whatsappConfig, setWhatsappConfig] = useState<WhatsappConfig>(
    DEFAULT_WHATSAPP_CONFIG
  );

  useEffect(() => {
    let active = true;
    getWhatsappConfig().then((cfg) => {
      if (active) setWhatsappConfig(cfg);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen flex flex-col">
      <AppHeader activeRoute="about" />

      <main className="flex-1 mx-auto w-full max-w-2xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="mb-8">
          <ThemeHeroBanner compact />
          {effectiveGreeting && !themeMeta.bannerImage ? (
            <p className="inline-flex items-center gap-1.5 rounded-full border border-accent/25 bg-accent-soft px-3 py-1 text-xs font-medium text-accent">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              {effectiveGreeting}
            </p>
          ) : !themeMeta.bannerImage ? (
            <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
              About Us
            </p>
          ) : null}
          <h1 className="mt-3 font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-ink [text-wrap:balance]">
            Daily Quiz for Spiritual Growth
          </h1>
          <p className="mt-3 text-sm sm:text-base leading-relaxed text-ink-secondary">
            Dasoasmi is a simple daily quiz application created to inspire learning,
            consistency, and spiritual growth.
            Participants can take a fresh set of questions each day and receive their
            score immediately after completing the quiz.
          </p>
        </div>

        <ThemeDivider className="mb-6" />

        <div className="space-y-5">
          <section className="theme-card rounded-2xl border p-6 sm:p-8">
            <ThemeCardCorners />
            <h2 className="text-base font-semibold text-ink">
              Connect With Us
            </h2>
            <p className="mt-1.5 text-sm text-ink-secondary">
              Follow us on Instagram and visit our website for updates, reminders, and initiatives.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <a
                href="https://www.instagram.com/chiyf__/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-border-strong bg-surface px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-surface-muted"
              >
                <Instagram className="h-4 w-4 text-accent" aria-hidden="true" />
                <span>@chiyf__</span>
                <ExternalLink className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
              </a>
              <a
                href="https://www.instagram.com/_dasoasmi_/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-border-strong bg-surface px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-surface-muted"
              >
                <Instagram className="h-4 w-4 text-accent" aria-hidden="true" />
                <span>@_dasoasmi_</span>
                <ExternalLink className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
              </a>
              <a
                href="https://dasoasmi.vercel.app/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-border-strong bg-surface px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-surface-muted"
              >
                <Globe className="h-4 w-4 text-accent" aria-hidden="true" />
                <span>dasoasmi.vercel.app</span>
                <ExternalLink className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
              </a>
              {whatsappConfig.enabled && whatsappConfig.groupUrl && (
                <a
                  href={whatsappConfig.groupUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-[#166534]/35 bg-[#166534] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#14532D]"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Join WhatsApp Group</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
          </section>

          <section className="theme-card rounded-2xl border px-6 py-5 sm:px-8">
            <p className="flex items-center gap-2.5 text-sm italic text-ink-secondary">
              <Heart className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
              <span>Dedicated to the lotus feet of HH Lokanath Swami Maharaj.</span>
            </p>
          </section>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              to="/"
              className="theme-btn inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-accent px-6 py-2.5 text-sm font-medium text-accent-fg transition-colors hover:bg-accent-hover shadow-sm"
            >
              Take Today’s Quiz
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <InstallAppButton label="Add to Home Screen" />
          </div>
        </div>
      </main>
    </div>
  );
}
