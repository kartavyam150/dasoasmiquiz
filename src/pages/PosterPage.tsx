import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Globe, Instagram, Printer } from 'lucide-react';

export function PosterPage() {
  const navigate = useNavigate();

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  return (
    <div className="poster-root min-h-screen bg-[#DFE4EC] text-[#111827]">
      <style>{`
        @page {
          size: A4 portrait;
          margin: 0;
        }

        .poster-sheet {
          position: relative;
          width: 210mm;
          height: 297mm;
          background: #ffffff;
          padding: 12mm;
          box-shadow: 0 24px 60px rgba(17, 24, 39, 0.18);
          overflow: hidden;
        }

        .poster-frame {
          position: relative;
          width: 100%;
          height: 100%;
          border: 1.5px solid #c9d2df;
          border-radius: 6mm;
          padding: 10mm 13mm 9mm;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: space-between;
          background:
            radial-gradient(circle at 50% 0%, rgba(30, 58, 95, 0.045), transparent 55%),
            #ffffff;
        }

        .poster-frame::before {
          content: "";
          position: absolute;
          top: 0;
          left: 24mm;
          right: 24mm;
          height: 3.5px;
          border-radius: 0 0 4px 4px;
          background: #1e3a5f;
        }

        @media print {
          html,
          body {
            background: #ffffff !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }

          .poster-toolbar {
            display: none !important;
          }

          .poster-root {
            min-height: auto !important;
            background: #ffffff !important;
          }

          .poster-preview-wrap {
            padding: 0 !important;
            display: block !important;
          }

          .poster-sheet {
            box-shadow: none !important;
            margin: 0 !important;
          }
        }
      `}</style>

      {/* Screen-only toolbar */}
      <div className="poster-toolbar sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-[#DFE4EC] bg-white/95 px-4 py-3 backdrop-blur-sm sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E7EC] bg-white px-3 py-1.5 text-xs font-medium text-[#111827] hover:bg-[#F0F2F5]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back
          </button>
          <span className="hidden text-xs text-[#4B5563] sm:inline">
            Bilingual A4 Poster (210 × 297 mm) — set scale to 100%, margins to None, and enable Background graphics.
          </span>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A5F] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#142842]"
        >
          <Printer className="h-3.5 w-3.5" aria-hidden="true" />
          Print / Save as PDF
        </button>
      </div>

      {/* Scrollable A4 preview on smaller screens */}
      <div className="poster-preview-wrap flex justify-center overflow-x-auto px-4 py-7 sm:py-9">
        <main className="poster-sheet shrink-0">
          <div className="poster-frame">
            {/* Header */}
            <header className="w-full text-center">
              <p className="inline-flex items-center gap-[9px] text-[10.5pt] font-bold tracking-[0.22em] text-[#1E3A5F]">
                <span className="inline-block h-px w-[10mm] bg-[#C9D2DF]" aria-hidden="true" />
                <span>DASOASMI</span>
                <span className="font-normal tracking-normal text-[#C9D2DF]" aria-hidden="true">·</span>
                <span className="text-[12pt] font-bold tracking-[0.04em]">दासोऽस्मि</span>
                <span className="inline-block h-px w-[10mm] bg-[#C9D2DF]" aria-hidden="true" />
              </p>

              <h1 className="mt-[4.5mm] font-serif text-[23.5pt] font-semibold leading-[1.18] tracking-[-0.015em] text-[#111827]">
                Scan to Play Today’s Daily Quiz
              </h1>
              <p className="mt-[1.8mm] font-serif text-[16.5pt] font-semibold leading-[1.45] text-[#1E3A5F]">
                आज की दैनिक क्विज़ खेलने के लिए स्कैन करें
              </p>
              <p className="mx-auto mt-[3.5mm] max-w-[140mm] text-[10.5pt] leading-[1.5] text-[#4B5563]">
                A fresh set of questions every day to inspire learning, consistency, and spiritual growth.
              </p>
              <p className="mx-auto mt-[1mm] max-w-[140mm] text-[10pt] leading-[1.55] text-[#6B7280]">
                ज्ञान, नियमितता और आध्यात्मिक प्रगति के लिए प्रतिदिन नए प्रश्न।
              </p>
            </header>

            {/* QR Centerpiece */}
            <section className="flex w-full flex-col items-center" aria-label="Quiz QR Code">
              <div className="relative rounded-[7mm] border-[1.5px] border-[#DFE4EC] bg-white p-[6.5mm] shadow-[0_10px_30px_rgba(30,58,95,0.08)]">
                <span className="pointer-events-none absolute -top-[1.5px] -left-[1.5px] h-[8.5mm] w-[8.5mm] rounded-tl-[7mm] border-t-[3px] border-l-[3px] border-[#1E3A5F]" aria-hidden="true" />
                <span className="pointer-events-none absolute -top-[1.5px] -right-[1.5px] h-[8.5mm] w-[8.5mm] rounded-tr-[7mm] border-t-[3px] border-r-[3px] border-[#1E3A5F]" aria-hidden="true" />
                <span className="pointer-events-none absolute -bottom-[1.5px] -left-[1.5px] h-[8.5mm] w-[8.5mm] rounded-bl-[7mm] border-b-[3px] border-l-[3px] border-[#1E3A5F]" aria-hidden="true" />
                <span className="pointer-events-none absolute -bottom-[1.5px] -right-[1.5px] h-[8.5mm] w-[8.5mm] rounded-br-[7mm] border-b-[3px] border-r-[3px] border-[#1E3A5F]" aria-hidden="true" />
                <img
                  src="/dasoasmi-quiz-qr.jpg"
                  alt="QR code to open the Dasoasmi Daily Quiz"
                  className="block h-[86mm] w-[86mm] object-contain"
                />
              </div>

              <p className="mt-[4.5mm] text-[8.8pt] font-semibold text-[#6B7280]">
                <span className="uppercase tracking-[0.1em]">Or visit directly</span>
                <span> &nbsp;·&nbsp; </span>
                <span className="text-[9.2pt] font-medium">या सीधे खोलें</span>
              </p>

              <p className="mt-[2mm] inline-block rounded-full border border-[#D5DEEA] bg-[#EEF2F7] px-[6mm] py-[2.3mm] font-mono text-[11pt] font-medium tracking-[-0.01em] text-[#1E3A5F]">
                dasoasmiquiz.vercel.app
              </p>

              <p className="mt-[2.8mm] text-center text-[8.8pt] leading-[1.5] text-[#6B7280]">
                One attempt per phone number each day &nbsp;·&nbsp; Instant score on submission
                <span className="mt-[0.4mm] block">
                  प्रतिदिन प्रत्येक फ़ोन नंबर से एक प्रयास &nbsp;·&nbsp; सबमिट करते ही तुरंत परिणाम
                </span>
              </p>
            </section>

            {/* 3-Step Strip */}
            <section
              className="grid w-full grid-cols-3 gap-[4mm] rounded-[4mm] border border-[#DFE4EC] bg-[#F6F7F9] px-[5mm] py-[4.8mm]"
              aria-label="How to participate"
            >
              <div className="flex flex-col items-center px-[1.5mm] text-center">
                <div className="flex h-[7.5mm] w-[7.5mm] items-center justify-center rounded-full bg-[#1E3A5F] font-mono text-[9pt] font-semibold text-white">
                  1
                </div>
                <p className="mt-[2mm] text-[9.8pt] font-semibold leading-[1.25] text-[#111827]">
                  Scan the QR
                </p>
                <p className="mt-[0.6mm] text-[9.2pt] font-semibold leading-[1.35] text-[#1E3A5F]">
                  QR स्कैन करें
                </p>
                <p className="mt-[1.2mm] text-[8pt] leading-[1.38] text-[#6B7280]">
                  Point your phone camera above
                </p>
                <p className="mt-[0.4mm] text-[8pt] leading-[1.42] text-[#6B7280]">
                  अपने फ़ोन के कैमरे से स्कैन करें
                </p>
              </div>

              <div className="flex flex-col items-center px-[1.5mm] text-center">
                <div className="flex h-[7.5mm] w-[7.5mm] items-center justify-center rounded-full bg-[#1E3A5F] font-mono text-[9pt] font-semibold text-white">
                  2
                </div>
                <p className="mt-[2mm] text-[9.8pt] font-semibold leading-[1.25] text-[#111827]">
                  Enter Details
                </p>
                <p className="mt-[0.6mm] text-[9.2pt] font-semibold leading-[1.35] text-[#1E3A5F]">
                  जानकारी भरें
                </p>
                <p className="mt-[1.2mm] text-[8pt] leading-[1.38] text-[#6B7280]">
                  Name, age, gender &amp; phone
                </p>
                <p className="mt-[0.4mm] text-[8pt] leading-[1.42] text-[#6B7280]">
                  नाम, आयु, लिंग और फ़ोन नंबर
                </p>
              </div>

              <div className="flex flex-col items-center px-[1.5mm] text-center">
                <div className="flex h-[7.5mm] w-[7.5mm] items-center justify-center rounded-full bg-[#1E3A5F] font-mono text-[9pt] font-semibold text-white">
                  3
                </div>
                <p className="mt-[2mm] text-[9.8pt] font-semibold leading-[1.25] text-[#111827]">
                  Take the Quiz
                </p>
                <p className="mt-[0.6mm] text-[9.2pt] font-semibold leading-[1.35] text-[#1E3A5F]">
                  क्विज़ खेलें
                </p>
                <p className="mt-[1.2mm] text-[8pt] leading-[1.38] text-[#6B7280]">
                  Answer &amp; see your score
                </p>
                <p className="mt-[0.4mm] text-[8pt] leading-[1.42] text-[#6B7280]">
                  उत्तर दें और स्कोर देखें
                </p>
              </div>
            </section>

            {/* Footer */}
            <footer className="w-full border-t border-[#DFE4EC] pt-[4.5mm] text-center">
              <div className="flex flex-wrap items-center justify-center gap-[6mm] text-[9.5pt] font-medium text-[#4B5563]">
                <span className="inline-flex items-center gap-[1.7mm]">
                  <Instagram className="h-[3.6mm] w-[3.6mm] shrink-0 text-[#1E3A5F]" aria-hidden="true" />
                  @chiyf__
                </span>
                <span className="inline-flex items-center gap-[1.7mm]">
                  <Instagram className="h-[3.6mm] w-[3.6mm] shrink-0 text-[#1E3A5F]" aria-hidden="true" />
                  @_dasoasmi_
                </span>
                <span className="inline-flex items-center gap-[1.7mm]">
                  <Globe className="h-[3.6mm] w-[3.6mm] shrink-0 text-[#1E3A5F]" aria-hidden="true" />
                  dasoasmi.vercel.app
                </span>
              </div>
              <p className="mt-[3mm] font-serif text-[9.2pt] italic leading-[1.4] text-[#6B7280]">
                Dedicated to the lotus feet of HH Lokanath Swami Maharaj.
              </p>
              <p className="mt-[0.8mm] font-serif text-[9pt] leading-[1.45] text-[#6B7280]">
                परम पूज्य लोकनाथ स्वामी महाराज के चरण कमलों में समर्पित।
              </p>
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}
