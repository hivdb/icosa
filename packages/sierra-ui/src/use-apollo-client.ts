import React from 'react';
import isEqual from 'lodash/isEqual';
import {ApolloClient, HttpLink, InMemoryCache} from '@apollo/client';

import type {SequenceReads} from '@hivdb/bio/sequence-reads';

import type {Pattern, Sequence} from './analysis-types';
import type {SierraConfig} from './sierra-config';

/** Result of a sequence, with what identifies it */
interface NamedAnalysis {
  inputSequence: {header: string};
}

/**
 * Create a client with an empty cache. Every analysis gets its own client
 * instead of a shared one from ApolloProvider, because a cache is hard to
 * keep correct across independent queries.
 */
function buildClient(graphqlURI: string): ApolloClient {
  return new ApolloClient({
    link: new HttpLink({uri: graphqlURI}),
    cache: new InMemoryCache({
      typePolicies: {
        Root: {
          queryType: true,
          fields: {
            sequenceAnalysis: {
              keyArgs: false,
              // Merge results by sequence header to avoid duplicates
              merge: (
                existing: NamedAnalysis[] = [],
                incoming: NamedAnalysis[]
              ) => {
                const merged: Record<string, NamedAnalysis> = {};
                for (const seq of [...existing, ...incoming]) {
                  merged[seq.inputSequence.header] = seq;
                }
                return Object.values(merged);
              }
            }
          }
        }
      }
    }),
    clientAwareness: {name: 'sierra-frontend-client', version: '0.1'},
    // do not add the version of Apollo Client to the request body
    enhancedClientAwareness: {transport: false}
  });
}

/** What is analyzed: sequences, sequence reads or patterns */
type Payload = readonly (Sequence | SequenceReads | Pattern)[];

/** Arguments of {@link useApolloClient} */
interface UseApolloClientOptions {
  /** Page configuration, once loaded. `graphqlURI` is the Sierra service. */
  config?: Pick<SierraConfig, 'graphqlURI'> | null;
  /** Return null instead of a client. */
  skip?: boolean;
  /** A new client is created when this changes. */
  payload?: Payload;
}

/** Options for when there is a configuration for sure */
interface UseReadyApolloClientOptions {
  config: Pick<SierraConfig, 'graphqlURI'>;
  skip?: undefined;
  payload?: Payload;
}

/** Returns an Apollo client that is kept until `payload` changes. */
export default function useApolloClient(
  options: UseReadyApolloClientOptions
): ApolloClient;
export default function useApolloClient(
  options: UseApolloClientOptions
): ApolloClient | null;
export default function useApolloClient({
  config,
  skip = false,
  payload
}: UseApolloClientOptions): ApolloClient | null {
  const {current} = React.useRef<{
    client?: ApolloClient;
    payload?: Payload;
  }>({});
  if (skip || !config) {
    return null;
  }

  if (!current.client || !isEqual(current.payload, payload)) {
    current.client = buildClient(config.graphqlURI);
    current.payload = payload;
  }

  return current.client;
}
