import { useState, useRef, useEffect } from 'react'
import ReviewCard from './ReviewCard';
import BibliographyOverview from './BibliographyOverview';
import { getHeaders } from '../utils';

export default function DashBoard() {
    const [keywords, setKeywords] = useState('');
    const [loading, setLoading] = useState(false);
    const [articles, setArticles] = useState([]);
    const [screenedArticles, setScreenedArticles] = useState([]);
    const [bibliography, setBibliography] = useState([]);
    const [mainConcept, setMainConcept] = useState('-');


    const [expandedBibItems, setExpandedBibItems] = useState({});

    const [searchDone, setSearchDone] = useState(false);

    const [evaluatingIndexAI, setEvaluatingIndexAI] = useState(0);
    const [evaluatingIndexUser, setEvaluatingIndexUser] = useState(0);
    const [isWorkerRunning, setIsWorkerRunning] = useState(false);

    const token = localStorage.getItem('token');
    const workerRunningRef = useRef(false);

    const handleApproveArticle = async (sessionId, articleId) => {
      ;
    }
    

    const handleRemoveFromBibliography = async (articleId) => {
        try {
            const response = await fetch(`http://localhost:8000/api/article/${articleId}/`, {
                method: 'PATCH',
                headers: getHeaders(),
                credentials: 'include',
                body: JSON.stringify({approval_status: 'Rejected'})
            });
            const data = await response.json();
            if (response.ok) {
                setBibliography(prev => prev.filter(item => item.id !== articleId));
            } 
        } catch (err) {
            console.error('Error removing article from bibliography:', err);
        }
    };

    const toggleExpandBibItem = (idx) => {
        setExpandedBibItems(prev => ({
            ...prev,
            [idx]: !prev[idx]
        }));
    };

    const handleArticleAction = async (articleId, actionStatus) => {
        const approvedItem = screenedArticles.find(item => item.id === articleId);
        setScreenedArticles(prev => prev.filter(item => item.id !== articleId));
        if (actionStatus.toUpperCase() === 'APPROVED' && approvedItem) {
            setBibliography(prev => [...prev, approvedItem]);
        }
        setEvaluatingIndexUser(prev => prev + 1)
    }

    const handleAddRelatedWorks = async (newArticles) => {
        if (!newArticles || newArticles.length === 0) return;
        setArticles(prevArticles => {
            const updatedArticles = [...prevArticles, ...newArticles];
            setIsWorkerRunning(true);
            return updatedArticles;
        });    
    };

    const evaluateArticles = async (articles) => {
    
        for (const article of articles) {
            console.log(`Evaluating article: ${article.title}`);
            const response = await fetch(`http://localhost:8000/api/article/${article.id}/`, {
                method: 'PUT',
                headers: getHeaders(),
                credentials: 'include'
            });
            const data = await response.json();
            if (response.ok) {
                console.log(`Article evaluated successfully: ${data}`);
            } else {
                console.error(`Error evaluating article: ${data.error || 'Unknown error'}`);
            }
        }
    }

    useEffect(() => {
        if (!isWorkerRunning || evaluatingIndexAI >= articles.length) {
            setIsWorkerRunning(false);
            workerRunningRef.current = false;
            return;
        }

        if (workerRunningRef.current) return;
        workerRunningRef.current = true;

        const processNextArticle = async () => {
            const targetArticle = articles[evaluatingIndexAI];
            try {
                const response = await fetch(`http://localhost:8000/api/article/${targetArticle.id}/`, {
                    method: 'PUT',
                    headers: getHeaders(),
                    credentials: 'include'
                });

                if (response.ok) {
                    const evaluatedData = await response.json();
                    if (evaluatedData.relevant) {
                        setScreenedArticles(prev => [...prev, evaluatedData]);
                    }
                }
            } catch (err) {
                console.error(`Ollama evaluation failed for ID ${targetArticle.id}:`, err);
            } finally {
                workerRunningRef.current = false;
                setEvaluatingIndexAI(prev => prev + 1);
            }
        };

        processNextArticle();
    }, [isWorkerRunning, evaluatingIndexAI, articles, token]);

    const handleSearch = async (e) => {
        e.preventDefault();
        if (!keywords) return;
        setLoading(true);
        setArticles([]);
        setScreenedArticles([]);
        setEvaluatingIndexAI(0);
        setIsWorkerRunning(false);
        workerRunningRef.current = false;

        try {
        const response = await fetch('http://localhost:8000/api/search/start/', {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify({ keywords:keywords, main_concept: mainConcept }),
            credentials: 'include'  
        });
        const data = await response.json();
        if (response.ok) {
            setArticles(data.articles || []);
            setSearchDone(true);
            setIsWorkerRunning(true);
        } else {
            alert(data.error || 'Search routing failure');
        }
        } catch (err) {
          alert('Local hardware runtime execution error.');
        } finally {
          setLoading(false);
        }
    };
    return (
  <div className="container-fluid max-w-7xl mx-auto py-4 px-0 ">
    <div className="row g-5 align-items-start">
      <div className="col-12 col-lg-5 d-flex flex-column gap-2 pe-3">
        <div className="card shadow-sm border-0">
          <div className="card-body p-4 pt-3">
            <h5 className="fw-bold mb-4 text-start">Literature Search</h5>
            <form onSubmit={handleSearch}>
              <div className="row g-3">
                <div className="col-12">
                  <label className="form-label text-secondary fw-semibold small text-uppercase text-start d-block">
                    Search Query
                  </label>
                  <input 
                    type="text" 
                    placeholder='e.g., ("deep learning" OR "nlp") -crypto' 
                    value={keywords} 
                    onChange={e => setKeywords(e.target.value)} 
                    className="form-control" 
                    required 
                    disabled={loading} 
                  />
                </div>
                <div className="col-12">
                  <label className="form-label text-secondary fw-semibold small text-uppercase text-start d-block">
                    Main Concept
                  </label>
                  <input 
                    type="text" 
                    placeholder='The main concept which must be included in the abstract or title' 
                    value={mainConcept} 
                    onChange={e => setMainConcept(e.target.value)} 
                    className="form-control" 
                    disabled={loading} 
                  />
                </div>
              </div>
              <div className="mt-4 text-start">
                <button type="submit" disabled={loading} className="btn btn-dark px-4 py-2 fw-semibold">
                  {loading ? 'Searching...' : 'Search & Load Abstracts'}
                </button>
              </div>
            </form>
          </div>
        </div>

        <div className="card screening-card bg-white p-4 border-0 shadow-sm">
          <h5 className="fw-bold mb-3 text-start">
            Approved Bibliography ({bibliography.length})
          </h5>
          
          <div className="d-flex flex-column gap-2 overflow-y-auto pe-1 text-start bib-scroll-container">
            {bibliography.length === 0 ? (
              <p className="small text-muted fst-italic mb-0">
                No papers approved yet.
              </p>
            ) : (
              bibliography.map((item, idx) => (
                <div 
                  key={idx} 
                  className="bib-item p-3 bg-light rounded border small text-start"
                >
                  <p className="fw-semibold text-dark mb-1">{item.title}</p>
                  <p className="text-secondary mb-0 font-size-sm-custom">
                    {item.authors}
                  </p>
                  <p className="text-secondary mb-0 font-size-sm-custom">
                    {item.publication_date}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

      <div className="col-12 col-lg-7 ps-3">
        {loading && !searchDone && (
          <div className="p-4 bg-white rounded shadow-sm border-0 text-start">
            <p className="h5 fw-bold mb-0 text-primary">Fetching articles...</p>
          </div>
        )}

        {!loading && isWorkerRunning && screenedArticles.length === 0 && (
            <div className="p-4 bg-white rounded shadow-sm border-0 text-start">
                <div className="d-flex align-items-center gap-3">
                    <div className="spinner-border text-indigo" role="status"></div>
                    <div>
                        <p className="h5 fw-bold mb-1 text-dark">Processing articles with Llama3...</p>
                        <p className="small text-muted mb-0">Analyzing paper {evaluatingIndexAI + 1} of {articles.length}. Matches will appear here shortly.</p>
                    </div>
                </div>
            </div>
        )}


        {!loading && screenedArticles.length > 0 && (
          
          <div className="w-100 text-start">
            <ReviewCard
              article={screenedArticles[0]} 
              onArticleAction={handleArticleAction} 
              onAddRelatedWorks={handleAddRelatedWorks} 
              articleCountText={`Article ${evaluatingIndexUser + 1} of ${articles.length}`}
              token={token} 
            />
          </div>
        )}

        {!loading && !isWorkerRunning && articles.length > 0 && screenedArticles.length === 0 && (
            <div className="p-4 bg-white rounded border shadow-sm text-start">
                <div className="border-bottom pb-3 mb-4">
                    <h4 className="fw-bold text-dark mb-1">Review Session Complete!</h4>
                    <p className="text-muted small mb-0">Below is the complete list of compiled and approved reference documents.</p>
                </div>

                <BibliographyOverview 
                  bibliography={bibliography} 
                  onRemoveArticle={handleRemoveFromBibliography}
                  onApproveArticle={handleApproveArticle}
                />
            </div>
        )}

        {!loading && articles.length === 0 && (
          <div className="p-5 bg-white border border-secondary-subtle w-100 text-start empty-queue-box">
            <p className="text-secondary small mb-0">
              Review queue empty. Start a Boolean query to generate overviews of relevant research.
            </p>
          </div>
        )}
      </div>

    </div>
  </div>
)
}
