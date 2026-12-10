import type { LoadedPack, PackEntry } from '@kikicsoda/content';
import { t, tx } from '../i18n';
import { Modal } from './Modal';

interface Props {
  pack: LoadedPack;
  entry: PackEntry;
  onClose: () => void;
}

/** Generic fact sheet: the fields and their labels come from the pack manifest. */
export function FactSheet({ pack, entry, onClose }: Props) {
  const name = tx(entry.name);
  return (
    <Modal title={name} onClose={onClose} className="facts">
      <img className="facts__img" src={pack.imageUrls.get(entry.id)} alt={name} />
      <div className="facts__body">
        <h2 className="facts__title">{name}</h2>
        <dl className="facts__list">
          {pack.manifest.factFields.map((field) => {
            const value = entry.facts[field.key];
            if (value === undefined) return null;
            return (
              <div key={field.key} className={`facts__row facts__row--${field.key}`}>
                <dt>{tx(field.label)}</dt>
                <dd>
                  {Array.isArray(value) ? (
                    <ul className="chips">
                      {value.map((v) => (
                        <li key={v}>{v}</li>
                      ))}
                    </ul>
                  ) : (
                    value
                  )}
                </dd>
              </div>
            );
          })}
        </dl>
        <p className="facts__credit">
          {t('facts.photo', { author: entry.image.author, license: entry.image.license })} ·{' '}
          <a href={entry.image.sourceUrl} target="_blank" rel="noreferrer">
            {t('facts.source')}
          </a>
        </p>
        <button type="button" className="btn btn--primary btn--block" onClick={onClose}>
          {t('facts.close')}
        </button>
      </div>
    </Modal>
  );
}
