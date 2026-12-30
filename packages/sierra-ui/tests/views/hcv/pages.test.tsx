import hcvRoutes from '../../../src/views/hcv';
import describeVirus from '../../site/virus';

describeVirus({
  routes: hcvRoutes(),
  path: '/hcv/',
  mutations: ['NS3:Q80K', 'NS5A_NTD:Y93H', 'NS5B:S282T'],
  sequences: 'hcv.fasta'
});
