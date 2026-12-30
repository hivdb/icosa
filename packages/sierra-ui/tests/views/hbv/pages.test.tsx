import hbvRoutes from '../../../src/views/hbv';
import describeVirus from '../describe-virus';

describeVirus({
  routes: hbvRoutes(),
  path: '/hbv/',
  mutations: ['RT:M204V', 'RT:L180M', 'S:G145R'],
  sequences: 'hbv.fasta',
  reads: 'hbv.codfreq.txt.gz'
});
