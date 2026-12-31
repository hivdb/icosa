import reEscape from 'escape-string-regexp';

import Markdown from '@hivdb/markdown';
import ConfigContext from '../config-context';

import style from './style.module.scss';

/**
 * Highlight mutation names within a comment string using Markdown bold syntax.
 * Mutation names are escaped for regex safety and support patterns like A23B.
 * Without any names, the comment stays as it is.
 */
function highlight(comment: string, highlightText: string[]): string {
  if (highlightText.length === 0) {
    return comment;
  }
  const hls = highlightText.map(hl => {
    hl = reEscape(hl);
    hl = hl.replace(/^([A-Z])(\d+)([A-Z]+)$/, '\\b$1$2\\S*[$3]\\S*\\b');
    return hl;
  }).join('|');
  const pattern = new RegExp(`(${hls})`, 'g');
  return comment.replaceAll(pattern, '**$1**');
}

/** A comment about a mutation. `highlightText` are the names it mentions. */
export interface MutationComment {
  name: string;
  text: string;
  highlightText: string[];
}

/** The comments about major, accessory or other mutations */
interface CommentByType {
  commentType: string;
  comments: MutationComment[];
}

/** The comments about the mutations of a gene */
export interface DRComments {
  gene: {name: string};
  commentsByTypes: CommentByType[];
  disabledDrugs?: string[];
}

/**
 * Render drug-resistance comments grouped by mutation types for a gene.
 */
export default function DRCommentByTypes({
  gene,
  commentsByTypes,
  disabledDrugs = []
}: DRComments) {
  const [config] = ConfigContext.use();
  if (commentsByTypes.every(({comments}) => comments.length === 0)) {
    return null;
  }
  const displayTPV = !disabledDrugs.includes('TPV');
  const {mutationTypesByGenes} = config || {};

  return (
    <div className={style['dr-report-comment-by-types']}>
      <div className={style.title}>{gene.name} comments</div>
      <dl>
        {commentsByTypes
          .filter(({comments}) => !(
            comments.length === 0 ||
            (displayTPV && comments.every(({name}) => name.startsWith('DRVHighAndTPV')))
          ))
          .map(({commentType, comments}) => [
            <dt key={`label-${commentType}`}>
              {mutationTypesByGenes?.[gene.name]?.[commentType] ?? commentType}
            </dt>,
            <dd key={`list-${commentType}`}>
              <ul>
                {(() => {
                  const commentsByText: Record<string, MutationComment[]> = {};
                  for (const cmt of comments) {
                    // regroup mutations by same comment text
                    if (displayTPV && cmt.name.startsWith('DRVHighAndTPV')) {
                      continue;
                    }
                    if (!commentsByText[cmt.text]) {
                      commentsByText[cmt.text] = [];
                    }
                    commentsByText[cmt.text].push(cmt);
                  }
                  return Object.values(commentsByText).map((cmts, idx) => (
                    <li key={idx}>
                      <Markdown inline escapeHtml={false} displayReferences={false}>
                        {highlight(
                          cmts[0].text,
                          cmts.reduce<string[]>(
                            (l, cmt) => l.concat(cmt.highlightText),
                            []
                          )
                        )}
                      </Markdown>
                    </li>
                  ));
                })()}
              </ul>
            </dd>
          ])}
      </dl>
    </div>
  );
}
