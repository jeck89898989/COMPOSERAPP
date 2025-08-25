class LibraryManager {
    constructor() {
        this.templateManager = new window.TemplateManager();
        this.isLoaded = false;
    }

    async load() {
        if (!this.isLoaded) {
            await this.templateManager.renderTemplate('library', 'library');
            this.initializeEventListeners();
            this.isLoaded = true;
        }
        this.filterLibrary();
    }

    initializeEventListeners() {
        document.getElementById('searchInput').addEventListener('input', () => this.filterLibrary());
        document.getElementById('filterKey').addEventListener('change', () => this.filterLibrary());
        document.getElementById('filterEffect').addEventListener('change', () => this.filterLibrary());
        document.getElementById('filterStatus').addEventListener('change', () => this.filterLibrary());
        document.getElementById('filterMemory').addEventListener('change', () => this.filterLibrary());
    }

    filterLibrary() {
        const searchTerm = document.getElementById('searchInput').value;
        const filters = {
            key: document.getElementById('filterKey').value,
            effectGroup: document.getElementById('filterEffect').value,
            practiceStatus: document.getElementById('filterStatus').value,
            memorized: document.getElementById('filterMemory').value === '' ? undefined : document.getElementById('filterMemory').value === 'true'
        };
        
        const progressions = window.storage.searchProgressions(searchTerm, filters);
        this.displayProgressions(progressions);
    }

    displayProgressions(progressions) {
        const grid = document.getElementById('libraryGrid');
        
        if (progressions.length === 0) {
            grid.innerHTML = '<p>No progressions found. Create your first progression in the Compose tab!</p>';
            return;
        }

        grid.innerHTML = progressions.map(progression => `
            <div class="progression-card">
                <div class="card-header">
                    <div>
                        <div class="id-display">${progression.id} <span class="version-badge">v${progression.version || '0.1'}</span></div>
                        <h3 class="card-title">${progression.title}</h3>
                        <div class="working-filename">${progression.workingFilename}</div>
                    </div>
                    <div class="card-meta">
                        Created: ${new Date(progression.createdAt).toLocaleDateString()}
                        ${progression.parentVersionId ? '<br>Evolved from: v' + (parseFloat(progression.version) - 0.1).toFixed(1) : ''}
                    </div>
                </div>
                
                <div class="chord-sequence">
                    ${progression.chords.join(' - ')}
                </div>
                
                ${progression.versionChanges ? `
                <details class="card-details-section">
                    <summary>Version Changes</summary>
                    <div class="version-changes">
                        <p><strong>What:</strong> ${progression.versionChanges.whatChanged}</p>
                        <p><strong>Why:</strong> ${progression.versionChanges.whyChanged}</p>
                        <p><strong>Effect Added:</strong> ${progression.versionChanges.effectAdded}</p>
                    </div>
                </details>
                ` : ''}
                
                <details class="card-details-section">
                    <summary>Musical & Guitar Details</summary>
                    <div class="card-sections">
                        <div class="card-section">
                            <h4>Musical Details</h4>
                            <div class="metadata-grid">
                                <div class="metadata-item">
                                    <strong>Key/Mode</strong>
                                    ${progression.key} ${progression.mode}
                                </div>
                                <div class="metadata-item">
                                    <strong>Tempo/Meter</strong>
                                    ${progression.tempo} BPM, ${progression.meter}
                                </div>
                                <div class="metadata-item">
                                    <strong>Feel</strong>
                                    ${progression.feel}
                                </div>
                                <div class="metadata-item">
                                    <strong>Effect Group</strong>
                                    ${progression.effectGroup}
                                </div>
                                ${progression.romanProgression ? `
                                <div class="metadata-item">
                                    <strong>Roman Progression</strong>
                                    ${progression.romanProgression}
                                </div>
                                ` : ''}
                                <div class="metadata-item">
                                    <strong>Form</strong>
                                    ${progression.form}
                                </div>
                            </div>
                        </div>
                        
                        <div class="card-section">
                            <h4>Guitar Setup</h4>
                            <div class="metadata-grid">
                                <div class="metadata-item">
                                    <strong>Tuning</strong>
                                    ${progression.tuning}
                                </div>
                                <div class="metadata-item">
                                    <strong>Capo</strong>
                                    ${progression.capo}
                                </div>
                                <div class="metadata-item">
                                    <strong>Position</strong>
                                    ${progression.fretPositions}
                                </div>
                                ${progression.voicingShapes.length > 0 ? `
                                <div class="metadata-item">
                                    <strong>CAGED Shapes</strong>
                                    ${progression.voicingShapes.join(', ')}
                                </div>
                                ` : ''}
                                ${progression.strumPattern ? `
                                <div class="metadata-item">
                                    <strong>Strum Pattern</strong>
                                    ${progression.strumPattern}
                                </div>
                                ` : ''}
                            </div>
                        </div>
                    </div>
                </details>

                ${progression.tags.length > 0 ? `
                <div class="card-tags">
                    ${progression.tags.map(tag => `<span class="tag">${tag}</span>`).join('')}
                </div>
                ` : ''}
                
                ${progression.notes ? `
                <details class="card-details-section">
                    <summary>Notes</summary>
                    <p class="card-notes">${progression.notes}</p>
                </details>
                ` : ''}
                
                <div class="card-stats">
                    <div class="metadata-grid">
                        <div class="metadata-item">
                            <strong>Practice Status</strong>
                            ${progression.practiceStatus}
                        </div>
                        <div class="metadata-item">
                            <strong>Practice Count</strong>
                            ${progression.practiceCount || 0} times
                        </div>
                        <div class="metadata-item">
                            <strong>Difficulty</strong>
                            ${progression.difficulty}
                        </div>
                        ${progression.nextReview ? `
                        <div class="metadata-item">
                            <strong>Next Review</strong>
                            ${new Date(progression.nextReview).toLocaleDateString()}
                        </div>
                        ` : ''}
                    </div>
                </div>

                <div class="card-actions">
                    <button class="action-btn" onclick="app.editProgression('${progression.id}')">Edit</button>
                    <button class="action-btn" onclick="app.practiceProgression('${progression.id}')">Practice</button>
                    <button class="action-btn" onclick="app.showVersionHistory('${progression.id}')">Version History</button>
                    <button class="action-btn" onclick="app.createVersion('${progression.id}')">Create New Version</button>
                    <button class="action-btn ${progression.memorized ? 'memorized' : ''}" 
                            onclick="app.toggleMemorized('${progression.id}')">
                        ${progression.memorized ? '✓ Memorized' : 'Mark Memorized'}
                    </button>
                    <button class="action-btn delete" onclick="app.deleteProgression('${progression.id}')">Delete</button>
                </div>
            </div>
        `).join('');
    }

    toggleMemorized(id) {
        window.storage.toggleMemorized(id);
        this.load();
    }

    deleteProgression(id) {
        if (confirm('Are you sure you want to delete this progression?')) {
            window.storage.deleteProgression(id);
            this.load();
        }
    }
}

window.LibraryManager = LibraryManager;

