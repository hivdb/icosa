import sars2Routes from '../../../src/views/sars2';
import describeVirus from '../describe-virus';

describeVirus({
  routes: sars2Routes(),
  path: '/sars2/',
  mutations: ['S:N501Y', 'S:E484K', '_3CLpro:E166V'],
  sequences: 'sars2.fasta',
  reads: 'sars2.codfreq.txt.gz'
});
