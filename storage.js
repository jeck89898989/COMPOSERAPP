class ProgressionStorage {
    constructor() {
        this.storageKey = 'chordProgressions';
        this.statsKey = 'progressionStats';
        this.counterKey = 'progressionCounter';
    }

    generateId() {
        const year = new Date().getFullYear();
        const counter = this.getNextCounter();
        return `${year}-${counter.toString().padStart(3, '0')}`;
    }

    getNextCounter() {
        const stored = localStorage.getItem(this.counterKey);
        const yearCounters = stored ? JSON.parse(stored) : {};
        const currentYear = new Date().getFullYear();
        
        if (!yearCounters[currentYear]) {
            yearCounters[currentYear] = 0;
        }
        
        yearCounters[currentYear]++;
        localStorage.setItem(this.counterKey, JSON.stringify(yearCounters));
        return yearCounters[currentYear];
    }

    generateWorkingFilename(progression) {
        const key = progression.key || 'C';
        const tempo = progression.tempo || 120;
        const effect = progression.effectGroup || 'Basic';
        const title = (progression.title || 'Untitled').replace(/\s+/g, '');
        return `${key}_${tempo}_${effect}_${title}`;
    }

    saveProgression(progression, parentVersionId = null) {
        const progressions = this.getAllProgressions();
        
        // Determine version number
        let version = '0.1';
        let parentProgression = null;
        
        if (parentVersionId) {
            parentProgression = this.getProgression(parentVersionId);
            if (parentProgression) {
                // Calculate next version
                const currentVersion = parseFloat(parentProgression.version || '0.1');
                version = (currentVersion + 0.1).toFixed(1);
            }
        }
        
        // Generate comprehensive progression object
        const enhancedProgression = {
            // Core identification
            id: this.generateId(),
            version: version,
            parentVersionId: parentVersionId,
            versionChanges: progression.versionChanges || null,
            title: progression.title || 'Untitled',
            createdAt: new Date().toISOString(),
            workingFilename: this.generateWorkingFilename(progression),
            
            // Musical metadata
            key: progression.key || 'C',
            mode: progression.mode || 'Major',
            tuning: progression.tuning || 'Standard',
            capo: progression.capo || 'None',
            tempo: progression.tempo || 120,
            meter: progression.timeSignature || '4/4',
            feel: progression.feel || 'Straight',
            effectGroup: progression.effectGroup || 'Basic',
            
            // Harmonic content
            romanProgression: progression.romanProgression || '',
            chords: progression.chords || [],
            form: progression.form || 'AABA',
            sections: progression.sections || ['Verse'],
            cadences: progression.cadences || [],
            borrowedChords: progression.borrowedChords || [],
            substitutions: progression.substitutions || [],
            modulations: progression.modulations || [],
            
            // Guitar-specific
            voicingShapes: progression.voicingShapes || [],
            fretPositions: progression.fretPositions || 'Open',
            strumPattern: progression.strumPattern || 'Basic strum',
            fingerstylePattern: progression.fingerstylePattern || '',
            riffDescription: progression.riffDescription || '',
            hookDescription: progression.hookDescription || '',
            
            // Materials and files
            recordingPath: progression.recordingPath || '',
            tabPath: progression.tabPath || '',
            leadSheetPath: progression.leadSheetPath || '',
            
            // Learning status
            practiceStatus: progression.practiceStatus || 'Not started',
            memoryStatus: progression.memoryStatus || 'Learning',
            nextReview: progression.nextReview || '',
            practiceCount: 0,
            memorized: false,
            
            // Additional metadata
            tags: progression.tags || [],
            notes: progression.notes || '',
            difficulty: progression.difficulty || 'Intermediate'
        };
        
        progressions.push(enhancedProgression);
        localStorage.setItem(this.storageKey, JSON.stringify(progressions));
        
        this.updateStats();
        return enhancedProgression;
    }

    getAllProgressions() {
        const stored = localStorage.getItem(this.storageKey);
        return stored ? JSON.parse(stored) : [];
    }

    getProgression(id) {
        const progressions = this.getAllProgressions();
        return progressions.find(p => p.id === id);
    }

    updateProgression(id, updates) {
        const progressions = this.getAllProgressions();
        const index = progressions.findIndex(p => p.id === id);
        
        if (index !== -1) {
            progressions[index] = { ...progressions[index], ...updates };
            localStorage.setItem(this.storageKey, JSON.stringify(progressions));
            this.updateStats();
        }
    }

    deleteProgression(id) {
        const progressions = this.getAllProgressions();
        const filtered = progressions.filter(p => p.id !== id);
        localStorage.setItem(this.storageKey, JSON.stringify(filtered));
        this.updateStats();
    }

    incrementPracticeCount(id) {
        const progression = this.getProgression(id);
        if (progression) {
            progression.practiceCount++;
            progression.lastPracticed = new Date().toISOString();
            this.updateProgression(id, progression);
        }
    }

    toggleMemorized(id) {
        const progression = this.getProgression(id);
        if (progression) {
            progression.memorized = !progression.memorized;
            this.updateProgression(id, progression);
        }
    }

    getStats() {
        const progressions = this.getAllProgressions();
        const totalSessions = localStorage.getItem('totalPracticeSessions') || 0;
        
        return {
            total: progressions.length,
            memorized: progressions.filter(p => p.memorized).length,
            practiceSessions: parseInt(totalSessions)
        };
    }

    updateStats() {
        // Stats are calculated dynamically from progressions
    }

    incrementSessionCount() {
        const current = parseInt(localStorage.getItem('totalPracticeSessions') || 0);
        localStorage.setItem('totalPracticeSessions', (current + 1).toString());
    }

    searchProgressions(query, filters = {}) {
        const progressions = this.getAllProgressions();
        
        return progressions.filter(progression => {
            // Text search across multiple fields
            const searchFields = [
                progression.id,
                progression.title,
                progression.key,
                progression.effectGroup,
                progression.romanProgression,
                progression.workingFilename,
                ...progression.tags,
                progression.notes
            ].join(' ').toLowerCase();
            
            const matchesQuery = !query || searchFields.includes(query.toLowerCase());
            
            // Apply filters
            const matchesKey = !filters.key || progression.key === filters.key;
            const matchesEffect = !filters.effectGroup || progression.effectGroup === filters.effectGroup;
            const matchesStatus = !filters.practiceStatus || progression.practiceStatus === filters.practiceStatus;
            const matchesMemory = filters.memorized === undefined || progression.memorized === filters.memorized;
            const matchesDifficulty = !filters.difficulty || progression.difficulty === filters.difficulty;
            
            return matchesQuery && matchesKey && matchesEffect && matchesStatus && matchesMemory && matchesDifficulty;
        });
    }

    getVersionHistory(progressionId) {
        const allProgressions = this.getAllProgressions();
        const progression = this.getProgression(progressionId);
        
        if (!progression) return [];
        
        // Find the root version (v0.1 with no parent)
        let rootId = progressionId;
        let current = progression;
        while (current.parentVersionId) {
            current = this.getProgression(current.parentVersionId);
            if (current) rootId = current.id;
        }
        
        // Collect all versions in this lineage
        const versions = [];
        const findVersions = (id) => {
            const prog = this.getProgression(id);
            if (prog) {
                versions.push(prog);
                // Find children
                allProgressions.forEach(p => {
                    if (p.parentVersionId === id) {
                        findVersions(p.id);
                    }
                });
            }
        };
        
        findVersions(rootId);
        return versions.sort((a, b) => parseFloat(a.version) - parseFloat(b.version));
    }

    createNewVersion(parentId, changes) {
        const parentProgression = this.getProgression(parentId);
        if (!parentProgression) return null;
        
        // Create new version with inherited data
        const newVersion = {
            ...parentProgression,
            versionChanges: changes,
            title: changes.newTitle || parentProgression.title,
            chords: changes.newChords || parentProgression.chords,
            romanProgression: changes.newRomanProgression || parentProgression.romanProgression,
            key: changes.newKey || parentProgression.key,
            tempo: changes.newTempo || parentProgression.tempo,
            notes: changes.notes || ''
        };
        
        // Remove id so new one gets generated
        delete newVersion.id;
        delete newVersion.createdAt;
        
        return this.saveProgression(newVersion, parentId);
    }

    getReharmonizationSuggestions(progression) {
        const suggestions = [
            {
                type: 'chorus_reharmonization',
                name: 'Reharmonize Chorus Only',
                description: 'Apply different harmonic approach to chorus section',
                changes: ['Replace I with vi', 'Add secondary dominants', 'Use modal interchange']
            },
            {
                type: 'bass_inversion',
                name: 'Invert Bass Lines',
                description: 'Create bass inversions for smoother voice leading',
                changes: ['Use first inversions', 'Add passing tones in bass', 'Create contrary motion']
            },
            {
                type: 'cadential_alteration',
                name: 'Alter Cadential Type',
                description: 'Change cadence types for different effects',
                changes: ['Authentic → Deceptive', 'Plagal → Backdoor', 'Add Neapolitan sixth']
            },
            {
                type: 'pedal_points',
                name: 'Add Pedal Points',
                description: 'Sustain bass or inner voice throughout sections',
                changes: ['Tonic pedal in verses', 'Dominant pedal in bridge', 'Inner voice pedals']
            },
            {
                type: 'parallel_minor',
                name: 'Switch to Parallel Minor',
                description: 'Use parallel minor for contrasting sections',
                changes: ['Bridge in parallel minor', 'Minor iv in major key', 'Borrowed bVI and bVII']
            },
            {
                type: 'tritone_substitution',
                name: 'Add Tritone Substitutions',
                description: 'Replace V with ♭II7 for sophisticated harmony',
                changes: ['Final cadence: ♭II7 → I', 'Secondary dominants', 'Jazz-style substitutions']
            }
        ];
        
        return suggestions;
    }

    saveWorkflow(workflow) {
        const workflows = this.getAllWorkflows();
        workflow.id = Date.now();
        workflow.createdAt = new Date().toISOString();
        
        workflows.push(workflow);
        localStorage.setItem('compositionWorkflows', JSON.stringify(workflows));
        return workflow;
    }

    getAllWorkflows() {
        const stored = localStorage.getItem('compositionWorkflows');
        return stored ? JSON.parse(stored) : [];
    }

    getWorkflow(id) {
        const workflows = this.getAllWorkflows();
        return workflows.find(w => w.id === id);
    }

    deleteWorkflow(id) {
        const workflows = this.getAllWorkflows();
        const filtered = workflows.filter(w => w.id !== id);
        localStorage.setItem('compositionWorkflows', JSON.stringify(filtered));
    }

    initializeMemorizationData(progressionId) {
        const progression = this.getProgression(progressionId);
        if (!progression || progression.memorizationData) return;

        const today = new Date();
        const memorizationData = {
            initialized: today.toISOString(),
            memoryTypes: {
                structural: this.createMemoryType(today),
                theoretical: this.createMemoryType(today),
                motor: this.createMemoryType(today),
                aural: this.createMemoryType(today)
            },
            reviewHistory: []
        };

        this.updateProgression(progressionId, { memorizationData });
    }

    createMemoryType(startDate) {
        const firstReview = new Date(startDate);
        firstReview.setDate(firstReview.getDate() + 1); // First review after 1 day

        return {
            masteryLevel: 0, // 0-5 scale
            consecutiveSuccess: 0,
            totalReviews: 0,
            lastReview: null,
            nextReview: firstReview.toISOString(),
            currentInterval: 1, // Days between reviews
            averagePerformance: 0
        };
    }

    recordMemorizationReview(progressionId, results, notes = '', checklistData = {}) {
        const progression = this.getProgression(progressionId);
        if (!progression || !progression.memorizationData) {
            this.initializeMemorizationData(progressionId);
            return this.recordMemorizationReview(progressionId, results, notes, checklistData);
        }

        const now = new Date().toISOString();
        const memData = progression.memorizationData;

        // Record review in history
        memData.reviewHistory.push({
            date: now,
            results,
            notes,
            checklist: checklistData
        });

        // Update each memory type based on performance
        Object.entries(results).forEach(([typeKey, result]) => {
            const memoryType = memData.memoryTypes[typeKey];
            if (!memoryType) return;

            memoryType.lastReview = now;
            memoryType.totalReviews++;

            // Update performance tracking
            let performanceScore = 0;
            switch (result) {
                case 'correct':
                    performanceScore = 1.0;
                    memoryType.consecutiveSuccess++;
                    break;
                case 'prompt':
                    performanceScore = 0.6;
                    memoryType.consecutiveSuccess = Math.max(0, memoryType.consecutiveSuccess - 1);
                    break;
                case 'failed':
                    performanceScore = 0.0;
                    memoryType.consecutiveSuccess = 0;
                    break;
            }

            // Update average performance
            memoryType.averagePerformance = (
                (memoryType.averagePerformance * (memoryType.totalReviews - 1) + performanceScore) / 
                memoryType.totalReviews
            );

            // Update mastery level (0-5)
            if (memoryType.consecutiveSuccess >= 3 && memoryType.averagePerformance >= 0.8) {
                memoryType.masteryLevel = Math.min(5, memoryType.masteryLevel + 1);
            } else if (result === 'failed' && memoryType.masteryLevel > 0) {
                memoryType.masteryLevel = Math.max(0, memoryType.masteryLevel - 1);
            }

            // Calculate next review interval using spaced repetition
            memoryType.nextReview = this.calculateNextReview(memoryType, result);
        });

        this.updateProgression(progressionId, { memorizationData: memData });
    }

    calculateNextReview(memoryType, result) {
        const baseIntervals = [1, 3, 7, 14, 30]; // Days
        const now = new Date();
        
        let interval;
        
        if (result === 'failed') {
            // Reset to shortest interval for failed attempts
            interval = 1;
            memoryType.currentInterval = 0;
        } else if (result === 'prompt') {
            // Slight increase or maintain current interval
            interval = Math.min(baseIntervals[memoryType.currentInterval] || 30, 
                               (baseIntervals[memoryType.currentInterval] || 30) * 1.2);
        } else { // correct
            // Progress to next interval
            if (memoryType.currentInterval < baseIntervals.length - 1) {
                memoryType.currentInterval++;
            }
            interval = baseIntervals[memoryType.currentInterval] || 60;
            
            // For mastered items, extend intervals further
            if (memoryType.masteryLevel >= 4) {
                interval *= 2;
            }
        }
        
        const nextReview = new Date(now);
        nextReview.setDate(nextReview.getDate() + Math.round(interval));
        
        return nextReview.toISOString();
    }

    savePracticeSession(progressionId, sessionData) {
        const progression = this.getProgression(progressionId);
        if (!progression) return;

        if (!progression.practiceHistory) {
            progression.practiceHistory = [];
        }

        progression.practiceHistory.push({
            date: new Date().toISOString(),
            ...sessionData
        });

        this.updateProgression(progressionId, { practiceHistory: progression.practiceHistory });
    }

    getMemorizationStats() {
        const progressions = this.getAllProgressions();
        const today = new Date();
        
        let totalInSystem = 0;
        let dueToday = 0;
        let fullyMastered = 0;
        let averageMasteryLevel = 0;
        
        progressions.forEach(progression => {
            if (progression.memorizationData) {
                totalInSystem++;
                
                const memData = progression.memorizationData;
                const memoryTypes = Object.values(memData.memoryTypes);
                
                // Check if any reviews are due today
                const hasDueReview = memoryTypes.some(type => 
                    type.nextReview && new Date(type.nextReview) <= today
                );
                if (hasDueReview) dueToday++;
                
                // Check if fully mastered (all types at level 4+)
                const isFullyMastered = memoryTypes.every(type => type.masteryLevel >= 4);
                if (isFullyMastered) fullyMastered++;
                
                // Calculate average mastery level
                const avgLevel = memoryTypes.reduce((sum, type) => sum + type.masteryLevel, 0) / memoryTypes.length;
                averageMasteryLevel += avgLevel;
            }
        });
        
        if (totalInSystem > 0) {
            averageMasteryLevel /= totalInSystem;
        }
        
        return {
            totalInSystem,
            dueToday,
            fullyMastered,
            averageMasteryLevel: Math.round(averageMasteryLevel * 10) / 10
        };
    }

    // New method to add sample progressions
    addSampleProgressions() {
        if (localStorage.getItem('sampleDataInitialized')) {
            console.log('Sample progressions already initialized.');
            return;
        }

        const samples = [
            {
                title: "Bright Morning Pop", key: "C", mode: "Major", tempo: 120, meter: "4/4", feel: "Straight", effectGroup: "Basic", difficulty: "Beginner",
                romanProgression: "I-IV-V-I", chords: ["C", "F", "G", "C"], tags: ["pop", "bright"], notes: "Classic pop progression, easy strumming.", strumPattern: "DDUUDU"
            },
            {
                title: "Rainy Day Lament", key: "Am", mode: "Minor", tempo: 70, meter: "4/4", feel: "Ballad", effectGroup: "Modal Color", difficulty: "Intermediate",
                romanProgression: "i-VI-VII-i", chords: ["Am", "F", "G", "Am"], tags: ["ballad", "sad"], notes: "Minor key, good for fingerstyle.", fingerstylePattern: "PIMA"
            },
            {
                title: "Delta Blues Shuffle", key: "E", mode: "Mixolydian", tempo: 100, meter: "4/4", feel: "Shuffle", effectGroup: "Strengthened Dominance", difficulty: "Intermediate",
                romanProgression: "I7-IV7-I7-V7", chords: ["E7", "A7", "E7", "B7"], tags: ["blues", "shuffle"], notes: "Standard 12-bar blues feel.", strumPattern: "shuffle-strum"
            },
            {
                title: "Late Night Jazz Walk", key: "Cm", mode: "Dorian", tempo: 85, meter: "4/4", feel: "Swing", effectGroup: "Cycle of 5ths", difficulty: "Advanced",
                romanProgression: "iiø7-V7-i", chords: ["Dm7b5", "G7", "Cm"], tags: ["jazz", "swing"], notes: "Minor ii-V-i, focus on extensions.", voicingShapes: ["A", "E"]
            },
            {
                title: "Forest Whisper Folk", key: "G", mode: "Major", tempo: 60, meter: "3/4", feel: "Straight", effectGroup: "Basic", difficulty: "Intermediate",
                romanProgression: "I-V-vi-IV", chords: ["G", "D", "Em", "C"], tags: ["folk", "fingerpicking"], notes: "Relaxed feel, open chords.", fingerstylePattern: "Travis Pick"
            },
            {
                title: "Stadium Rock Anthem", key: "D", mode: "Major", tempo: 140, meter: "4/4", feel: "Driving", effectGroup: "Voice Leading", difficulty: "Beginner",
                romanProgression: "I-V-vi-IV", chords: ["D", "A", "Bm", "G"], tags: ["rock", "anthem"], notes: "Powerful open chords.", strumPattern: "DDUDU"
            },
            {
                title: "Sunset Samba Bossa", key: "Am", mode: "Dorian", tempo: 110, meter: "4/4", feel: "Latin", effectGroup: "Modal Color", difficulty: "Advanced",
                romanProgression: "ii-V-I-IV", chords: ["Am7", "D7", "Gmaj7", "Cmaj7"], tags: ["bossa nova", "latin"], notes: "Smooth, syncopated rhythms.", fretPositions: "Mid-neck"
            },
            {
                title: "Epic Journey Cinematic", key: "Em", mode: "Minor", tempo: 90, meter: "6/8", feel: "Ballad", effectGroup: "Chromatic Mediants", difficulty: "Intermediate",
                romanProgression: "i-bVI-bVII-i", chords: ["Em", "Cmaj7", "Dmaj7", "Em"], tags: ["cinematic", "epic"], notes: "Sweeping chords, emotional.", voicingShapes: ["E"]
            },
            {
                title: "Sunny Days Upbeat", key: "G", mode: "Major", tempo: 130, meter: "4/4", feel: "Straight", effectGroup: "Basic", difficulty: "Beginner",
                romanProgression: "I-IV-vi-V", chords: ["G", "C", "Em", "D"], tags: ["pop", "upbeat"], notes: "Catchy and energetic.", strumPattern: "D-DUDU"
            },
            {
                title: "Groovy Walk Jazz Blues", key: "Bb", mode: "Major", tempo: 105, meter: "4/4", feel: "Swing", effectGroup: "Tritone Substitution", difficulty: "Advanced",
                romanProgression: "Imaj7-IVmaj7-viim7b5-V7", chords: ["Bbmaj7", "Ebmaj7", "Gm7", "C7"], tags: ["jazz", "blues"], notes: "Walking bass potential.", voicingShapes: ["A"]
            },
            {
                title: "Midnight Drive Rock", key: "Dm", mode: "Minor", tempo: 120, meter: "4/4", feel: "Driving", effectGroup: "Borrowed Chords", difficulty: "Intermediate",
                romanProgression: "i-VII-VI-iv", chords: ["Dm", "C", "Bb", "Gm"], tags: ["rock", "moody"], notes: "Darker, powerful sound.", strumPattern: "rock-strum"
            },
            {
                title: "Whispering Wind Acoustic", key: "A", mode: "Major", tempo: 65, meter: "4/4", feel: "Ballad", effectGroup: "Basic", difficulty: "Beginner",
                romanProgression: "I-V-vi-IV", chords: ["A", "E", "F#m", "D"], tags: ["acoustic", "ballad"], notes: "Gentle and expressive.", fingerstylePattern: "Alternating bass"
            },
            {
                title: "City Groove Funk", key: "F", mode: "Mixolydian", tempo: 95, meter: "4/4", feel: "Shuffle", effectGroup: "Strengthened Dominance", difficulty: "Advanced",
                romanProgression: "I7-IV7-I7-V7", chords: ["F9", "Bb9", "F9", "C9"], tags: ["funk", "r&b"], notes: "Groovy, percussive chords.", fretPositions: "Mid-neck"
            },
            {
                title: "Coffee Shop Lo-Fi", key: "C", mode: "Lydian", tempo: 80, meter: "4/4", feel: "Straight", effectGroup: "Modal Color", difficulty: "Intermediate",
                romanProgression: "Imaj7-IVmaj7#11-iiim7-vim7", chords: ["Cmaj7", "Fmaj7#11", "Em7", "Am7"], tags: ["lo-fi", "chill"], notes: "Dreamy and relaxing.", voicingShapes: ["C", "A"]
            },
            {
                title: "Hero's Theme Power Ballad", key: "E", mode: "Major", tempo: 100, meter: "4/4", feel: "Ballad", effectGroup: "Borrowed Chords", difficulty: "Intermediate",
                romanProgression: "I-vi-IV-V", chords: ["E", "C#m", "A", "B"], tags: ["ballad", "epic"], notes: "Soaring melodies, powerful chords.", strumPattern: "power-ballad"
            },
            {
                title: "Island Rhythm Reggae", key: "G", mode: "Major", tempo: 115, meter: "4/4", feel: "Reggae", effectGroup: "Basic", difficulty: "Beginner",
                romanProgression: "I-IV-I-V", chords: ["G", "C", "G", "D"], tags: ["reggae", "island"], notes: "Off-beat feel.", strumPattern: "Skank"
            },
            {
                title: "Parisian Swing Gypsy Jazz", key: "Am", mode: "Harmonic Minor", tempo: 180, meter: "4/4", feel: "Swing", effectGroup: "Strengthened Dominance", difficulty: "Advanced",
                romanProgression: "i-iv-V7-i", chords: ["Am6", "Dm6", "E7#9", "Am6"], tags: ["gypsy jazz", "swing"], notes: "Fast tempo, exotic scales.", fretPositions: "High"
            },
            {
                title: "Highway Patrol Blues Rock", key: "A", mode: "Minor Pentatonic", tempo: 130, meter: "4/4", feel: "Driving", effectGroup: "Voice Leading", difficulty: "Intermediate",
                romanProgression: "I-IV-V-I", chords: ["A5", "D5", "E5", "A5"], tags: ["blues rock", "driving"], notes: "Power chords and riffs.", strumPattern: "heavy-strum"
            },
            {
                title: "Urban Nights Smooth Jazz", key: "Cm", mode: "Dorian", tempo: 100, meter: "4/4", feel: "Straight", effectGroup: "Substitutions", difficulty: "Expert",
                romanProgression: "ii-V-I-IV", chords: ["Cm9", "F13", "Bbmaj7", "Ebmaj7"], tags: ["jazz fusion", "smooth"], notes: "Complex chords, modern sound.", voicingShapes: ["A", "D"]
            },
            {
                title: "Echoes of Silence Ambient", key: "D", mode: "Phrygian", tempo: 50, meter: "7/8", feel: "Ballad", effectGroup: "Modal Color", difficulty: "Advanced",
                romanProgression: "i-VII-VI-V", chords: ["Dm(add9)", "C(add9)", "Bb(add9)", "Am(add9)"], tags: ["ambient", "minimalist"], notes: "Open voicings, sustained textures.", fretPositions: "Mixed"
            }
        ];

        samples.forEach(sample => {
            this.saveProgression(sample);
        });

        localStorage.setItem('sampleDataInitialized', 'true');
        console.log('20 sample progressions added to the library.');
    }
}

window.storage = new ProgressionStorage();