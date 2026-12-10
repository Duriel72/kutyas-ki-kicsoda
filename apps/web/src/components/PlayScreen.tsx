import { useState } from 'react';
import type { LoadedPack } from '@kikicsoda/content';
import { remainingCards, type GameState } from '@kikicsoda/core';
import { t, tx } from '../i18n';
import { Board } from './Board';
import { Modal } from './Modal';

interface Props {
  pack: LoadedPack;
  state: GameState;
  onToggle: (id: string) => void;
  onInfo: (id: string) => void;
  onNewGame: () => void;
}

export function PlayScreen({ pack, state, onToggle, onInfo, onNewGame }: Props) {
  const [showSecret, setShowSecret] = useState(false);
  const [confirmNew, setConfirmNew] = useState(false);
  const secret = state.secretId ? pack.byId.get(state.secretId) : undefined;
  const left = remainingCards(state).length;
  return (
    <main className="screen play">
      <header className="topbar">
        <button
          type="button"
          className={`secret-badge${showSecret ? ' secret-badge--open' : ''}`}
          onClick={() => setShowSecret((v) => !v)}
          aria-label={`${t('play.mySecret')}: ${showSecret ? t('play.hide') : t('play.show')}`}
        >
          <span className="secret-badge__img">
            {showSecret && secret ? <img src={pack.imageUrls.get(secret.id)} alt="" /> : <span aria-hidden="true">?</span>}
          </span>
          <span className="secret-badge__text">
            <small>{t('play.mySecret')}</small>
            <strong>{showSecret && secret ? tx(secret.name) : t('play.show')}</strong>
          </span>
        </button>
        <span className="counter" aria-live="polite">
          {t('play.remaining', { n: left })}
        </span>
        <button type="button" className="btn btn--small" onClick={() => setConfirmNew(true)}>
          {t('play.newGame')}
        </button>
      </header>
      <p className="muted play__hint">{t('play.hint')}</p>
      <Board pack={pack} cardIds={state.board} flipped={state.eliminated} onPress={onToggle} onInfo={onInfo} />
      {confirmNew && (
        <Modal title={t('play.newGame')} onClose={() => setConfirmNew(false)} className="confirm">
          <p>{t('play.confirmNew')}</p>
          <div className="confirm__actions">
            <button type="button" className="btn" onClick={() => setConfirmNew(false)}>
              {t('play.no')}
            </button>
            <button type="button" className="btn btn--danger" onClick={onNewGame}>
              {t('play.yes')}
            </button>
          </div>
        </Modal>
      )}
    </main>
  );
}
