import type { LoadedPack } from '@kikicsoda/content';
import { Card } from './Card';

interface Props {
  pack: LoadedPack;
  cardIds: readonly string[];
  flipped?: readonly string[];
  selectedId?: string | null;
  onPress: (id: string) => void;
  onInfo: (id: string) => void;
}

export function Board({ pack, cardIds, flipped = [], selectedId = null, onPress, onInfo }: Props) {
  return (
    <div className="board">
      {cardIds.map((id) => {
        const entry = pack.byId.get(id);
        if (!entry) return null;
        return (
          <Card
            key={id}
            entry={entry}
            imageUrl={pack.imageUrls.get(id)}
            flipped={flipped.includes(id)}
            selected={selectedId === id}
            onPress={() => onPress(id)}
            onInfo={() => onInfo(id)}
          />
        );
      })}
    </div>
  );
}
