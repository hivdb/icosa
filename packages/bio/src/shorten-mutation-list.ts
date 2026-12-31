import {consecutiveGroupsBy} from './array-groups';

/** What a mutation needs to be merged with others */
export interface MergeableMutation {
  AAs: string;
  text: string;
  reference: string;
  position: number;
  isUnsequenced: boolean;
}

/** Where a mutation starts and ends after merging */
export interface PositionRange {
  posStart: number;
  posEnd: number;
}

/** A mutation of type `T`, which may stand for many consecutive deletions */
export type MergedMutation<T extends MergeableMutation> = T & PositionRange;

/**
 * Merge consecutive deletion mutations into ranges.
 *
 * @param mutations - Array of mutation objects.
 * @returns Array with merged mutation descriptions.
 */
export default function shortenMutationList<T extends MergeableMutation>(
  mutations: T[]
): MergedMutation<T>[] {
  const merged: MergedMutation<T>[] = [];
  const groups = consecutiveGroupsBy(
    mutations,
    (left, right) => {
      if (process.env.NODE_ENV !== 'production') {
        for (const field of [
          'AAs',
          'text',
          'reference',
          'position',
          'isUnsequenced'
        ]) {
          if (!(field in left) || !(field in right)) {
            throw new Error(
              `Unabled to determine if ${JSON.stringify(left)} and ` +
              `${JSON.stringify(right)} should be merged, ` +
              `field "${field}" is not provided`
            );
          }
        }
      }
      return (
        !left.isUnsequenced &&
        !right.isUnsequenced &&
        left.AAs === right.AAs &&
        left.AAs === '-' &&
        left.position === right.position - 1
      );
    }
  );
  for (const group of groups) {
    if (group.length === 1) {
      const [mut] = group;
      const {text, AAs, position} = mut;
      merged.push({
        ...mut,
        posStart: position,
        posEnd: position,
        text:
          AAs === '-'
            ? `Δ${position}`
            : text.replace('-', 'Δ').replace('Insertion', 'ins')
      });
    }
    else {
      const leftest = group[0];
      const rightest = group[group.length - 1];
      const {position: posStart} = leftest;
      const {position: posEnd} = rightest;
      const reference = group.map(({reference}) => reference).join('');
      merged.push({
        ...leftest,
        text: `Δ${posStart}-${posEnd}`,
        reference,
        posStart,
        posEnd
      });
    }
  }
  return merged;
}
