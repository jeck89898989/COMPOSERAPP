class Metronome {
    constructor() {
        this.isPlaying = false;
        this.tempo = 120;
        this.beatCount = 0;
        this.timeSignature = 4;
        this.intervalId = null;
        this.audioContext = null;
        this.nextNoteTime = 0;
        this.noteResolution = 0.25;
        this.noteTime = 0;
        this.scheduleAheadTime = 25.0;
        this.timerID = null;
        
        this.element = document.getElementById('metronome');
        this.beatIndicator = document.getElementById('beatIndicator');
        
        this.initializeAudio();
    }

    initializeAudio() {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        } catch (error) {
            console.warn('Web Audio API not supported:', error);
        }
    }

    start() {
        if (this.isPlaying) return;
        
        this.isPlaying = true;
        this.beatCount = 0;
        this.noteTime = this.audioContext?.currentTime || 0;
        this.nextNoteTime = this.noteTime;
        
        this.element.style.display = 'flex';
        this.schedule();
    }

    stop() {
        this.isPlaying = false;
        this.element.style.display = 'none';
        
        if (this.timerID) {
            window.clearTimeout(this.timerID);
            this.timerID = null;
        }
    }

    setTempo(tempo) {
        this.tempo = tempo;
    }

    setTimeSignature(timeSignature) {
        this.timeSignature = timeSignature === '3/4' ? 3 : 4;
    }

    schedule() {
        while (this.nextNoteTime < (this.audioContext?.currentTime || 0) + this.scheduleAheadTime / 1000.0) {
            this.scheduleNote(this.nextNoteTime);
            this.nextNote();
        }
        
        if (this.isPlaying) {
            this.timerID = window.setTimeout(() => this.schedule(), this.scheduleAheadTime);
        }
    }

    scheduleNote(time) {
        if (!this.audioContext) {
            // Fallback visual metronome only
            setTimeout(() => this.visualBeat(), (time - this.audioContext?.currentTime || 0) * 1000);
            return;
        }

        // Create click sound
        const osc = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();
        
        osc.connect(gain);
        gain.connect(this.audioContext.destination);
        
        // Accent first beat
        const frequency = this.beatCount === 0 ? 800 : 600;
        const volume = this.beatCount === 0 ? 0.1 : 0.05;
        
        osc.frequency.value = frequency;
        gain.gain.setValueAtTime(volume, time);
        gain.gain.exponentialRampToValueAtTime(0.01, time + 0.1);
        
        osc.start(time);
        osc.stop(time + 0.1);
        
        // Visual beat
        const visualDelay = (time - this.audioContext.currentTime) * 1000;
        setTimeout(() => this.visualBeat(), Math.max(0, visualDelay));
    }

    visualBeat() {
        this.beatIndicator.classList.add('beat');
        setTimeout(() => {
            this.beatIndicator.classList.remove('beat');
        }, 100);
    }

    nextNote() {
        const secondsPerBeat = 60.0 / this.tempo;
        this.nextNoteTime += secondsPerBeat;
        this.beatCount = (this.beatCount + 1) % this.timeSignature;
    }
}

window.metronome = new Metronome();

