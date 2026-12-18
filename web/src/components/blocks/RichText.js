import Markdown from '../Markdown';
import Rows from '../Rows';
import Split from '../Split';
import { namedPoints, sections } from '@/lib/rich-text';

/** Text from the CMS: each section with its heading on the left; a list of named points becomes rows. */
export default function RichText({ block, locale, heads = {} }) {
  return sections(block.body).map(({ title, body }, i) => {
    const points = namedPoints(body);
    return (
      <Split key={i} title={title} text={heads[i]}>
        {points ? <Rows items={points} locale={locale} /> : <Markdown locale={locale}>{body}</Markdown>}
      </Split>
    );
  });
}
