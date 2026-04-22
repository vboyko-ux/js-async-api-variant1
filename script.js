const UI = {
    input: document.getElementById('searchInput'),
    btn: document.getElementById('searchBtn'),
    loader: document.getElementById('loader'),
    errorBox: document.getElementById('errorBox'),
    results: document.getElementById('results'),
    profile: document.getElementById('userProfile'),
    repos: document.getElementById('reposList'),

    setLoading(isLoading) {
        if (isLoading) {
            this.loader.classList.remove('hidden');
            this.results.classList.add('hidden');
            this.errorBox.classList.add('hidden');
            this.btn.disabled = true;
        } else {
            this.loader.classList.add('hidden');
            this.btn.disabled = false;
        }
    },

    showError(message) {
        this.errorBox.innerText = `❌ ${message}`;
        this.errorBox.classList.remove('hidden');
        this.results.classList.add('hidden');
    },

    renderProfile(user) {
        this.profile.innerHTML = `
            <img src="${user.avatar_url}" alt="Avatar" class="avatar">
            <h2 class="profile-name">${user.name || user.login}</h2>
            <h3 class="profile-login">@${user.login}</h3>
            <p class="profile-bio">${user.bio || 'Користувач не додав опис профілю.'}</p>
            <div class="stats">
                <div><span>${user.followers}</span> followers</div>
                <div><span>${user.following}</span> following</div>
                <div><span>${user.public_repos}</span> repos</div>
            </div>
        `;
    },

    renderRepos(repos) {
        if (repos.length === 0) {
            this.repos.innerHTML = '<p style="color: #8b949e;">Немає публічних репозиторіїв.</p>';
            return;
        }

        this.repos.innerHTML = repos.map(repo => `
            <div class="repo-item">
                <a href="${repo.html_url}" target="_blank" class="repo-name">${repo.name}</a>
                <p class="repo-desc">${repo.description || 'Немає опису'}</p>
                <div class="repo-meta">
                    ${repo.language ? `<span><span class="lang-dot"></span>${repo.language}</span>` : ''}
                    <span>⭐ ${repo.stargazers_count}</span>
                    <span>🍴 ${repo.forks_count}</span>
                    <span>Оновлено: ${new Date(repo.updated_at).toLocaleDateString('uk-UA')}</span>
                </div>
            </div>
        `).join('');
    }
};

// ==========================================
// 🌐 API ЛОГІКА (Async / Await)
// ==========================================

async function fetchGitHubData(username) {
    // 1. Включаємо UI завантаження
    UI.setLoading(true);

    try {
        // 2. Робимо два запити ПАРАЛЕЛЬНО через Promise.all
        // Це економить час, бо ми не чекаємо завершення першого запиту, щоб почати другий
        const [userResponse, reposResponse] = await Promise.all([
            fetch(`https://api.github.com/users/${username}`),
            fetch(`https://api.github.com/users/${username}/repos?sort=updated&per_page=6`) // Беремо 6 останніх
        ]);

        // 3. Обробка HTTP помилок (Fetch не кидає помилку на 404, тому перевіряємо вручну)
        if (!userResponse.ok) {
            if (userResponse.status === 404) throw new Error('Користувача з таким логіном не знайдено.');
            if (userResponse.status === 403) throw new Error('Вичерпано ліміт запитів до GitHub API. Спробуйте пізніше.');
            throw new Error(`Помилка сервера: ${userResponse.status}`);
        }

        // 4. Парсимо JSON
        const userData = await userResponse.json();
        const reposData = await reposResponse.json();

        // 5. Виводимо на екран
        UI.renderProfile(userData);
        UI.renderRepos(reposData);
        UI.results.classList.remove('hidden');

    } catch (error) {
        // 6. Перехоплення всіх помилок (як мережевих, так і логічних)
        UI.showError(error.message);
    } finally {
        // 7. Вимикаємо спінер у будь-якому випадку
        UI.setLoading(false);
    }
}

// Слухачі подій
UI.btn.addEventListener('click', () => {
    const query = UI.input.value.trim();
    if (query) fetchGitHubData(query);
});

UI.input.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        const query = UI.input.value.trim();
        if (query) fetchGitHubData(query);
    }
});