class PracticeManager {
    constructor() {
        this.templateManager = new window.TemplateManager();
        this.isLoaded = false;
        this.practiceTimer = null;
        this.practicePosition = 0;
        this.practiceProgression = null;
        this.isPlaying = false;
    }

    async load() {
        if (!this.isLoaded) {
            await this.templateManager.renderTemplate('practice', 'practice');
            this.initializeEventListeners();
            this.isLoaded = true;
        }
        
        const select = document.getElementById('practiceSelect');
        const progressions = window.storage.getAllProgressions();
        
        select.innerHTML = '<option value="">Select a progression to practice</option>' +
            progressions.map(p => `<option value="${p.id}">${p.title} (${p.key})</option>`).join('');
    }

    initializeEventListeners() {
        document.getElementById('practiceSelect').addEventListener('change', (e) => this.selectProgression(e.target.value));
        document.getElementById('playBtn').addEventListener('click', () => this.startPractice());
        document.getElementById('pauseBtn').addEventListener('click', () => this.pausePractice());
        document.getElementById('resetBtn').addEventListener('click', () => this.resetPractice());
        document.getElementById('tempoSlider').addEventListener('input', (e) => this.updateTempo(e.target.value));
        document.getElementById('hideChords').addEventListener('change', (e) => this.toggleHideChords(e.target.checked));
        document.getElementById('loopMode').addEventListener('change', (e) => this.toggleLoop(e.target.checked));
        document.getElementById('savePracticeSessionBtn').addEventListener('click', () => this.savePracticeSession());
    }

    selectProgression(id) {
        if (!id) {
            document.getElementById('practiceContent').style.display = 'none';
            document.getElementById('practiceChecklistContainer').style.display = 'none';
            return;
        }

        this.practiceProgression = window.storage.getProgression(id);
        if (!this.practiceProgression) return;

        document.getElementById('practiceContent').style.display = 'block';
        document.getElementById('practiceChecklistContainer').style.display = 'block';
        document.getElementById('currentTempo').textContent = this.practiceProgression.tempo;
        document.getElementById('tempoSlider').value = this.practiceProgression.tempo;
        
        this.resetChecklist();
        this.displayChords();
        this.resetPractice();
    }

    displayChords() {
        if (!this.practiceProgression) return;

        const display = document.getElementById('chordDisplay');
        const hideChords = document.getElementById('hideChords').checked;
        
        display.innerHTML = `
            <div class="current-chord" id="currentChord">
                ${hideChords ? '?' : this.practiceProgression.chords[0] || ''}
            </div>
            <div class="chord-sequence-display">
                ${this.practiceProgression.chords.map((chord, index) => `
                    <div class="chord-item ${index === 0 ? 'active' : ''} ${hideChords ? 'hidden' : ''}"
                         data-chord-index="${index}">
                        ${hideChords ? '?' : chord}
                    </div>
                `).join('')}
            </div>
        `;
    }

    startPractice() {
        if (!this.practiceProgression || this.isPlaying) return;

        this.isPlaying = true;
        
        const tempo = parseInt(document.getElementById('tempoSlider').value);
        const beatInterval = (60 / tempo) * 1000;
        
        window.metronome.setTempo(tempo);
        window.metronome.setTimeSignature(this.practiceProgression.timeSignature);
        window.metronome.start();
        
        this.practiceTimer = setInterval(() => {
            this.advancePractice();
        }, beatInterval * 4); // Advance every 4 beats (1 measure)
        
        this.updateProgressBar();
    }

    advancePractice() {
        if (!this.practiceProgression) return;

        this.practicePosition = (this.practicePosition + 1) % this.practiceProgression.chords.length;
        
        if (this.practicePosition === 0 && !document.getElementById('loopMode').checked) {
            this.pausePractice();
            return;
        }

        this.highlightCurrentChord();
        this.updateProgressBar();
    }

    highlightCurrentChord() {
        const hideChords = document.getElementById('hideChords').checked;
        const currentChord = this.practiceProgression.chords[this.practicePosition];
        
        document.getElementById('currentChord').textContent = hideChords ? '?' : currentChord;
        
        document.querySelectorAll('.chord-item').forEach((item, index) => {
            item.classList.toggle('active', index === this.practicePosition);
        });
    }

    updateProgressBar() {
        const progress = ((this.practicePosition + 1) / this.practiceProgression.chords.length) * 100;
        document.getElementById('progressFill').style.width = `${progress}%`;
    }

    pausePractice() {
        this.isPlaying = false;
        window.metronome.stop();
        
        if (this.practiceTimer) {
            clearInterval(this.practiceTimer);
            this.practiceTimer = null;
        }
    }

    resetPractice() {
        this.pausePractice();
        this.practicePosition = 0;
        this.highlightCurrentChord();
        this.updateProgressBar();
    }

    updateTempo(tempo) {
        document.getElementById('currentTempo').textContent = tempo;
        window.metronome.setTempo(parseInt(tempo));
    }

    toggleHideChords(hide) {
        this.displayChords();
    }

    toggleLoop(loop) {
        // Loop setting is checked in advancePractice()
    }

    savePracticeSession() {
        if (!this.practiceProgression) return;

        const checklistItems = document.querySelectorAll('#practiceChecklist input[type="checkbox"]');
        const checklistData = {};
        let itemsChecked = 0;
        checklistItems.forEach(item => {
            checklistData[item.dataset.check] = item.checked;
            if (item.checked) itemsChecked++;
        });

        const notes = prompt(`Practice session for "${this.practiceProgression.title}" complete!\n${itemsChecked} of ${checklistItems.length} checklist items completed.\n\nAdd any notes for this session:`);

        window.storage.incrementPracticeCount(this.practiceProgression.id);
        window.storage.incrementSessionCount();
        window.storage.savePracticeSession(this.practiceProgression.id, {
            checklist: checklistData,
            notes: notes || ''
        });
        
        alert('Practice session saved!');
        this.resetChecklist();
    }

    resetChecklist() {
        document.querySelectorAll('#practiceChecklist input[type="checkbox"]').forEach(checkbox => {
            checkbox.checked = false;
        });
    }

    practiceProgression(id) {
        window.app.switchTab('practice');
        setTimeout(() => {
            document.getElementById('practiceSelect').value = id;
            this.selectProgression(id);
        }, 100);
    }
}

window.PracticeManager = PracticeManager;