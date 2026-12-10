import { useState } from 'react';
import type { LoadedPack } from '@kikicsoda/content';
import { t, tx } from '../i18n';

interface Props {
  packs: LoadedPack[];
  onStart: (pack: LoadedPack) => void;
  onCredits: () => void;
}

export function SetupScreen({ packs, onStart, onCredits }: Props) {
  const [packId, setPackId] = useState(packs[0]?.manifest.id ?? '');
  const [howto, setHowto] = useState(false);
  const pack = packs.find((p) => p.manifest.id === packId);
  return (
    <main className="screen setup">
      <div className="setup__hero">
        <img src="./icon.svg" alt="" className="setup__logo" />
        <h1>{t('app.title')}</h1>
        <p className="setup__subtitle">{t('app.subtitle')}</p>
      </div>
      <p>{t('setup.intro')}</p>

      {packs.length > 1 && (
        <fieldset className="packs">
          <legend>{t('setup.pack')}</legend>
          {packs.map((p) => (
            <label key={p.manifest.id} className="packs__option">
              <input
                type="radio"
                name="pack"
                value={p.manifest.id}
                checked={p.manifest.id === packId}
                onChange={() => setPackId(p.manifest.id)}
              />
              {p.manifest.emoji} {tx(p.manifest.title)} · {t('setup.cards', { n: p.entries.length })}
            </label>
          ))}
        </fieldset>
      )}

      <button type="button" className="btn btn--primary btn--big" disabled={!pack} onClick={() => pack && onStart(pack)}>
        {t('setup.start')}
      </button>

      <button type="button" className="btn btn--link" onClick={() => setHowto((v) => !v)} aria-expanded={howto}>
        {t('setup.howto')}
      </button>
      {howto && (
        <ol className="howto">
          <li>{t('howto.1')}</li>
          <li>{t('howto.2')}</li>
          <li>{t('howto.3')}</li>
          <li>{t('howto.4')}</li>
          <li>{t('howto.5')}</li>
        </ol>
      )}
      <button type="button" className="btn btn--link setup__credits" onClick={onCredits}>
        {t('credits.open')}
      </button>
    </main>
  );
}
