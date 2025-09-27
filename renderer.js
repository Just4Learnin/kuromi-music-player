class KuromiPWAPlayer {
    constructor() {
        this.mode = 'youtube';
        this.youtubePlayer = null;
        this.audioPlayer = document.getElementById('audioPlayer');
        this.currentTrackIndex = 0;
        this.tracks = [];
        this.isPlaying = false;
        this.deferredPrompt = null;
        this.youtubeReady = false;

        console.log('Initializing Kuromi PWA Player...');
        this.initializeElements();
        this.setupEventListeners();
        this.setupYouTubePlayer();
        this.setupPWAPrompt();
    }

    initializeElements() {
        this.playPauseBtn = document.getElementById('playPauseBtn');
        this.prevBtn = document.getElementById('prevBtn');
        this.nextBtn = document.getElementById('nextBtn');
        this.modeToggle = document.getElementById('modeToggle');
        this.fileInput = document.getElementById('fileInput');
        this.clearPlaylistBtn = document.getElementById('clearPlaylist');
        this.currentTrackEl = document.getElementById('currentTrack');
        this.currentArtistEl = document.getElementById('currentArtist');
        this.youtubeContainer = document.getElementById('youtubePlayer');
        this.progressBar = document.getElementById('progress');
        this.progressContainer = document.querySelector('.progress-bar');
        this.currentTimeEl = document.getElementById('currentTime');
        this.durationEl = document.getElementById('duration');
        this.volumeSlider = document.getElementById('volumeSlider');
        this.installPrompt = document.getElementById('installPrompt');
        this.installBtn = document.getElementById('installBtn');
        this.dismissBtn = document.getElementById('dismissBtn');
        this.playlistContainer = document.getElementById('playlist');
        console.log('Elements initialized:', {
            playPauseBtn: !!this.playPauseBtn,
            youtubePlayer: !!this.youtubeContainer,
            audioPlayer: !!this.audioPlayer
        });
    }

    setupYouTubePlayer() {
        if (typeof YT === 'undefined' || !YT.Player) {
            console.error('YouTube Iframe API not loaded');
            this.showMessage('Failed to load YouTube player');
            setTimeout(() => this.setupYouTubePlayer(), 1000);
            return;
        }
        console.log('Setting up YouTube player for videoId: jfKfPfyJRdk');
        // Make container visible for initialization
        this.youtubeContainer.style.display = 'block';
        this.youtubePlayer = new YT.Player('youtubePlayer', {
            height: '200',
            width: '100%',
            videoId: 'jfKfPfyJRdk',
            playerVars: {
                autoplay: 0,
                controls: 0,
                modestbranding: 1,
                loop: 1,
                playlist: 'jfKfPfyJRdk',
                enablejsapi: 1
            },
            events: {
                onReady: () => {
                    console.log('YouTube player ready');
                    this.youtubeReady = true;
                    this.youtubePlayer.setVolume(100);
                    this.youtubePlayer.unMute();
                    this.currentTrackEl.textContent = 'LoFi Hip Hop Live';
                    this.currentArtistEl.textContent = 'Ready to relax/study';
                    this.youtubeContainer.classList.add('active');
                },
                onStateChange: (event) => {
                    console.log('YouTube player state:', event.data, YT.PlayerState);
                    this.isPlaying = event.data === YT.PlayerState.PLAYING;
                    this.updatePlayPauseButton();
                    if (event.data === YT.PlayerState.PLAYING) {
                        console.log('YouTube playback started');
                        this.progressContainer.classList.add('hidden');
                        this.currentTimeEl.textContent = 'LIVE';
                        this.durationEl.textContent = '●';
                    } else if (event.data === YT.PlayerState.PAUSED) {
                        console.log('YouTube playback paused');
                    } else if (event.data === YT.PlayerState.ENDED) {
                        console.log('YouTube stream ended, restarting');
                        this.youtubePlayer.playVideo();
                    }
                },
                onError: (error) => {
                    console.error('YouTube player error:', error.data);
                    this.showMessage('YouTube error: ' + error.data);
                }
            }
        });
    }

    setupEventListeners() {
        console.log('Setting up event listeners...');
        this.playPauseBtn.addEventListener('click', () => {
            console.log('Play/pause clicked, mode:', this.mode, 'isPlaying:', this.isPlaying);
            this.togglePlayPause();
        });

        this.prevBtn.addEventListener('click', () => this.previousTrack());
        this.nextBtn.addEventListener('click', () => this.nextTrack());
        this.modeToggle.addEventListener('click', () => this.toggleMode());
        this.fileInput.addEventListener('change', (e) => this.handleFiles(e.target.files));
        this.clearPlaylistBtn.addEventListener('click', () => this.clearPlaylist());

        this.audioPlayer.addEventListener('timeupdate', () => this.updateProgress());
        this.audioPlayer.addEventListener('ended', () => this.nextTrack());
        this.audioPlayer.addEventListener('loadedmetadata', () => this.updateDuration());

        this.progressContainer.addEventListener('click', (e) => {
            if (this.mode === 'local') {
                const rect = this.progressContainer.getBoundingClientRect();
                const clickX = e.clientX - rect.left;
                const width = rect.width;
                const percent = clickX / width;
                this.audioPlayer.currentTime = percent * this.audioPlayer.duration;
            }
        });

        this.volumeSlider.addEventListener('input', () => {
            const volume = this.volumeSlider.value / 100;
            if (this.mode === 'youtube' && this.youtubePlayer && this.youtubeReady) {
                this.youtubePlayer.setVolume(this.volumeSlider.value);
                this.youtubePlayer.unMute();
                console.log('YouTube volume set to:', this.volumeSlider.value);
            } else {
                this.audioPlayer.volume = volume;
            }
        });
    }

    async togglePlayPause() {
        console.log('togglePlayPause called, mode:', this.mode);
        if (this.mode === 'youtube') {
            if (!this.youtubePlayer || !this.youtubeReady || typeof this.youtubePlayer.getPlayerState !== 'function') {
                console.error('YouTube player not initialized or not ready');
                this.showMessage('YouTube player not ready, retrying...');
                this.setupYouTubePlayer();
                setTimeout(() => this.togglePlayPause(), 1000);
                return;
            }
            const playerState = this.youtubePlayer.getPlayerState();
            console.log('YouTube player state:', playerState, 'isPlaying:', this.isPlaying);
            if (playerState === YT.PlayerState.PLAYING) {
                console.log('Pausing YouTube video');
                this.youtubePlayer.pauseVideo();
                this.isPlaying = false;
            } else {
                console.log('Attempting to play YouTube video');
                try {
                    // Delay to ensure user gesture is recognized
                    await new Promise(resolve => setTimeout(resolve, 200));
                    this.youtubePlayer.unMute();
                    this.youtubePlayer.setVolume(this.volumeSlider.value || 100);
                    const playPromise = this.youtubePlayer.playVideo();
                    if (playPromise !== undefined) {
                        playPromise.then(() => {
                            console.log('YouTube playback started successfully');
                            this.isPlaying = true;
                        }).catch(error => {
                            console.error('YouTube playback failed:', error.name, error.message);
                            this.showMessage('Playback failed: ' + error.message);
                            this.isPlaying = false;
                            if (error.name === 'NotSupportedError') {
                                console.log('Retrying YouTube playback with force unMute...');
                                this.youtubePlayer.unMute();
                                this.youtubePlayer.setVolume(100);
                                setTimeout(() => this.youtubePlayer.playVideo(), 500);
                            }
                        });
                    } else {
                        this.youtubePlayer.playVideo();
                        this.isPlaying = true;
                    }
                } catch (error) {
                    console.error('YouTube playback error:', error);
                    this.showMessage('Playback error: ' + error.message);
                    this.isPlaying = false;
                }
            }
        } else {
            if (this.audioPlayer.paused && this.tracks.length > 0) {
                console.log('Playing local audio');
                this.audioPlayer.play().then(() => {
                    this.isPlaying = true;
                }).catch(error => {
                    console.error('Local playback failed:', error);
                    this.showMessage('Local playback failed');
                });
            } else {
                console.log('Pausing local audio');
                this.audioPlayer.pause();
                this.isPlaying = false;
            }
        }
        this.updatePlayPauseButton();
    }

    updatePlayPauseButton() {
        this.playPauseBtn.setAttribute('data-state', this.isPlaying ? 'pause' : 'play');
        console.log('Play button updated, state:', this.isPlaying ? 'pause' : 'play');
    }

    previousTrack() {
        if (this.mode === 'local' && this.tracks.length > 0) {
            this.currentTrackIndex = (this.currentTrackIndex - 1 + this.tracks.length) % this.tracks.length;
            this.loadTrack(this.currentTrackIndex);
            if (this.isPlaying) this.audioPlayer.play();
        }
    }

    nextTrack() {
        if (this.mode === 'local' && this.tracks.length > 0) {
            this.currentTrackIndex = (this.currentTrackIndex + 1) % this.tracks.length;
            this.loadTrack(this.currentTrackIndex);
            if (this.isPlaying) this.audioPlayer.play();
        }
    }

    toggleMode() {
        this.mode = this.mode === 'youtube' ? 'local' : 'youtube';
        console.log('Switched mode to:', this.mode);
        this.modeToggle.textContent = this.mode === 'youtube' ? 'Switch to Local' : 'Switch to YouTube';
        if (this.mode === 'youtube') {
            this.youtubeContainer.classList.add('active');
            this.progressContainer.classList.add('hidden');
            this.currentTimeEl.textContent = 'LIVE';
            this.durationEl.textContent = '●';
            this.currentTrackEl.textContent = 'LoFi Hip Hop Live';
            this.currentArtistEl.textContent = 'Ready to relax/study';
            if (this.isPlaying && this.youtubeReady) {
                this.audioPlayer.pause();
                this.togglePlayPause();
            }
        } else {
            this.youtubeContainer.classList.remove('active');
            this.progressContainer.classList.remove('hidden');
            if (this.youtubePlayer && this.youtubeReady) this.youtubePlayer.pauseVideo();
            if (this.tracks.length > 0) {
                this.loadTrack(this.currentTrackIndex);
                if (this.isPlaying) this.audioPlayer.play();
            }
        }
    }

    handleFiles(files) {
        this.tracks = Array.from(files).map(file => ({
            name: file.name,
            url: URL.createObjectURL(file)
        }));
        this.currentTrackIndex = 0;
        this.updatePlaylist();
        if (this.tracks.length > 0 && this.mode === 'local') {
            this.loadTrack(this.currentTrackIndex);
            this.audioPlayer.play();
            this.isPlaying = true;
            this.updatePlayPauseButton();
        }
    }

    loadTrack(index) {
        if (this.tracks[index]) {
            this.audioPlayer.src = this.tracks[index].url;
            this.currentTrackEl.textContent = this.tracks[index].name;
            this.currentArtistEl.textContent = 'Local File';
        }
    }

    updatePlaylist() {
        this.playlistContainer.innerHTML = '';
        if (this.tracks.length === 0) {
            this.playlistContainer.innerHTML = `
                <div class="empty-state">
                    <p>No songs in playlist</p>
                    <p>Click "Add Files" to get started</p>
                </div>
            `;
        } else {
            this.tracks.forEach((track, index) => {
                const trackEl = document.createElement('div');
                trackEl.className = 'playlist-item';
                trackEl.textContent = track.name;
                trackEl.addEventListener('click', () => {
                    this.currentTrackIndex = index;
                    this.loadTrack(index);
                    if (this.mode === 'local' && this.isPlaying) this.audioPlayer.play();
                });
                this.playlistContainer.appendChild(trackEl);
            });
        }
    }

    clearPlaylist() {
        this.tracks = [];
        this.currentTrackIndex = 0;
        this.audioPlayer.src = '';
        this.audioPlayer.pause();
        this.isPlaying = false;
        this.updatePlaylist();
        this.currentTrackEl.textContent = 'No Track';
        this.currentArtistEl.textContent = '';
        this.updatePlayPauseButton();
    }

    updateProgress() {
        if (this.mode === 'local' && this.audioPlayer.duration) {
            const progressPercent = (this.audioPlayer.currentTime / this.audioPlayer.duration) * 100;
            this.progressBar.style.width = `${progressPercent}%`;
            this.currentTimeEl.textContent = this.formatTime(this.audioPlayer.currentTime);
            this.durationEl.textContent = this.formatTime(this.audioPlayer.duration);
        }
    }

    updateDuration() {
        if (this.mode === 'local' && this.audioPlayer.duration) {
            this.durationEl.textContent = this.formatTime(this.audioPlayer.duration);
        }
    }

    formatTime(seconds) {
        const minutes = Math.floor(seconds / 60);
        seconds = Math.floor(seconds % 60);
        return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
    }

    setupPWAPrompt() {
        window.addEventListener('beforeinstallprompt', (e) => {
            e.preventDefault();
            this.deferredPrompt = e;
            this.installPrompt.classList.remove('hidden');
        });

        this.installBtn.addEventListener('click', () => {
            if (this.deferredPrompt) {
                this.deferredPrompt.prompt();
                this.deferredPrompt.userChoice.then((choiceResult) => {
                    if (choiceResult.outcome === 'accepted') console.log('User accepted the install prompt');
                    else console.log('User dismissed the install prompt');
                    this.deferredPrompt = null;
                    this.installPrompt.classList.add('hidden');
                });
            }
        });

        this.dismissBtn.addEventListener('click', () => {
            this.installPrompt.classList.add('hidden');
        });
    }

    showMessage(message) {
        console.log('Showing message:', message);
        const existingToasts = document.querySelectorAll('.toast-message');
        existingToasts.forEach(toast => toast.remove());
        const toast = document.createElement('div');
        toast.className = 'toast-message';
        toast.textContent = message;
        toast.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #ff69b4;
            color: #000000;
            padding: 10px 20px;
            border-radius: 8px;
            font-family: 'Courier New', monospace;
            font-weight: bold;
            z-index: 1000;
            border: 2px solid #ffffff;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
            animation: slideIn 0.3s ease;
        `;
        const style = document.createElement('style');
        style.textContent = `
            @keyframes slideIn {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
        `;
        document.head.appendChild(style);
        document.body.appendChild(toast);
        setTimeout(() => {
            toast.remove();
            style.remove();
        }, 3000);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM loaded, initializing player...');
    try {
        new KuromiPWAPlayer();
    } catch (error) {
        console.error('Initialization failed:', error);
    }
});