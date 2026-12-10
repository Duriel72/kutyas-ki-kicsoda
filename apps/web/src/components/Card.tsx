import type { PackEntry } from '@kikicsoda/content';
import { t, tx } from '../i18n';

interface Props {
  entry: PackEntry;
  imageUrl: string | undefined;
  flipped?: boolean;
  selected?: boolean;
  onPress: () => void;
  onInfo: () => void;
}

export function Card({ entry, imageUrl, flipped = false, selected = false, onPress, onInfo }: Props) {
  const name = tx(entry.name);
  return (
    <div className={`card${flipped ? ' card--flipped' : ''}${selected ? ' card--selected' : ''}`}>
      <button
        type="button"
        className="card__face"
        onClick={onPress}
        aria-pressed={flipped || selected}
        aria-label={flipped ? `${name}, ${t('card.flipped')}` : name}
      >
        <img className="card__img" src={imageUrl} alt="" loading="lazy" draggable={false} />
        <span className="card__name">{name}</span>
        {flipped && <span className="card__cross" aria-hidden="true">✕</span>}
      </button>
      <button type="button" className="card__info" onClick={onInfo} aria-label={t('card.info', { name })}>
        ?
      </button>
    </div>
  );
}
