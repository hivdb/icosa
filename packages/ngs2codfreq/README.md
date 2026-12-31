# @hivdb/ngs2codfreq

A React form that uploads FASTQ files to the
[CodFreq](https://github.com/hivdb/codfreq) pipeline of
[HIVDB](https://hivdb.stanford.edu), shows the progress, and offers the codon
frequencies.

```tsx
import NGS2CodFreq from '@hivdb/ngs2codfreq';

<NGS2CodFreq
 config={{
   messages: {'ngs2codfreq-placeholder': 'Drop FASTQ files here'},
   cmsStages: {'*': 'cms.hivdb.org/prod'},
   refSequenceName: 'HXB2',
   refSequencePath: 'path/of/the/reference.fasta'
 }}
 runners={[{profile: 'HIV1.json'}]}
 showOptionsForm
 onAnalyze={codfreqs => console.log(codfreqs)} />
```

The reference sequence is only for the locations of primers (BED).

Your bundler has to handle `*.module.scss` files, see
[@hivdb/ui](https://github.com/hivdb/icosa/tree/main/packages/ui).
