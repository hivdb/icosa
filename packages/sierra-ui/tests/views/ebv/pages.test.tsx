import ebvRoutes from '../../../src/views/ebv';
import describeVirus from '../describe-virus';

describeVirus({
  routes: ebvRoutes(),
  path: '/ebv/',
  mutations: ['GP:A82V', 'L:D759G'],
  sequences: 'ebv.fasta',
  reads: 'ebv.codfreq.txt.gz'
});
