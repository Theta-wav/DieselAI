document.addEventListener('DOMContentLoaded', async () => {
    const grid = document.getElementById('article-grid');
    const filterBar = document.getElementById('filter-bar');
    const loadMoreWrap = document.getElementById('load-more-wrap');
    const loadMoreBtn = document.getElementById('load-more-btn');

    const ARTICLES_PER_PAGE = 12;
    let currentPage = 1;
    let allArticles = [];
    let filteredArticles = [];
    let activeFilter = 'all';

    try {
        const response = await fetch('data/articles.json');
        allArticles = await response.json();

        // Reverse so newest is first
        allArticles = allArticles.slice().reverse();
        filteredArticles = [...allArticles];

        // ── Stats Bar ────────────────────────────────────────
        const articleCount = allArticles.length;
        let totalMins = 0;
        allArticles.forEach(a => {
            const match = (a.readTime || '').match(/(\d+)/);
            if (match) totalMins += parseInt(match[1]);
        });
        const totalHrs = (totalMins / 60).toFixed(1);

        function animateCounter(el, target, duration = 1200) {
            let start = 0;
            const step = Math.max(1, Math.ceil(target / (duration / 16)));
            const timer = setInterval(() => {
                start += step;
                if (start >= target) { el.textContent = target; clearInterval(timer); }
                else el.textContent = start;
            }, 16);
        }

        const statArticles = document.getElementById('stat-articles');
        const statReadtime = document.getElementById('stat-readtime');
        if (statArticles) animateCounter(statArticles, articleCount);
        if (statReadtime) statReadtime.textContent = totalHrs + 'h';

        // ── Category Filters ──────────────────────────────────
        const tags = new Set();
        allArticles.forEach(a => {
            if (a.tag) tags.add(a.tag);
        });

        // Add "All" button
        const allBtn = document.createElement('button');
        allBtn.className = 'filter-btn active';
        allBtn.textContent = `All (${allArticles.length})`;
        allBtn.dataset.filter = 'all';
        filterBar.appendChild(allBtn);

        // Add tag buttons (limit to top 8 for cleanliness)
        const tagCounts = {};
        allArticles.forEach(a => {
            if (a.tag) tagCounts[a.tag] = (tagCounts[a.tag] || 0) + 1;
        });
        const sortedTags = Object.entries(tagCounts)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 8);

        sortedTags.forEach(([tag, count]) => {
            const btn = document.createElement('button');
            btn.className = 'filter-btn';
            btn.textContent = `${tag} (${count})`;
            btn.dataset.filter = tag;
            filterBar.appendChild(btn);
        });

        // Filter click handlers
        filterBar.addEventListener('click', (e) => {
            if (!e.target.classList.contains('filter-btn')) return;
            filterBar.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            activeFilter = e.target.dataset.filter;

            if (activeFilter === 'all') {
                filteredArticles = [...allArticles];
            } else {
                filteredArticles = allArticles.filter(a => a.tag === activeFilter);
            }

            currentPage = 1;
            grid.innerHTML = '';
            renderPage();
        });

        // ── Render Articles ────────────────────────────────────
        function renderPage() {
            const start = (currentPage - 1) * ARTICLES_PER_PAGE;
            const end = start + ARTICLES_PER_PAGE;
            const pageArticles = filteredArticles.slice(start, end);

            pageArticles.forEach((article, index) => {
                const card = document.createElement('div');
                card.className = 'card';
                card.style.animation = `fadeUp 0.5s ease forwards ${index * 0.08 + 0.1}s`;
                card.style.opacity = '0';

                card.innerHTML = `
                    <span class="card-tag">${article.tag || 'AI'}</span>
                    <h3>${article.title}</h3>
                    <p>${article.excerpt || ''}</p>
                    <div class="card-footer">
                        <span>${article.date || ''} · ${article.readTime || ''}</span>
                        <span class="card-cta">Read →</span>
                    </div>
                `;

                card.addEventListener('click', () => {
                    window.location.href = `article.html?slug=${encodeURIComponent(article.slug)}`;
                });

                grid.appendChild(card);
            });

            // Show/hide load more
            if (end < filteredArticles.length) {
                loadMoreWrap.style.display = 'block';
            } else {
                loadMoreWrap.style.display = 'none';
            }
        }

        renderPage();

        // Load more
        if (loadMoreBtn) {
            loadMoreBtn.addEventListener('click', () => {
                currentPage++;
                renderPage();
            });
        }

    } catch (e) {
        console.error("Content API error: ", e);
        if (grid) grid.innerHTML = '<p style="text-align:center; color:var(--col-text-muted); grid-column: 1/-1;">Failed to load articles. Check back soon.</p>';
    }
});
