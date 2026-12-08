import { Link } from 'react-router-dom';
import { Logo } from '../ui';
import { Github, Twitter, Linkedin, Youtube } from 'lucide-react';

const COLUMNS = [
  {
    title: 'Platform',
    links: ['Dashboards', 'Automations', 'Forms', 'Docs', 'Integrations', 'AI agents', 'monday MCP'],
  },
  {
    title: 'Products',
    links: ['Work management', 'CRM', 'Dev', 'Service', 'Campaigns', 'Workdocs'],
  },
  {
    title: 'Solutions',
    links: ['Marketing', 'IT & support', 'Product', 'Sales', 'HR', 'PMO'],
  },
  {
    title: 'Company',
    links: ['About us', "What's new", 'Blog', 'Customer stories', 'Careers', 'Partners'],
  },
  {
    title: 'Resources',
    links: ['Help center', 'Academy', 'Get certified', 'Template center', 'Developer platform', 'AI Trust Center'],
  },
];

export function Footer() {
  return (
    <footer className="bg-[#08080F] pb-10 pt-20 text-white">
      <div className="mx-auto max-w-[1200px] px-5 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-[1.1fr_2.4fr]">
          <div>
            <Logo className="text-white" />
            <p className="mt-5 max-w-xs text-[14px] leading-relaxed text-white/45">
              The AI workspace for people and agents. Plan, track and automate your work on one beautiful platform.
            </p>
            <div className="mt-6 flex gap-2">
              {[Twitter, Linkedin, Github, Youtube].map((Icon, i) => (
                <a
                  key={i}
                  href="#"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-white/50 transition-colors hover:border-white/25 hover:text-white"
                  aria-label="Social link"
                >
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:grid-cols-5">
            {COLUMNS.map((col) => (
              <div key={col.title}>
                <h4 className="text-[12px] font-bold uppercase tracking-wider text-white/40">{col.title}</h4>
                <ul className="mt-4 space-y-2.5">
                  {col.links.map((l) => (
                    <li key={l}>
                      <Link to="/signup" className="text-[13.5px] text-white/65 transition-colors hover:text-white">
                        {l}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-14 flex flex-col items-center justify-between gap-5 border-t border-white/10 pt-7 sm:flex-row">
          <p className="text-[12.5px] text-white/35">© {new Date().getFullYear()} Abella Ltd. All rights reserved.</p>
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[12.5px] text-white/35">
            <a href="#" className="hover:text-white/70">Terms of Service</a>
            <a href="#" className="hover:text-white/70">Privacy Policy</a>
            <a href="#" className="hover:text-white/70">Cookie settings</a>
            <a href="#" className="hover:text-white/70">Security</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
