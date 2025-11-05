const form=document.getElementById('search-form');
const input=document.getElementById('query-input');
const resultsDiv=document.getElementById('results');
const spinner=document.getElementById('spinner');

form.addEventListener('submit',async(e)=>{
    e.preventDefault();

    const query=input.value.trim();
    if(!query) return;

    resultsDiv.innerHTML="";
    spinner.classList.remove("hidden");  

    try{
        const res=await fetch("/search",{
            method:"POST",
            headers:{"content-type":"application/json"},
            body:JSON.stringify({query}),
        });

        if(!res.ok) throw new Error(`Server error: ${res.status}`);

        const {results}=await res.json();

        spinner.classList.add("hidden");

        // update results counter (element exists in index.html)
        const resultsCount = document.getElementById('resultsCount');
        if(resultsCount) resultsCount.textContent = String(results.length);

        if(results.length===0){
            const popularTags = ['array','arrays','dynamic programming','binary search','graph','tree','sorting','two pointers','dp','greedy','stack','heap','matrix','hashmap','prefix sum'];

            function levenshtein(a,b){
                if(a===b) return 0;
                const m=a.length, n=b.length;
                if(m===0) return n;
                if(n===0) return m;
                const v=new Array(n+1).fill(0).map((_,i)=>i);
                for(let i=1;i<=m;i++){
                    let prev=i;
                    for(let j=1;j<=n;j++){
                        const cur = v[j];
                        const cost = a[i-1]===b[j-1] ? 0 : 1;
                        v[j] = Math.min(v[j]+1, v[j-1]+1, prev+cost);
                        prev = cur;
                    }
                }
                return v[n];
            }

            function bestSuggestion(q){
                let best=null, bestd=Infinity;
                for(const t of popularTags){
                    const d = levenshtein(q, t);
                    if(d < bestd){ best = t; bestd = d; }
                }
                return bestd <= 3 ? best : null;
            }

            const suggestion = bestSuggestion(query.toLowerCase());

            resultsDiv.innerHTML = `
                <div class="no-results">
                  <p class="no-results-title">No results found for <strong>${escapeHtml(query)}</strong>.</p>
                  ${suggestion ? `<p class="did-you-mean">Did you mean <button class="suggest-btn" data-term="${suggestion}">${escapeHtml(suggestion)}</button>?</p>` : ''}
                  <p class="help">Try different keywords, remove typos, or use broader tags.</p>
                  <div class="popular-chips"><span class="chips-label">Try:</span>
                    ${popularTags.slice(0,8).map(t=>`<button class="chip" data-term="${t}">${escapeHtml(t)}</button>`).join('')}
                  </div>
                </div>
            `;

            return;
        }

        resultsDiv.innerHTML=results
        .map((r,i)=>{
            // ensure description safe and trimmed
            const desc = (r.description || "").replace(/\s+/g,' ').trim();
            const platform = (r.platform || "unknown").toLowerCase();
            const logo = `assets/logos/${platform}.png`;
            const viewUrl = r.url || '#';

            // compact excerpt (server already provides description; clamp using CSS)
            return `
                <div class="card${i===0 ? " featured" : ""}">
                    <div class="card-header">
                        <img src="${logo}" alt="${platform} logo" class="platform-logo" onerror="this.style.display='none'"/>
                        <div class="card-meta" style="flex:1">
                            <a class="card-title" href="${viewUrl}" target="_blank" rel="noopener noreferrer">${escapeHtml(r.title || 'Untitled')}</a>
                        </div>
                        <div class="card-action">
                            <a class="view-link" href="${viewUrl}" target="_blank" rel="noopener noreferrer">View Problem ↗</a>
                        </div>
                    </div>
                    <div class="card-desc">${escapeHtml(desc || 'No description available.')}</div>
                </div>
            `;
        })

        .join("");
    } catch(err){
        spinner.classList.add("hidden");
        console.error(err);
        resultsDiv.innerHTML=`<p>Error: ${err.message}</p>`;
    }
});

resultsDiv.addEventListener('click', (ev) => {
    const btn = ev.target.closest && ev.target.closest('.suggest-btn, .chip');
    if(!btn) return;
    const term = btn.getAttribute('data-term');
    if(!term) return;
    input.value = term;
    // re-run the search programmatically
    form.requestSubmit();
});

function escapeHtml(s){
  return String(s || '').replace(/[&<>"']/g, (c) => ({
      '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  }[c]));
}