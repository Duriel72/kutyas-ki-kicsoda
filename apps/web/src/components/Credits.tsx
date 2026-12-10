import type { LoadedPack } from '@kikicsoda/content';
import { t, tx } from '../i18n';

export function Credits({ packs, onBack }: { packs: LoadedPack[]; onBack: () => void }) {
  return (
    <main className="screen credits">
      <header className="topbar">
        <button type="button" className="btn" onClick={onBack}>
          ← {t('credits.back')}
        </button>
        <h1 className="topbar__title">{t('credits.title')}</h1>
      </header>
      <p className="muted">{t('credits.intro')}</p>
      {packs.map((pack) => (
        <section key={pack.manifest.id}>
          <h2>{tx(pack.manifest.title)}</h2>
          <ul className="credits__list">
            {pack.entries.map((e) => (
              <li key={e.id}>
                <strong>{tx(e.name)}</strong>: {e.image.title ?? e.image.file} – {e.image.author},{' '}
                <a href={e.image.licenseUrl} target="_blank" rel="noreferrer">
                  {e.image.license}
                </a>{' '}
                (
                <a href={e.image.sourceUrl} target="_blank" rel="noreferrer">
                  {t('facts.source')}
                </a>
                )
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
