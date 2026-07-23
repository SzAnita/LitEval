import React from 'react';
import { getHeaders } from '../utils';

export default function ReviewCard({ article, onArticleAction, onAddRelatedWorks, articleCountText, token }) {

  const submitArticleAction = async (statusType) => {
    try {
      const response = await fetch(`http://localhost:8000/api/article/${article.id}/?status=All`, {
        method: 'PATCH',
        headers: getHeaders(),
        credentials: 'include',
        body: JSON.stringify({ approval_status: statusType })
      });
      if (response.ok) {
        onArticleAction(article.id, statusType);
      }
    } catch (err) {
      alert('Could not sync user decision state.');
    }
  };

  const addRelatedWorks = async (articleId) => {
    try {
      const response = await fetch(`http://localhost:8000/api/article/${articleId}/`, {
        method: 'POST',
        headers: getHeaders(),
        credentials: 'include',
      });
      const data = await response.json();
      if (response.ok) {
        onAddRelatedWorks(data.new_articles);
      }
    } catch (err) {
      alert('Could not add related works.');
    }
  };

  return (
    <div className="card screening-card screening-card-fullscreen bg-white overflow-hidden mb-4">
      <div className="card-header p-3 p-md-4 bg-light border-bottom flex-shrink-0 text-start">
        <div className="d-flex justify-content-between align-items-center mb-1">
          <div className='d-flex flex-column'>
          <p className="text-muted fw-bold mb-2 text-uppercase font-size-xs tracking-wider">
              {articleCountText}
          </p>
          <span className="badge bg-success-subtle text-success border border-success-subtle text-uppercase py-1 px-2">
            AI Screened Match
          </span>
          </div>
          <div className='d-flex flex-column'>
          <a href={article.link} target="_blank" rel="noopener noreferrer" className="small text-primary text-decoration-none fw-semibold">
            View Source &rarr;
          </a>
          <span className='small text-muted'>{article.publication_date || 'N/A'}</span>
          </div>
        </div>
        <h3 className="card-title fw-bold text-dark fs-5 mt-1 mb-1">{article.title}</h3>
        <p className="small text-secondary mb-0 fw-medium">{article.authors}</p>
        <div className="d-flex gap-3 small text-muted mt-1">
          <span>{article.source_name || 'N/A'}</span>
        </div>
      </div>

      <div className="card-body card-body-scrollable p-3 p-md-4 d-flex flex-column gap-3 text-start">
        <div>
          <h6 className="text-uppercase text-muted fw-bold mb-1 font-size-xs">Abstract</h6>
          <p className="text-secondary small mb-0">
            {article.abstract || 'No abstract text summary provided by source result.'}
          </p>
        </div>

        <div className="p-3 bg-light border rounded">
          <h6 className="text-uppercase text-muted fw-bold mb-1 font-size-xs">Keywords</h6>
          <p className="small text-secondary mb-0 fw-medium">
            {article.article_keywords && article.article_keywords.length > 0 
              ? article.article_keywords.join(', ') 
              : 'No keywords available.'}
          </p>
        </div>

        <div className="p-3 bg-light border rounded">
          <div className="row g-3">
            <div className="col-6">
              <h6 className="text-uppercase text-muted fw-bold mb-1 font-size-xs">Domain</h6>
              <p className="text-dark small mb-0">{article.domain || 'N/A'}</p>
            </div>
            <div className="col-6">
              <h6 className="text-uppercase text-muted fw-bold mb-1 font-size-xs">Field</h6>
              <p className="text-dark small mb-0">{article.field || 'N/A'}</p>
            </div>
            <div className="col-6">
              <h6 className="text-uppercase text-muted fw-bold mb-1 font-size-xs">SubField</h6>
              <p className="text-dark small mb-0">{article.subfield || 'N/A'}</p>
            </div>
            <div className="col-6">
              <h6 className="text-uppercase text-muted fw-bold mb-1 font-size-xs">Topic</h6>
              <p className="text-dark small mb-0">{article.topic || 'N/A'}</p>
            </div>
          </div>
        </div>

        <div className="p-3 bg-light border rounded">
          <div className="row g-3 align-items-center">
            <div className="col-4">
              <h6 className="text-uppercase text-muted fw-bold mb-1 font-size-xs">Cited By</h6>
              <p className="text-dark small mb-0">{article.reference_count || 'N/A'}</p>
            </div>
            <div className="col-4">
              <h6 className="text-uppercase text-muted fw-bold mb-1 font-size-xs">FWCI Score</h6>
              <p className="text-dark small mb-0">{article.fwci || 'N/A'}</p>
            </div>
            <div className="col-4 text-end">
              <button 
                onClick={() => addRelatedWorks(article.id)} 
                className="btn btn-sm btn-light border fw-semibold text-primary shadow-sm"
              >
                + Related
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="card-footer p-0 border-top bg-light flex-shrink-0 text-start">
        <div className="ai-reason-box border-bottom bg-white p-3">
          <div className="d-flex justify-content-between align-items-center mb-1">
            <h6 className="text-uppercase fw-bold mb-0 tracking-wider font-size-xs text-indigo">
              Ollama Classification Logic
            </h6>
            {article.relevance_score != null && (
              <span className="badge bg-indigo-subtle text-indigo font-size-xs fw-semibold">
                Score: {article.relevance_score}
              </span>
            )}
          </div>

          <div className="ai-reason-scroll-box">
            <span className="small fst-italic text-dark d-block">
              "{article.relevance_reason}"
            </span>
          </div>
        </div>

        <div className="d-flex">
          <button 
            onClick={() => submitArticleAction('Rejected')} 
            className="btn btn-link text-danger text-decoration-none w-50 py-3 rounded-0 border-end fw-semibold d-flex align-items-center justify-content-center gap-2 shadow-none"
          >
            ❌ Skip & Reject
          </button>
          <button 
            onClick={() => submitArticleAction('Approved')} 
            className="btn btn-link text-success text-decoration-none w-50 py-3 rounded-0 fw-semibold d-flex align-items-center justify-content-center gap-2 shadow-none"
          >
            <span className="approve-icon">✓</span>
            <span>Approve</span>
          </button>
        </div>

      </div>

    </div>
  );
}