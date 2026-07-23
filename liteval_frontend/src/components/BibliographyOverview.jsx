import React, { useState } from 'react';

export default function BibliographyOverview({ bibliography, onRemoveArticle, onApproveArticle }) {
    const [expandedBibItems, setExpandedBibItems] = useState({});

    const toggleExpandBibItem = (idx) => {
        setExpandedBibItems(prev => ({
            ...prev,
            [idx]: !prev[idx]
        }));
    };

    if (!bibliography || bibliography.length === 0) {
        return <p className="text-muted small fst-italic">No approved or pending articles in this session.</p>;
    }

    return (
        <div className="d-flex flex-column gap-3 mt-3">
            {bibliography.map((item, idx) => {
                const isPending = item.approval_status === 'PENDING';
                return (
                        <div key={item.id || idx} className={`p-3 rounded border text-start ${isPending ? 'bg-warning-subtle border-warning-subtle' : 'bg-light'}`}>
                            <div className="d-flex justify-content-between align-items-start gap-3">
                                <div className="flex-grow-1">
                                    <div className="d-flex align-items-center gap-2 mb-1">
                                        {isPending ? (
                                            <span className="badge bg-warning text-dark font-size-xs fw-semibold">
                                                ⏳ Pending Review
                                            </span>
                                        ) : (
                                            <span className="badge bg-success-subtle text-success border border-success-subtle font-size-xs fw-semibold">
                                                ✓ Approved
                                            </span>
                                        )}
                                    </div>
                                    <h6 className="fw-bold text-dark mb-1">{item.title}</h6>
                                    <p className="small text-secondary mb-1"><strong>Authors:</strong> {item.authors}</p>
                                    <p className="small text-secondary mb-1"><strong>Published:</strong> {item.publication_date || 'N/A'}</p>
                                    {item.link && (
                                        <a href={item.link} target="_blank" rel="noopener noreferrer" className="small text-primary text-decoration-none fw-semibold d-inline-block mb-1">
                                            View External Source &rarr;
                                        </a>
                                    )}
                                </div>
                                <div className="d-flex align-items-center gap-1">
                                    {isPending && onApproveArticle && (
                                        <button 
                                            onClick={() => onApproveArticle(item.id)}
                                            className="btn btn-sm btn-success px-2 py-1 shadow-sm d-flex align-items-center gap-1 fw-semibold"
                                            title="Approve article"
                                        >
                                            ✓ <span className="d-none d-md-inline">Approve</span>
                                        </button>
                                    )}
                                    <button 
                                        onClick={() => onRemoveArticle(item.id)}
                                        className="btn btn-outline-danger btn-sm px-2 py-1 shadow-none border-0"
                                        title="Reject article"
                                    >
                                        🗑️
                                    </button>
                                </div>
                                
                            </div>

                            <div className="mt-2 pt-2 border-top">
                                <button 
                                    onClick={() => toggleExpandBibItem(idx)}
                                    className="btn btn-link link-secondary text-decoration-none fw-medium small p-0 border-0 shadow-none d-flex align-items-center gap-1"
                                >
                                    <span>{expandedBibItems[idx] ? '🔼' : '🔽'}</span> 
                                    <span>{expandedBibItems[idx] ? 'Collapse details' : 'Expand full dataset'}</span>
                                </button>
                                
                                {expandedBibItems[idx] && (
                                    <div className="mt-3 bg-white p-3 border rounded small text-secondary d-flex flex-column gap-2">
                                        <div>
                                            <strong className="text-dark small text-uppercase d-block mb-1">Abstract:</strong>
                                            <p className="mb-0">{item.abstract || 'No abstract text available.'}</p>
                                        </div>
                                        <div className="row g-2 pt-2 mt-1 border-top">
                                            <div className="col-6"><strong>Domain:</strong> {item.domain || 'N/A'}</div>
                                            <div className="col-6"><strong>Field:</strong> {item.field || 'N/A'}</div>
                                            <div className="col-6"><strong>Subfield:</strong> {item.subfield || 'N/A'}</div>
                                            <div className="col-6"><strong>Topic:</strong> {item.topic || 'N/A'}</div>
                                            <div className="col-6" title='Field-Weighted Citation Impact: measures how well a specific research paper performs in terms of citations compared to similar papers worldwide.'><strong>FWCI Score:</strong> {item.fwci || 'N/A'}</div>
                                            <div className='col-6'><strong>Cited by:</strong> {item.reference_count|| 'N/A'}</div>
                                        </div>
                                        
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                }
            )}
        </div>
    );
}