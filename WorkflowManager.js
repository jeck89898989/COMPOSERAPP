class WorkflowManager {
    constructor() {
        this.templateManager = new window.TemplateManager();
        this.isLoaded = false;
        this.currentWorkflowStep = 1;
        this.workflowData = {};
        this.checklistItems = [
            'workflowEffect', 'workflowCoreLoop', 'cadentialPlan', 
            'developmentDevice', 'voicingNotes', 'hookNotes', 'recordingNotes'
        ];
    }

    initializeEventListeners() {
        document.getElementById('nextStepBtn').addEventListener('click', () => this.nextStep());
        document.getElementById('prevStepBtn').addEventListener('click', () => this.prevStep());
        document.getElementById('saveWorkflowBtn').addEventListener('click', () => this.saveWorkflow());

        this.checklistItems.forEach(id => {
            const el = document.getElementById(id);
            if (el) {
                el.addEventListener('input', () => this.updateCompositionChecklist());
            }
        });
    }

    async load() {
        if (!this.isLoaded) {
            await this.templateManager.renderTemplate('workflow', 'workflow');
            this.initializeEventListeners();
            this.isLoaded = true;
        }
        this.initialize();
        this.updateCompositionChecklist();
    }

    initialize() {
        this.currentWorkflowStep = 1;
        this.workflowData = {};
        this.showStep(1);
    }

    showStep(stepNumber) {
        // Hide all steps
        document.querySelectorAll('.workflow-step').forEach(step => step.classList.remove('active'));
        document.querySelectorAll('.step').forEach(step => {
            step.classList.remove('active', 'completed');
            if (parseInt(step.dataset.step) < stepNumber) {
                step.classList.add('completed');
            } else if (parseInt(step.dataset.step) === stepNumber) {
                step.classList.add('active');
            }
        });

        // Show current step
        document.getElementById(`step-${stepNumber}`).classList.add('active');

        // Update button states
        document.getElementById('prevStepBtn').disabled = stepNumber === 1;
        document.getElementById('nextStepBtn').style.display = stepNumber < 5 ? 'block' : 'none';
        document.getElementById('saveWorkflowBtn').style.display = stepNumber === 5 ? 'block' : 'none';

        this.currentWorkflowStep = stepNumber;
    }

    nextStep() {
        this.saveCurrentStepData();
        if (this.currentWorkflowStep < 5) {
            this.showStep(this.currentWorkflowStep + 1);
        }
    }

    prevStep() {
        this.saveCurrentStepData();
        if (this.currentWorkflowStep > 1) {
            this.showStep(this.currentWorkflowStep - 1);
        }
    }

    saveCurrentStepData() {
        switch (this.currentWorkflowStep) {
            case 1:
                this.workflowData.constraints = {
                    key: document.getElementById('workflowKey').value,
                    meter: document.getElementById('workflowMeter').value,
                    tempo: document.getElementById('workflowTempo').value,
                    tuning: document.getElementById('workflowTuning').value,
                    mood: document.getElementById('workflowMood').value,
                    effect: document.getElementById('workflowEffect').value,
                    coreLoop: document.getElementById('workflowCoreLoop').value
                };
                break;
            case 2:
                const coreChords = Array.from(document.querySelectorAll('#coreLoopChords .chord-input'))
                    .map(input => input.value.trim()).filter(v => v);
                this.workflowData.draft = {
                    coreLoopChords: coreChords,
                    voiceLeadingNotes: document.getElementById('voiceLeadingNotes').value,
                    hookNotes: document.getElementById('hookNotes').value
                };
                break;
            case 3:
                const contrastingChords = Array.from(document.querySelectorAll('#contrastingSection .chord-input'))
                    .map(input => input.value.trim()).filter(v => v);
                this.workflowData.expansion = {
                    contrastingSection: contrastingChords,
                    cadentialPlan: document.getElementById('cadentialPlan').value,
                    developmentDevice: document.getElementById('developmentDevice').value,
                    fullProgression: document.getElementById('fullProgression').value
                };
                break;
            case 4:
                const cagedShapes = Array.from(document.querySelectorAll('.caged-shape:checked'))
                    .map(cb => cb.value);
                this.workflowData.voicing = {
                    registerPlan: document.getElementById('registerPlan').value,
                    cagedShapes: cagedShapes,
                    rightHandTexture: document.getElementById('rightHandTexture').value,
                    voicingNotes: document.getElementById('voicingNotes').value
                };
                break;
            case 5:
                this.workflowData.materials = {
                    leadSheet: document.getElementById('leadSheet').value,
                    recordingNotes: document.getElementById('recordingNotes').value,
                    tabNotes: document.getElementById('tabNotes').value,
                    title: document.getElementById('workflowTitle').value
                };
                break;
        }
        this.updateCompositionChecklist();
    }

    saveWorkflow() {
        this.saveCurrentStepData();
        
        const composition = {
            title: this.workflowData.materials?.title || 'Untitled Composition',
            type: 'workflow',
            constraints: this.workflowData.constraints,
            draft: this.workflowData.draft,
            expansion: this.workflowData.expansion,
            voicing: this.workflowData.voicing,
            materials: this.workflowData.materials,
            createdAt: new Date().toISOString()
        };

        window.storage.saveWorkflow(composition);
        alert('Composition workflow saved successfully!');
        this.initialize();
    }

    updateCompositionChecklist() {
        const checklistMap = {
            workflowEffect: 'effect',
            workflowCoreLoop: 'core-loop',
            cadentialPlan: 'cadence',
            developmentDevice: 'development',
            voicingNotes: 'voicing',
            hookNotes: 'hook',
            recordingNotes: 'recording'
        };
    
        this.checklistItems.forEach(id => {
            const el = document.getElementById(id);
            const checkName = checklistMap[id];
            const li = document.querySelector(`#compositionChecklist li[data-check="${checkName}"]`);
            if (!li) return;
            const checkbox = li.querySelector('input');
            
            if (el && el.value && el.value.trim() !== '') {
                checkbox.checked = true;
                li.classList.add('completed');
            } else {
                checkbox.checked = false;
                li.classList.remove('completed');
            }
        });
    }
}

window.WorkflowManager = WorkflowManager;