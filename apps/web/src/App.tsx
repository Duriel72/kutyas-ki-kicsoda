import { useState } from 'react';
import { findPack, packErrors, packs } from './content/packs';
import { newSeed, useGame } from './game/useGame';
import { t } from './i18n';
import { Credits } from './components/Credits';
import { FactSheet } from './components/FactSheet';
import { PlayScreen } from './components/PlayScreen';
import { SecretScreen } from './components/SecretScreen';
import { SetupScreen } from './components/SetupScreen';

export function App() {
  const { state, dispatch, mode } = useGame();
  const [infoId, setInfoId] = useState<string | null>(null);
  const [credits, setCredits] = useState(false);
  const pack = findPack(state.packId);
  const infoEntry = pack && infoId ? pack.byId.get(infoId) : undefined;

  let screen;
  if (credits) {
    screen = <Credits packs={packs} onBack={() => setCredits(false)} />;
  } else if (state.phase === 'setup' || !pack || !mode) {
    screen = (
      <SetupScreen
        packs={packs}
        onCredits={() => setCredits(true)}
        onStart={(p) => dispatch({ type: 'startGame', packId: p.manifest.id, cardIds: p.manifest.entries, seed: newSeed() })}
      />
    );
  } else if (state.phase === 'choosingSecret') {
    screen = (
      <SecretScreen
        pack={pack}
        state={state}
        mode={mode}
        onChoose={(id) => dispatch({ type: 'chooseSecret', cardId: id })}
        onRandom={() => dispatch({ type: 'randomSecret' })}
        onInfo={setInfoId}
      />
    );
  } else {
    screen = (
      <PlayScreen
        pack={pack}
        state={state}
        onToggle={(id) => dispatch({ type: 'toggleCard', cardId: id })}
        onInfo={setInfoId}
        onNewGame={() => dispatch({ type: 'reset' })}
      />
    );
  }

  return (
    <>
      {packErrors.map((id) => (
        <p key={id} className="error" role="alert">
          {t('error.pack', { id })}
        </p>
      ))}
      {screen}
      {pack && infoEntry && <FactSheet pack={pack} entry={infoEntry} onClose={() => setInfoId(null)} />}
    </>
  );
}
