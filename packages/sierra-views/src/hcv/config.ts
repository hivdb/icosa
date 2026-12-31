import type {PackageConfig, VirusConfig} from '@hivdb/sierra-ui/sierra-config';
import geneReferences from './gene-references.json';
import regionPresets, {allGenes, highlightGenes} from './region-presets';

/** Default configuration of the HCV views. The CMS has the other settings. */
const config: PackageConfig & Pick<
  VirusConfig,
  | 'allGenes' | 'highlightGenes' | 'regionPresets' | 'geneReferences'
  | 'geneDisplay' | 'geneSynonyms'
> = {
  configFromURL: (
    'https://s3-us-west-2.amazonaws.com/cms.hivdb.org/localhost/' +
    'pages/sierra-hcv.json'
  ),
  graphqlURI: (
    window.__NODE_ENV === 'production' ?
      '/hcv/graphql' :
      'http://localhost:8118/Sierra-HCV/graphql'
  ),
  cmsStages: {
    'hivdb.stanford.edu': 'cms.hivdb.org/prod',
    'staging.hivdb.org': 's3-us-west-2.amazonaws.com/cms.hivdb.org/staging',
    'staging2.hivdb.org': 's3-us-west-2.amazonaws.com/cms.hivdb.org/staging2',
    '*': 's3-us-west-2.amazonaws.com/cms.hivdb.org/localhost'
  },
  allGenes,
  highlightGenes,
  regionPresets,
  geneReferences,
  geneDisplay: {},
  geneSynonyms: {}
};

export default config;
