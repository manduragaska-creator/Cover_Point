import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { ArrowRight, LayoutTemplate } from 'lucide-react';
import { api } from '../lib/api';
import { Navbar } from '../components/landing/Navbar';
import { Footer } from '../components/landing/Footer';
import { Button } from '../components/ui';

export default function TemplatesPublic() {
  const { data, isLoading } = useQuery({
    queryKey: ['templates'],
    queryFn: () => api.get<{ templates: any[] }>('/templates'),
  });

  const [cat, setCat] = useState('All');
  const cats = ['All', ...new Set((data?.templates || []).map((t: any) => t.category))];
  const templates = (data?.templates || []).filter((t: any) => cat === 'All' || t.category === cat);

  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <main>
        <div className="bg-ink-50 py-16">
          <div className="mx-auto max-w-[1200px] px-5 lg:px-8">
            <div className="max-w-2xl">
              <span className="inline-block rounded-full bg-white px-3 py-1 text-[12px] font-bold uppercase tracking-wider text-brand-600 shadow-sm">
                Template center
              </span>
              <h1 className="mt-5 text-[38px] leading-[1.08] sm:text-[48px]">
                Start with a board that <span className="text-gradient">already works</span>
              </h1>
              <p className="mt-5 text-[17px] leading-relaxed text-ink-500">
                Proven structures for sprint planning, campaigns, hiring and more. Pick one, make it yours.
              </p>
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-[1200px] px-5 py-12 lg:px-8">
          <div className="flex flex-wrap gap-1.5">
            {cats.map((c) => (
              <button
                key={c}
                onClick={() => setCat(c)}
                className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-bold transition-colors ${
                  cat === c ? 'bg-ink-900 text-white' : 'border border-ink-200 bg-white text-ink-600 hover:bg-ink-50'
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          {isLoading ? (
            <p className="py-20 text-center text-[14px] text-ink-400">Loading templates...</p>
          ) : (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {templates.map((t: any) => (
                <div
                  key={t.id}
                  className="group overflow-hidden rounded-2xl border border-ink-200 bg-white transition-all hover:-translate-y-1 hover:shadow-card"
                >
                  <div className="h-1.5" style={{ background: `linear-gradient(90deg, ${t.color}, ${t.accent})` }} />
                  <div className="p-6">
                    <div className="flex items-center gap-3">
                      <span
                        className="flex h-12 w-12 items-center justify-center rounded-xl text-[22px]"
                        style={{ background: `${t.color}18` }}
                      >
                        {t.icon}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[16px] font-extrabold text-ink-900">{t.name}</p>
                        <p className="text-[12.5px] font-semibold text-ink-400">{t.category}</p>
                      </div>
                    </div>
                    <p className="mt-4 text-[14px] leading-relaxed text-ink-500">{t.description}</p>
                    <Link to="/signup" className="mt-5 inline-block">
                      <Button size="sm">
                        Use this template
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
