class ComposeManager {
    constructor() {
        this.templateManager = new window.TemplateManager();
        this.isLoaded = false;
    }

    async load() {
        if (!this.isLoaded) {
            await this.templateManager.renderTemplate('compose', 'compose');
            this.initializeEventListeners();
            this.isLoaded = true;
        }
    }

    initializeEventListeners() {
        document.getElementById('addChordBtn').addEventListener('click', () => this.addChordInput());
        document.getElementById('removeChordBtn').addEventListener('click', () => this.removeChordInput());
        document.getElementById('saveProgressionBtn').addEventListener('click', () => this.saveProgression());
        
        // Auto-update next review date when practice status changes
        document.getElementById('practiceStatus').addEventListener('change', () => this.updateNextReview());
    }

    updateNextReview() {
        const status = document.getElementById('practiceStatus').value;
        const nextReview = document.getElementById('nextReview');
        const today = new Date();
        
        // Set default review dates based on practice status
        switch (status) {
            case 'Learning':
                today.setDate(today.getDate() + 1);
                break;
            case 'Practicing':
                today.setDate(today.getDate() + 3);
                break;
            case 'Refining':
                today.setDate(today.getDate() + 7);
                break;
            case 'Performance ready':
                today.setDate(today.getDate() + 30);
                break;
            default:
                return;
        }
        
        nextReview.value = today.toISOString().split('T')[0];
    }

    addChordInput() {
        const container = document.getElementById('chordInputs');
        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'chord-input';
        input.placeholder = `Chord ${container.children.length + 1}`;
        input.maxLength = 10;
        container.appendChild(input);
    }

    removeChordInput() {
        const container = document.getElementById('chordInputs');
        if (container.children.length > 1) {
            container.removeChild(container.lastChild);
        }
    }

    saveProgression() {
        const title = document.getElementById('progressionTitle').value.trim();
        const key = document.getElementById('progressionKey').value;
        const mode = document.getElementById('progressionMode').value;
        const tempo = parseInt(document.getElementById('progressionTempo').value);
        const timeSignature = document.getElementById('timeSignature').value;
        const feel = document.getElementById('progressionFeel').value;
        const effectGroup = document.getElementById('effectGroup').value;
        const difficulty = document.getElementById('progressionDifficulty').value;
        
        const tuning = document.getElementById('progressionTuning').value;
        const capo = document.getElementById('progressionCapo').value;
        const fretPositions = document.getElementById('fretPositions').value;
        
        const romanProgression = document.getElementById('romanProgression').value.trim();
        const form = document.getElementById('progressionForm').value;
        const cadences = document.getElementById('cadencesUsed').value.split(',').map(c => c.trim()).filter(c => c);
        const borrowedChords = document.getElementById('borrowedChords').value.split(',').map(c => c.trim()).filter(c => c);
        const substitutions = document.getElementById('substitutions').value.split(',').map(c => c.trim()).filter(c => c);
        
        const voicingShapes = Array.from(document.querySelectorAll('.caged-shape:checked')).map(cb => cb.value);
        const strumPattern = document.getElementById('strumPattern').value.trim();
        const fingerstylePattern = document.getElementById('fingerstylePattern').value.trim();
        const riffDescription = document.getElementById('riffDescription').value.trim();
        
        const practiceStatus = document.getElementById('practiceStatus').value;
        const nextReview = document.getElementById('nextReview').value;
        const tags = document.getElementById('progressionTags').value.split(',').map(t => t.trim()).filter(t => t);
        const notes = document.getElementById('progressionNotes').value.trim();
        
        const chordInputs = document.querySelectorAll('.chord-input');
        const chords = Array.from(chordInputs)
            .map(input => input.value.trim())
            .filter(chord => chord);

        if (!title || chords.length === 0) {
            alert('Please provide a title and at least one chord.');
            return;
        }

        const progression = {
            title,
            key,
            mode,
            tempo,
            timeSignature,
            feel,
            effectGroup,
            difficulty,
            tuning,
            capo,
            fretPositions,
            romanProgression,
            chords,
            form,
            cadences,
            borrowedChords,
            substitutions,
            voicingShapes,
            strumPattern,
            fingerstylePattern,
            riffDescription,
            practiceStatus,
            nextReview,
            tags,
            notes
        };

        const savedProgression = window.storage.saveProgression(progression);
        this.clearForm();
        alert(`Progression saved with ID: ${savedProgression.id}\nWorking filename: ${savedProgression.workingFilename}`);
    }

    clearForm() {
        document.getElementById('progressionTitle').value = '';
        document.getElementById('progressionTags').value = '';
        document.getElementById('progressionNotes').value = '';
        
        const container = document.getElementById('chordInputs');
        container.innerHTML = `
            <input type="text" class="chord-input" placeholder="Chord 1" maxlength="10">
            <input type="text" class="chord-input" placeholder="Chord 2" maxlength="10">
            <input type="text" class="chord-input" placeholder="Chord 3" maxlength="10">
            <input type="text" class="chord-input" placeholder="Chord 4" maxlength="10">
        `;
    }
}

window.ComposeManager = ComposeManager;