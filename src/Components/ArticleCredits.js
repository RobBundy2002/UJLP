import React from 'react';

export function hasArticleCredits(article) {
    return Boolean(article?.executiveEditors?.length || article?.editors?.length);
}

export default function ArticleCredits({ article }) {
    const { executiveEditors = [], editors = [] } = article;
    return (
        <dl className="article-credits">
            {executiveEditors.length > 0 && <div>
                <dt>{executiveEditors.length === 1 ? 'Executive Editor' : 'Executive Editors'}</dt>
                <dd>{executiveEditors.join(', ')}</dd>
            </div>}
            {editors.length > 0 && <div>
                <dt>{editors.length === 1 ? 'Editor' : 'Editors'}</dt>
                <dd>{editors.join(', ')}</dd>
            </div>}
        </dl>
    );
}
