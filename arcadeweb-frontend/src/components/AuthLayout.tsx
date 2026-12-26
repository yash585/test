import type { ReactNode } from 'react';
import { Button } from '@ds/index';
import { Brand } from './Brand';
import { AuthPreview } from './AuthPreview';
import { useTheme } from '../theme';

/** Shared 40/60 shell for sign-in, registration and first-site setup: form on the left, brand art panel on the right. */
export function AuthLayout({ titleId, art, children }: { titleId: string; art: { title: string; text: string }; children: ReactNode }) {
  const [theme, toggleTheme] = useTheme();
  return <main className="auth-split">
    <section className="auth-form-pane">
      <div className="auth-form-top">
        <Brand />
        <div className="auth-form-top__actions">
          <Button variant="tertiary" icon={theme === 'dark' ? 'sun' : 'moon'} iconPosition="only" className="icon-button" aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} onClick={toggleTheme} />
        </div>
      </div>
      <div className="auth-form-body" aria-labelledby={titleId} role="region">{children}</div>
    </section>
    <aside className="auth-art">
      <div className="auth-art__copy">
        <h2>{art.title}</h2>
        <p>{art.text}</p>
      </div>
      <AuthPreview theme={theme} />
    </aside>
  </main>;
}
