import { useState } from 'react';
import type { LoadedPack } from '@kikicsoda/content';
import type { GameMode, GameState } from '@kikicsoda/core';
import { t, tx } from '../i18n';
import { Board } from './Board';

interface Props {
  pack: LoadedPack;
  state: GameState;
  mode: GameMode;
  onChoose: (id: string) => void;
  onRandom: () => void;
  onInfo: (id: string) => void;
}

export function SecretScreen({ pack, state, mode, onChoose, onRandom, onInfo }: Props) {
  const [selected, setSelected] = useState<string | null>(null);
  const selectedEntry = selected ? pack.byId.get(selected) : undefined;
  return (
    <main className="screen secret">
      <header className="topbar topbar--stack">
        <h1 className="topbar__title">{t('secret.title')}</h1>
        <p className="muted">{t('secret.hint')}</p>
        {mode.secretSelection.random && (
          <button type="button" className="btn btn--accent" onClick={onRandom}>
            🎲 {t('secret.random')}
          </button>
        )}
      </header>
      <Board
        pack={pack}
        cardIds={state.board}
        selectedId={selected}
        onPress={(id) => mode.secretSelection.manual && setSelected(id === selected ? null : id)}
        onInfo={onInfo}
      />
      {selectedEntry && selected && (
        <div className="bottombar" role="region" aria-live="polite">
          <span className="bottombar__text">{t('secret.selected', { name: tx(selectedEntry.name) })}</span>
          <button type="button" className="btn" onClick={() => setSelected(null)}>
            {t('secret.cancel')}
          </button>
          <button type="button" className="btn btn--primary" onClick={() => onChoose(selected)}>
            {t('secret.confirm')}
          </button>
        </div>
      )}
    </main>
  );
}
