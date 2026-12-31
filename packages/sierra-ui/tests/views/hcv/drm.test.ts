import {isMajorMutation, mutationGroups, classifyGeneMutations} from '../../../src/views/hcv/drm';

describe('HCV mutation groups', () => {
  test('uses the HCV RAS list and keeps other mutations separate', () => {
    const mutations = [
      {position: 80, reference: 'Q', AAs: 'R', text: 'Q80R'},
      {position: 87, reference: 'A', AAs: 'S', text: 'A87S'}
    ];
    const groups = mutationGroups('NS3', mutations);

    expect(groups.map(({mutationType}) => mutationType))
      .toEqual(['Major', 'Other']);
    expect(groups[0].mutations.map(({text}) => text)).toEqual(['Q80R']);
    expect(groups[1].mutations.map(({text}) => text)).toEqual(['A87S']);
    expect(groups[0].mutations[0].isDRM).toBe(true);
    expect(groups[1].mutations[0].isDRM).toBe(false);
  });

  test('recognizes mixed calls, deletions, and special mutations', () => {
    expect(isMajorMutation('NS5B', {
      position: 282, reference: 'S', AAs: 'GT'
    })).toBe(true);
    expect(isMajorMutation('NS5A_NTD', {
      position: 29, reference: 'P', AAs: '-'
    })).toBe(true);
    expect(isMajorMutation('NS5A_NTD', {
      position: 28, reference: 'F', AAs: 'V'
    })).toBe(true);
    expect(isMajorMutation('NS5A_NTD', {
      position: 93, reference: 'Y', AAs: 'T'
    })).toBe(true);
  });

  test('uses the same Major flags for mutation maps as reports', () => {
    const [geneSeq] = classifyGeneMutations([{
      gene: {name: 'NS3'},
      mutations: [
        {position: 80, reference: 'Q', AAs: 'K', isDRM: false},
        {position: 87, reference: 'A', AAs: 'S', isDRM: true}
      ]
    }]);
    expect(geneSeq.mutations.map(({isDRM}) => isDRM))
      .toEqual([true, false]);
  });
});

describe('HCV mutations which depend on the reference', () => {
  test.each([
    // [gene, position, amino acid, reference it needs or excludes]
    ['NS3', 36, 'L', '!L'],
    ['NS3', 56, 'F', '!F'],
    ['NS3', 80, 'Q', 'L'],
    ['NS3', 166, 'S', 'A'],
    ['NS3', 168, 'Q', '!Q'],
    ['NS3', 175, 'L', 'M'],
    ['NS5A_NTD', 24, 'K', 'Q'],
    ['NS5A_NTD', 24, 'S', '!S'],
    ['NS5A_NTD', 24, 'Q', 'K'],
    ['NS5A_NTD', 28, 'V', '!V'],
    ['NS5A_NTD', 28, 'M', '!M'],
    ['NS5A_NTD', 28, 'L', 'F'],
    ['NS5A_NTD', 30, 'R', '!R'],
    ['NS5A_NTD', 31, 'M', '!M'],
    ['NS5A_NTD', 58, 'P', 'T'],
    ['NS5A_NTD', 93, 'T', 'Y']
  ])('%s %i%s', (gene, position, AAs, rule) => {
    const listed = isMajorMutation(gene, {position, AAs, reference: '?'});
    const reference = rule.startsWith('!') ? 'X' : rule;
    expect(isMajorMutation(gene, {position, AAs, reference})).toBe(true);
    // The list has some of them for every reference
    const other = rule.startsWith('!') ? rule.slice(1) : 'X';
    expect(isMajorMutation(gene, {position, AAs, reference: other}))
      .toBe(listed && isMajorMutation(gene, {position, AAs, reference: 'X'}));
  });

  test('unsequenced positions, other genes and positions', () => {
    const mutation = {position: 80, reference: 'Q', AAs: 'K'};
    expect(isMajorMutation('NS3', {...mutation, isUnsequenced: true}))
      .toBe(false);
    expect(isMajorMutation('E1', mutation)).toBe(false);
    expect(isMajorMutation('NS3', {...mutation, position: 1})).toBe(false);
    expect(isMajorMutation('NS5A_NTD', {...mutation, position: 1}))
      .toBe(false);
    expect(mutationGroups('NS3', [{...mutation, isUnsequenced: true}])
      .flatMap(({mutations}) => mutations)).toEqual([]);
    expect(mutationGroups('NS3').map(({mutations}) => mutations))
      .toEqual([[], []]);
    expect(classifyGeneMutations()).toEqual([]);
  });
});
