class ProgressManager {
    constructor() {
        this.templateManager = new window.TemplateManager();
        this.isLoaded = false;
    }

    async load() {
        if (!this.isLoaded) {
            await this.templateManager.renderTemplate('progress', 'progress');
            this.isLoaded = true;
        }
        
        const stats = window.storage.getStats();
        
        document.getElementById('totalProgressions').textContent = stats.total;
        document.getElementById('memorizedCount').textContent = stats.memorized;
        document.getElementById('practiceSessionsCount').textContent = stats.practiceSessions;
        
        this.displayProgressList();
    }

    displayProgressList() {
        const progressions = window.storage.getAllProgressions();
        const container = document.getElementById('progressList');
        
        const sortedProgressions = progressions.sort((a, b) => {
            if (a.memorized !== b.memorized) return a.memorized ? -1 : 1;
            return (b.practiceCount || 0) - (a.practiceCount || 0);
        });

        container.innerHTML = `
            <h3>Your Progressions</h3>
            ${sortedProgressions.map(progression => `
                <div class="progress-item">
                    <div class="progress-info">
                        <h4>${progression.title}</h4>
                        <div class="progress-details">
                            ${progression.key} • Practiced ${progression.practiceCount || 0} times
                            ${progression.memorized ? ' • ✓ Memorized' : ''}
                        </div>
                    </div>
                    <div class="progress-actions">
                        <button onclick="app.practiceManager.practiceProgression(${progression.id})" class="action-btn">Practice</button>
                    </div>
                </div>
            `).join('')}
        `;
    }
}

window.ProgressManager = ProgressManager;