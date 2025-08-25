class MemorizationManager {
    constructor() {
        this.templateManager = new window.TemplateManager();
        this.isLoaded = false;
        this.currentReview = null;
        this.currentMemoryType = '';
        this.reviewResults = {};
        this.currentTab = 'review';
    }

    async load() {
        if (!this.isLoaded) {
            await this.templateManager.renderTemplate('memorization', 'memorization');
            this.initializeEventListeners();
            this.isLoaded = true;
        }
        this.loadMemorizationData();
    }

    initializeEventListeners() {
        // Tab switching
        document.querySelectorAll('.memorization-tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.switchMemorizationTab(e.target.dataset.tab));
        });

        // Initialize progressions in memorization system
        const progressions = window.storage.getAllProgressions();
        progressions.forEach(progression => {
            if (!progression.memorizationData) {
                window.storage.initializeMemorizationData(progression.id);
            }
        });
    }

    switchMemorizationTab(tabName) {
        document.querySelectorAll('.memorization-tab-btn').forEach(btn => btn.classList.remove('active'));
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

        document.querySelectorAll('.memorization-content').forEach(content => content.classList.remove('active'));
        document.getElementById(tabName).classList.add('active');

        this.currentTab = tabName;

        if (tabName === 'schedule') {
            this.loadScheduleView();
        }
    }

    loadMemorizationData() {
        this.updateStats();
        this.loadTodaysReviews();
        if (this.currentTab === 'schedule') {
            this.loadScheduleView();
        }
    }

    updateStats() {
        const progressions = window.storage.getAllProgressions();
        const today = new Date();
        const oneWeek = new Date();
        oneWeek.setDate(today.getDate() + 7);

        let dueToday = 0;
        let dueThisWeek = 0;
        let fullyMemorized = 0;

        progressions.forEach(progression => {
            const memData = progression.memorizationData;
            if (memData) {
                // Check if any memory type is due today
                Object.values(memData.memoryTypes).forEach(type => {
                    if (type.nextReview && new Date(type.nextReview) <= today) {
                        dueToday++;
                    }
                    if (type.nextReview && new Date(type.nextReview) <= oneWeek) {
                        dueThisWeek++;
                    }
                });

                // Check if fully memorized (all types mastered)
                const allMastered = Object.values(memData.memoryTypes).every(type => 
                    type.masteryLevel >= 5 && type.consecutiveSuccess >= 3
                );
                if (allMastered) {
                    fullyMemorized++;
                }
            }
        });

        document.getElementById('dueToday').textContent = dueToday;
        document.getElementById('dueThisWeek').textContent = dueThisWeek;
        document.getElementById('fullyMemorized').textContent = fullyMemorized;
    }

    loadTodaysReviews() {
        const progressions = window.storage.getAllProgressions();
        const today = new Date();
        const reviewQueue = document.getElementById('reviewQueue');
        
        const dueProgressions = [];
        
        progressions.forEach(progression => {
            const memData = progression.memorizationData;
            if (memData) {
                const dueTypes = [];
                Object.entries(memData.memoryTypes).forEach(([typeKey, type]) => {
                    if (type.nextReview && new Date(type.nextReview) <= today) {
                        dueTypes.push({
                            key: typeKey,
                            name: this.getMemoryTypeName(typeKey),
                            ...type
                        });
                    }
                });
                
                if (dueTypes.length > 0) {
                    dueProgressions.push({
                        progression,
                        dueTypes
                    });
                }
            }
        });

        if (dueProgressions.length === 0) {
            reviewQueue.innerHTML = '<p>No progressions due for review today. Great job!</p>';
            return;
        }

        reviewQueue.innerHTML = dueProgressions.map(item => `
            <div class="review-item">
                <div class="review-header">
                    <h4>${item.progression.title}</h4>
                    <div class="review-meta">
                        ${item.progression.key} • ${item.dueTypes.length} memory type${item.dueTypes.length > 1 ? 's' : ''} due
                    </div>
                </div>
                <div class="due-types">
                    ${item.dueTypes.map(type => `
                        <span class="due-type-badge level-${type.masteryLevel}">
                            ${type.name} (Level ${type.masteryLevel})
                        </span>
                    `).join('')}
                </div>
                <div class="review-actions">
                    <button class="control-btn" onclick="memorizationManager.startReview('${item.progression.id}')">
                        Start Review
                    </button>
                </div>
            </div>
        `).join('');
    }

    loadScheduleView() {
        const progressions = window.storage.getAllProgressions();
        const scheduleList = document.getElementById('scheduleList');
        
        const upcomingReviews = [];
        
        progressions.forEach(progression => {
            const memData = progression.memorizationData;
            if (memData) {
                Object.entries(memData.memoryTypes).forEach(([typeKey, type]) => {
                    if (type.nextReview) {
                        upcomingReviews.push({
                            progression,
                            memoryType: typeKey,
                            memoryTypeName: this.getMemoryTypeName(typeKey),
                            nextReview: new Date(type.nextReview),
                            masteryLevel: type.masteryLevel
                        });
                    }
                });
            }
        });

        upcomingReviews.sort((a, b) => a.nextReview - b.nextReview);

        if (upcomingReviews.length === 0) {
            scheduleList.innerHTML = '<p>No reviews scheduled.</p>';
            return;
        }

        scheduleList.innerHTML = upcomingReviews.map(item => `
            <div class="schedule-item">
                <div class="schedule-date">
                    ${item.nextReview.toLocaleDateString()}
                </div>
                <div class="schedule-progression">
                    <strong>${item.progression.title}</strong>
                    <div class="schedule-details">
                        ${item.memoryTypeName} • Level ${item.masteryLevel}
                    </div>
                </div>
            </div>
        `).join('');
    }

    getMemoryTypeName(key) {
        const names = {
            structural: 'Structural (Form)',
            theoretical: 'Theoretical (Numbers)',
            motor: 'Motor (Fingerings)',
            aural: 'Aural (Hooks & Targets)'
        };
        return names[key] || key;
    }

    startReview(progressionId) {
        this.currentReview = window.storage.getProgression(progressionId);
        this.reviewResults = {};
        
        document.getElementById('reviewProgressionTitle').textContent = this.currentReview.title;
        document.getElementById('reviewModal').style.display = 'flex';
        
        this.resetMemorizationChecklist();
        
        // Reset performance buttons
        document.querySelectorAll('.performance-buttons .perf-btn').forEach(btn => {
            btn.classList.remove('selected');
        });
    }

    recordPerformance(memoryType, result) {
        this.reviewResults[memoryType] = result;
        
        // Visual feedback
        const buttons = document.querySelectorAll(`[onclick*="${memoryType}"]`);
        buttons.forEach(btn => btn.classList.remove('selected'));
        event.target.classList.add('selected');
    }

    completeReview() {
        if (Object.keys(this.reviewResults).length === 0) {
            alert('Please evaluate at least one memory type before completing the review.');
            return;
        }

        const notes = document.getElementById('reviewNotes').value;
        const checklistData = this.getMemorizationChecklistData();
        
        // Update memorization data based on results
        window.storage.recordMemorizationReview(this.currentReview.id, this.reviewResults, notes, checklistData);
        
        document.querySelector('#memorizationChecklist input[data-check="schedule-review"]').checked = true;

        this.closeReviewModal();
        this.loadMemorizationData();
    }

    closeReviewModal() {
        document.getElementById('reviewModal').style.display = 'none';
        this.currentReview = null;
        this.reviewResults = {};
        document.getElementById('reviewNotes').value = '';
    }

    resetMemorizationChecklist() {
        document.querySelectorAll('#memorizationChecklist input').forEach(input => {
            if (!input.disabled) {
                input.checked = false;
            }
        });
    }

    getMemorizationChecklistData() {
        const checklistData = {};
        document.querySelectorAll('#memorizationChecklist input').forEach(input => {
            checklistData[input.dataset.check] = input.checked;
        });
        return checklistData;
    }
}

window.MemorizationManager = MemorizationManager;
window.memorizationManager = new MemorizationManager();