class ChordProgressionApp {
    constructor() {
        this.templateManager = new window.TemplateManager();
        this.tabManager = new window.TabManager();
        this.composeManager = new window.ComposeManager();
        this.libraryManager = new window.LibraryManager();
        this.practiceManager = new window.PracticeManager();
        this.workflowManager = new window.WorkflowManager();
        this.memorizationManager = new window.MemorizationManager();
        this.progressManager = new window.ProgressManager();
        
        // Add sample progressions if not already added
        window.storage.addSampleProgressions();

        this.loadInitialData();
    }

    async handleTabSwitch(tabName) {
        // Load templates and data for specific tabs
        switch (tabName) {
            case 'compose':
                await this.composeManager.load();
                break;
            case 'library':
                await this.libraryManager.load();
                break;
            case 'practice':
                await this.practiceManager.load();
                break;
            case 'progress':
                await this.progressManager.load();
                break;
            case 'workflow':
                await this.workflowManager.load();
                break;
            case 'memorization':
                await this.memorizationManager.load();
                break;
        }
    }

    // Proxy methods for backwards compatibility with HTML onclick handlers
    editProgression(id) {
        // TODO: Implement edit functionality
        console.log('Edit progression:', id);
    }

    practiceProgression(id) {
        this.practiceManager.practiceProgression(id);
    }

    toggleMemorized(id) {
        this.libraryManager.toggleMemorized(id);
    }

    deleteProgression(id) {
        this.libraryManager.deleteProgression(id);
    }

    showVersionHistory(id) {
        const versions = window.storage.getVersionHistory(id);
        this.displayVersionHistoryModal(versions);
    }

    createVersion(id) {
        const progression = window.storage.getProgression(id);
        const suggestions = window.storage.getReharmonizationSuggestions(progression);
        this.displayCreateVersionModal(id, suggestions);
    }

    displayVersionHistoryModal(versions) {
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.style.display = 'flex';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3>Version History</h3>
                    <button class="close-modal">&times;</button>
                </div>
                <div class="version-timeline">
                    ${versions.map(version => `
                        <div class="version-item">
                            <div class="version-marker">v${version.version}</div>
                            <div class="version-content">
                                <h4>${version.title}</h4>
                                <div class="version-meta">${new Date(version.createdAt).toLocaleDateString()}</div>
                                ${version.versionChanges ? `
                                    <div class="version-changes">
                                        <p><strong>Changes:</strong> ${version.versionChanges.whatChanged}</p>
                                        <p><strong>Reason:</strong> ${version.versionChanges.whyChanged}</p>
                                        <p><strong>Effect:</strong> ${version.versionChanges.effectAdded}</p>
                                    </div>
                                ` : '<p><em>Initial version</em></p>'}
                                <div class="chord-sequence">${version.chords.join(' - ')}</div>
                                <button class="action-btn" onclick="app.practiceProgression('${version.id}')">Practice This Version</button>
                            </div>
                        </div>
                    `).join('')}
                </div>
                <div class="modal-actions">
                    <button class="control-btn" onclick="this.closest('.modal').remove()">Close</button>
                </div>
            </div>
        `;
        
        modal.querySelector('.close-modal').onclick = () => modal.remove();
        document.body.appendChild(modal);
    }

    displayCreateVersionModal(parentId, suggestions) {
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.style.display = 'flex';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3>Create New Version</h3>
                    <button class="close-modal">&times;</button>
                </div>
                
                <div class="version-form">
                    <div class="form-group">
                        <label>What Changed:</label>
                        <input type="text" id="whatChanged" placeholder="e.g., Added bVI → V progression in bars 14-15">
                    </div>
                    
                    <div class="form-group">
                        <label>Why This Change:</label>
                        <input type="text" id="whyChanged" placeholder="e.g., To intensify the pre-chorus buildup">
                    </div>
                    
                    <div class="form-group">
                        <label>Harmonic Effect Added:</label>
                        <select id="effectAdded">
                            <option value="">Select an effect...</option>
                            <option value="Modal Color">Modal Color (borrowed chords)</option>
                            <option value="Chromatic Voice Leading">Chromatic Voice Leading</option>
                            <option value="Secondary Dominants">Secondary Dominants</option>
                            <option value="Tritone Substitution">Tritone Substitution</option>
                            <option value="Pedal Point">Pedal Point</option>
                            <option value="Reharmonization">Reharmonization</option>
                        </select>
                    </div>
                    
                    <div class="form-group">
                        <label>New Title (optional):</label>
                        <input type="text" id="newTitle" placeholder="Leave blank to keep original title">
                    </div>
                    
                    <div class="form-group">
                        <label>Updated Chord Progression:</label>
                        <input type="text" id="newChords" placeholder="Enter new chord sequence">
                    </div>
                    
                    <div class="form-group">
                        <label>Updated Roman Progression:</label>
                        <input type="text" id="newRomanProgression" placeholder="Enter new Roman numeral sequence">
                    </div>
                    
                    <div class="form-group">
                        <label>Additional Notes:</label>
                        <textarea id="versionNotes" placeholder="Detailed description of changes..."></textarea>
                    </div>
                </div>
                
                <div class="reharmonization-suggestions">
                    <h4>Reharmonization Ideas:</h4>
                    <div class="suggestion-grid">
                        ${suggestions.map(suggestion => `
                            <div class="suggestion-card" onclick="app.applySuggestion('${suggestion.type}')">
                                <h5>${suggestion.name}</h5>
                                <p>${suggestion.description}</p>
                                <ul>
                                    ${suggestion.changes.map(change => `<li>${change}</li>`).join('')}
                                </ul>
                            </div>
                        `).join('')}
                    </div>
                </div>
                
                <div class="modal-actions">
                    <button class="primary-btn" onclick="app.saveNewVersion('${parentId}')">Create Version</button>
                    <button class="control-btn" onclick="this.closest('.modal').remove()">Cancel</button>
                </div>
            </div>
        `;
        
        modal.querySelector('.close-modal').onclick = () => modal.remove();
        document.body.appendChild(modal);
    }

    applySuggestion(suggestionType) {
        // Apply suggestion templates to form fields
        const suggestions = {
            'chorus_reharmonization': {
                whatChanged: 'Reharmonized chorus with modal interchange',
                whyChanged: 'To add emotional depth and contrast',
                effectAdded: 'Modal Color'
            },
            'bass_inversion': {
                whatChanged: 'Added bass inversions for smoother voice leading',
                whyChanged: 'To create more sophisticated bass movement',
                effectAdded: 'Chromatic Voice Leading'
            },
            'cadential_alteration': {
                whatChanged: 'Changed the final cadence type',
                whyChanged: 'To achieve a more ambiguous or stronger ending',
                effectAdded: 'Cadential Variation'
            },
            'pedal_points': {
                whatChanged: 'Introduced a tonic pedal point in the verse',
                whyChanged: 'To add harmonic stability and texture',
                effectAdded: 'Pedal Point'
            },
            'parallel_minor': {
                whatChanged: 'Switched to parallel minor for the bridge section',
                whyChanged: 'To create a darker, more contrasting mood',
                effectAdded: 'Modal Color'
            },
            'tritone_substitution': {
                whatChanged: 'Replaced V with ♭II7 in final cadence',
                whyChanged: 'To add jazz sophistication to the ending',
                effectAdded: 'Tritone Substitution'
            }
        };
        
        const suggestion = suggestions[suggestionType];
        if (suggestion) {
            document.getElementById('whatChanged').value = suggestion.whatChanged;
            document.getElementById('whyChanged').value = suggestion.whyChanged;
            document.getElementById('effectAdded').value = suggestion.effectAdded;
        }
    }

    saveNewVersion(parentId) {
        const changes = {
            whatChanged: document.getElementById('whatChanged').value,
            whyChanged: document.getElementById('whyChanged').value,
            effectAdded: document.getElementById('effectAdded').value,
            newTitle: document.getElementById('newTitle').value,
            newChords: document.getElementById('newChords').value ? 
                document.getElementById('newChords').value.split(/[,\s-]+/).filter(c => c.trim()) : null,
            newRomanProgression: document.getElementById('newRomanProgression').value,
            notes: document.getElementById('versionNotes').value
        };
        
        if (!changes.whatChanged || !changes.whyChanged) {
            alert('Please describe what changed and why.');
            return;
        }
        
        const newVersion = window.storage.createNewVersion(parentId, changes);
        if (newVersion) {
            alert(`New version v${newVersion.version} created successfully!`);
            document.querySelector('.modal').remove();
            this.libraryManager.load(); // Refresh library
        }
    }

    async loadInitialData() {
        // Load the initial compose tab
        await this.composeManager.load();
        await this.progressManager.load();
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.app = new ChordProgressionApp();
});