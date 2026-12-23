import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ExternalLink, Globe, Heart, Instagram, MessageCircle } from 'lucide-react';
import { AppHeader } from '../components/AppHeader';
import { getWhatsappConfig } from '../services/quizService';
import { DEFAULT_WHATSAPP_CONFIG, type WhatsappConfig } from '../types/quiz';

export function AboutPage() {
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
    <div className="min-h-screen bg-[#F6F7F9] flex flex-col">
      <AppHeader activeRoute="about" />

      <main className="flex-1 mx-auto w-full max-w-2xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="mb-8">
          <p className="text-xs font-medium text-[#6B7280]">About Us</p>
          <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-medium tracking-tight text-[#111827] [text-wrap:balance]">
            Daily Quiz for Spiritual Growth
          </h1>
          <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#4B5563]">
            Dasoasmi is a simple daily quiz application created to inspire learning,
            consistency, and spiritual growth.
            Participants can take a fresh set of questions each day and receive their
            score immediately after completing the quiz.
          </p>
        </div>

        <div className="space-y-5">
          <section className="rounded-xl border border-[#E4E7EC] bg-white p-6 sm:p-8">
            <h2 className="text-base font-semibold text-[#111827]">
              Connect With Us
            </h2>
            <p className="mt-1.5 text-sm text-[#4B5563]">
              Follow us on Instagram and visit our website for updates, reminders, and initiatives.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <a
                href="https://www.instagram.com/chiyf__/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-[#CBD2DB] bg-white px-4 py-2.5 text-sm font-medium text-[#111827] transition-colors hover:bg-[#F0F2F5]"
              >
                <Instagram className="h-4 w-4 text-[#1E3A5F]" aria-hidden="true" />
                <span>@chiyf__</span>
                <ExternalLink className="h-3.5 w-3.5 text-[#6B7280]" aria-hidden="true" />
              </a>
              <a
                href="https://www.instagram.com/_dasoasmi_/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-[#CBD2DB] bg-white px-4 py-2.5 text-sm font-medium text-[#111827] transition-colors hover:bg-[#F0F2F5]"
              >
                <Instagram className="h-4 w-4 text-[#1E3A5F]" aria-hidden="true" />
                <span>@_dasoasmi_</span>
                <ExternalLink className="h-3.5 w-3.5 text-[#6B7280]" aria-hidden="true" />
              </a>
              <a
                href="https://dasoasmi.vercel.app/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-[#CBD2DB] bg-white px-4 py-2.5 text-sm font-medium text-[#111827] transition-colors hover:bg-[#F0F2F5]"
              >
                <Globe className="h-4 w-4 text-[#1E3A5F]" aria-hidden="true" />
                <span>dasoasmi.vercel.app</span>
                <ExternalLink className="h-3.5 w-3.5 text-[#6B7280]" aria-hidden="true" />
              </a>
              {whatsappConfig.enabled && whatsappConfig.groupUrl && (
                <a
                  href={whatsappConfig.groupUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-2.5 text-sm font-medium text-[#166534] transition-colors hover:bg-[#DCFCE7]"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Join WhatsApp Group</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
          </section>

          <section className="rounded-xl border border-[#E4E7EC] bg-white px-6 py-5 sm:px-8">
            <p className="flex items-center gap-2 text-sm italic text-[#4B5563]">
              <Heart className="h-4 w-4 shrink-0 text-[#1E3A5F]" aria-hidden="true" />
              <span>Dedicated to the lotus feet of HH Lokanath Swami Maharaj.</span>
            </p>
          </section>

          <div className="pt-2">
            <Link
              to="/"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#1E3A5F] px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#162C47]"
            >
              Take Today’s Quiz
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
