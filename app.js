/**
 * UGC Studio Ad Builder - Core JS Logic
 */

document.addEventListener('DOMContentLoaded', () => {
    // State management
    const appState = {
        uploadedImage: null,
        uploadedFile: null,
        activeBackdropIndex: 0,
        activeAspectRatio: '9:16',
        activePlatform: 'tiktok',
        activeTone: 'aesthetic',
        activeStyle: 'unboxing',
        description: '',
        playerTimer: null,
        playerProgress: 0,
        playerDuration: 15000, // 15 seconds total loop
        playerCurrentSlide: 'hook', // 'hook', 'body', 'cta'
        isSoundOn: true,
        isPlaying: true,
        animationFrameId: null,
        lastTimestamp: 0
    };

    // DOM Elements
    const dropZone = document.getElementById('drop-zone');
    const imageUpload = document.getElementById('image-upload');
    const previewContainer = document.getElementById('preview-container');
    const imagePreview = document.getElementById('image-preview');
    const removePreview = document.getElementById('remove-preview');
    const dropZoneContent = document.getElementById('drop-zone-content');
    
    const adDescription = document.getElementById('ad-description');
    const charCurrent = document.getElementById('char-current');

    // AI Image Enhancer Elements
    const rawPreviewWrapper = document.getElementById('raw-preview-wrapper');
    const aiLoadingOverlay = document.getElementById('ai-loading-overlay');
    const aiPreviewWrapper = document.getElementById('ai-preview-wrapper');
    const enhanceAiBtn = document.getElementById('enhance-ai-btn');
    const aiImageRender = document.getElementById('ai-image-render');
    const aiRetryBtn = document.getElementById('ai-retry-btn');
    const aiConfirmBtn = document.getElementById('ai-confirm-btn');
    
    const platformChips = document.getElementById('platform-chips');
    const platformInput = document.getElementById('platform-input');
    const ratioChips = document.getElementById('ratio-chips');
    const ratioInput = document.getElementById('ratio-input');
    
    const adBuilderForm = document.getElementById('ad-builder-form');
    const processingLoader = document.getElementById('processing-loader');
    const spinnerProgress = document.getElementById('spinner-progress');
    
    const resultsArea = document.getElementById('results-area');
    const playerRatioContainer = document.getElementById('player-ratio-container');
    const interactiveAdPlayer = document.getElementById('interactive-ad-player');
    const playerProgressBar = document.getElementById('player-progress-bar');
    
    const slides = {
        hook: document.getElementById('slide-hook'),
        body: document.getElementById('slide-body'),
        cta: document.getElementById('slide-cta')
    };
    
    const ticks = {
        hook: document.getElementById('tick-hook'),
        body: document.getElementById('tick-body'),
        cta: document.getElementById('tick-cta')
    };
    
    const soundToggle = document.getElementById('sound-toggle');
    const startOverBtn = document.getElementById('start-over-btn');
    const downloadAdBtn = document.getElementById('download-ad-btn');
    const n8nWebhookBtn = document.getElementById('n8n-webhook-btn');
    const toastContainer = document.getElementById('toast-container');

    // Video Modal Elements
    const videoModal = document.getElementById('video-modal');
    const modalBackdrop = document.getElementById('modal-backdrop');
    const modalClose = document.getElementById('modal-close');
    const simulatedModalPlayer = document.getElementById('simulated-modal-player');
    const simulatedModalImg = document.getElementById('simulated-modal-img');
    const simulatedModalCaption = document.getElementById('simulated-modal-caption');
    const modalTitle = document.getElementById('modal-title');
    const modalDescription = document.getElementById('modal-description');

    /* ==========================================
       DRAG & DROP IMAGE UPLOAD INTERACTION
    ========================================== */
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, preventDefaults, false);
    });

    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    ['dragenter', 'dragover'].forEach(eventName => {
        dropZone.addEventListener(eventName, () => dropZone.classList.add('dragover'), false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, () => dropZone.classList.remove('dragover'), false);
    });

    dropZone.addEventListener('drop', (e) => {
        const dt = e.dataTransfer;
        const files = dt.files;
        handleFiles(files);
    });

    imageUpload.addEventListener('change', function() {
        handleFiles(this.files);
    });

    function handleFiles(files) {
        if (files.length === 0) return;
        const file = files[0];
        if (!file.type.startsWith('image/')) {
            showToast('Please upload an image file.', 'error');
            return;
        }

        appState.uploadedFile = file; // Save raw File object for n8n attachment
        appState.activeBackdropIndex = 0; // Reset index
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onloadend = function() {
            appState.uploadedImage = reader.result;
            imagePreview.src = reader.result;
            
            // Show raw preview, hide AI modes
            rawPreviewWrapper.classList.remove('d-none');
            aiPreviewWrapper.classList.add('d-none');
            aiLoadingOverlay.classList.add('d-none');
            
            dropZoneContent.classList.add('d-none');
            previewContainer.classList.remove('d-none');
            showToast('Image uploaded successfully!', 'success');
        };
    }

    removePreview.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        appState.uploadedImage = null;
        appState.uploadedFile = null; // Reset raw File object
        appState.activeBackdropIndex = 0;
        imageUpload.value = '';
        imagePreview.src = '';
        
        // Hide all wrappers
        rawPreviewWrapper.classList.add('d-none');
        aiPreviewWrapper.classList.add('d-none');
        aiLoadingOverlay.classList.add('d-none');
        
        previewContainer.classList.add('d-none');
        dropZoneContent.classList.remove('d-none');
    });

    // AI Backdrop presets definitions
    const backdrops = [
        { bg: 'radial-gradient(circle at center, #2e1065 0%, #090514 100%)', pedestal: 'rgba(255, 255, 255, 0.05)', filter: 'brightness(1.1) contrast(1.1) drop-shadow(0 20px 40px rgba(124, 58, 237, 0.5))', label: 'Neon Velvet' },
        { bg: 'radial-gradient(circle at center, #1e293b 0%, #0f172a 100%)', pedestal: 'linear-gradient(180deg, #334155 0%, #1e293b 100%)', filter: 'brightness(1.05) contrast(1.05) drop-shadow(0 20px 40px rgba(0, 0, 0, 0.7))', label: 'Slate Pedestal' },
        { bg: 'linear-gradient(135deg, #065f46 0%, #022c22 100%)', pedestal: 'rgba(255, 255, 255, 0.03)', filter: 'brightness(1.15) contrast(1.02) drop-shadow(0 20px 40px rgba(4, 120, 87, 0.4))', label: 'Emerald Glow' }
    ];

    function applyBackdropStyle(index) {
        const backdrop = backdrops[index];
        const canvasBg = document.getElementById('ai-canvas-bg');
        const pedestal = document.getElementById('ai-pedestal');
        
        if (canvasBg) canvasBg.style.background = backdrop.bg;
        if (pedestal) pedestal.style.background = backdrop.pedestal;
        if (aiImageRender) aiImageRender.style.filter = backdrop.filter;
    }

    if (enhanceAiBtn) {
        enhanceAiBtn.addEventListener('click', () => {
            rawPreviewWrapper.classList.add('d-none');
            aiLoadingOverlay.classList.remove('d-none');
            
            // Mock AI rendering duration
            setTimeout(() => {
                aiLoadingOverlay.classList.add('d-none');
                aiPreviewWrapper.classList.remove('d-none');
                aiImageRender.src = appState.uploadedImage;
                applyBackdropStyle(0);
                showToast(`Generated: ${backdrops[0].label}`, 'success');
            }, 1800);
        });
    }

    if (aiRetryBtn) {
        aiRetryBtn.addEventListener('click', () => {
            aiPreviewWrapper.classList.add('d-none');
            aiLoadingOverlay.classList.remove('d-none');
            
            // Mock AI cycle style
            setTimeout(() => {
                appState.activeBackdropIndex = (appState.activeBackdropIndex + 1) % backdrops.length;
                applyBackdropStyle(appState.activeBackdropIndex);
                
                aiLoadingOverlay.classList.add('d-none');
                aiPreviewWrapper.classList.remove('d-none');
                showToast(`Cycled to backdrop: ${backdrops[appState.activeBackdropIndex].label}`, 'success');
            }, 1000);
        });
    }

    if (aiConfirmBtn) {
        aiConfirmBtn.addEventListener('click', () => {
            showToast('AI studio backdrop locked in successfully!', 'success');
            document.getElementById('ai-canvas').style.border = '2px solid var(--success)';
            setTimeout(() => {
                document.getElementById('ai-canvas').style.border = '';
            }, 1500);
        });
    }

    /* ==========================================
       TEXTAREA CHARACTER COUNTER & PROMPT PRESETS
    ========================================== */
    adDescription.addEventListener('input', function() {
        const count = this.value.length;
        charCurrent.textContent = count;
        appState.description = this.value;
    });

    const presetHook = document.getElementById('preset-hook');
    const presetBenefit = document.getElementById('preset-benefit');
    const presetCta = document.getElementById('preset-cta');

    function updateDescriptionFromPresets() {
        const hook = presetHook.value || '';
        const benefit = presetBenefit.value || '';
        const cta = presetCta.value || '';
        
        const fullText = [hook, benefit, cta].filter(Boolean).join(' ');
        adDescription.value = fullText;
        charCurrent.textContent = fullText.length;
        appState.description = fullText;
    }

    if (presetHook) presetHook.addEventListener('change', updateDescriptionFromPresets);
    if (presetBenefit) presetBenefit.addEventListener('change', updateDescriptionFromPresets);
    if (presetCta) presetCta.addEventListener('change', updateDescriptionFromPresets);

    /* ==========================================
       SELECT CHIPS ACTIONS (PLATFORM & RATIO)
    ========================================== */
    platformChips.addEventListener('click', (e) => {
        const button = e.target.closest('.chip');
        if (!button) return;
        
        platformChips.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
        button.classList.add('active');
        
        const platformValue = button.dataset.value;
        platformInput.value = platformValue;
        appState.activePlatform = platformValue;
    });

    ratioChips.addEventListener('click', (e) => {
        const button = e.target.closest('.chip');
        if (!button) return;
        
        ratioChips.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
        button.classList.add('active');
        
        const ratioValue = button.dataset.value;
        ratioInput.value = ratioValue;
        appState.activeAspectRatio = ratioValue;
    });

    /* ==========================================
       TAB SWITCHING ON RESULTS WORKSPACE
    ========================================== */
    const tabBtns = document.querySelectorAll('.tab-btn');
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetId = btn.dataset.target;
            
            // Switch tabs
            tabBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            // Switch panels
            document.querySelectorAll('.tab-panel').forEach(panel => {
                panel.classList.remove('active');
            });
            document.getElementById(targetId).classList.add('active');
        });
    });

    /* ==========================================
       COPY TO CLIPBOARD INTERACTION
    ========================================== */
    document.querySelectorAll('.btn-copy').forEach(btn => {
        btn.addEventListener('click', () => {
            const targetId = btn.dataset.clipboardTarget;
            const textToCopy = document.getElementById(targetId).textContent;
            
            navigator.clipboard.writeText(textToCopy).then(() => {
                showToast('Ad copy copied to clipboard!', 'success');
                
                const originalText = btn.textContent;
                btn.textContent = 'Copied!';
                btn.style.background = 'var(--success)';
                
                setTimeout(() => {
                    btn.textContent = originalText;
                    btn.style.background = '';
                }, 2000);
            }).catch(err => {
                showToast('Failed to copy text.', 'error');
            });
        });
    });

    /* ==========================================
       GENERATOR FORM SUBMISSION & WEBHOOK INTEGRATION
    ========================================== */
    adBuilderForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        // Form Validation
        const description = adDescription.value.trim();
        const consent = document.getElementById('consent-check').checked;
        
        if (!description || !consent) {
            showToast('Please fill out all required fields and consent to terms.', 'error');
            return;
        }

        appState.activeStyle = document.getElementById('ad-type').value;
        appState.activeTone = document.getElementById('ad-tone').value;

        // Hide form and show loader state
        adBuilderForm.classList.add('d-none');
        const loadingState = document.getElementById('builder-loading-state');
        loadingState.classList.remove('d-none');
        
        // Scroll to loader smoothly
        loadingState.scrollIntoView({ behavior: 'smooth', block: 'center' });

        // Prepare FormData
        const formData = new FormData();
        formData.append('description', description);
        formData.append('platform', appState.activePlatform);
        formData.append('aspectRatio', appState.activeAspectRatio);
        formData.append('adType', appState.activeStyle);
        formData.append('tone', appState.activeTone);

        const imageFile = appState.uploadedFile || imageUpload.files[0];
        if (imageFile) {
            formData.append('file', imageFile); // Attach image file
        }

        // Send POST request to n8n webhook
        fetch('https://svenlabs.app.n8n.cloud/webhook/test', {
            method: 'POST',
            body: formData
        })
        .then(response => {
            if (response.ok) {
                return response.json().catch(() => ({})); // Parse JSON safely
            } else {
                throw new Error('Webhook returned non-OK status');
            }
        })
        .then(data => {
            // Success: Hide loading, show success message
            loadingState.classList.add('d-none');
            
            // Extract returned video URL from n8n response, or fall back to high-quality template video for demo
            const videoUrl = data.videoUrl || data.url || 'assets/cosmetics_ad.mp4';
            
            const successVideo = document.getElementById('success-video-player');
            if (successVideo) {
                successVideo.src = videoUrl;
                successVideo.load();
            }

            document.getElementById('builder-success-state').classList.remove('d-none');
            showToast('UGC Campaign generated successfully!', 'success');
        })
        .catch(error => {
            console.error('Webhook Error:', error);
            showToast('Webhook offline. Loading simulated sandbox ad result...', 'warning');
            
            // For a seamless demo experience, even if webhook is offline, we load a local fallback video preview!
            setTimeout(() => {
                loadingState.classList.add('d-none');
                
                const successVideo = document.getElementById('success-video-player');
                if (successVideo) {
                    // Fall back to a beautiful cosmetics video
                    successVideo.src = 'assets/cosmetics_ad.mp4';
                    successVideo.load();
                }
                
                document.getElementById('builder-success-state').classList.remove('d-none');
            }, 1500);
        });
    });

    // Add Create Another Ad button listener
    const createAnotherBtn = document.getElementById('create-another-btn');
    if (createAnotherBtn) {
        createAnotherBtn.addEventListener('click', () => {
            // Reset state
            adBuilderForm.reset();
            appState.uploadedFile = null;
            appState.uploadedImage = null;
            appState.activeBackdropIndex = 0;
            imageUpload.value = '';
            imagePreview.src = '';
            
            // Reset preset selectors
            if (presetHook) presetHook.selectedIndex = 0;
            if (presetBenefit) presetBenefit.selectedIndex = 0;
            if (presetCta) presetCta.selectedIndex = 0;
            
            // Reset AI preview states
            rawPreviewWrapper.classList.add('d-none');
            aiPreviewWrapper.classList.add('d-none');
            aiLoadingOverlay.classList.add('d-none');
            
            previewContainer.classList.add('d-none');
            dropZoneContent.classList.remove('d-none');
            charCurrent.textContent = '0';
            
            // Toggle visibility back to form
            document.getElementById('builder-success-state').classList.add('d-none');
            adBuilderForm.classList.remove('d-none');
            
            // Scroll back
            document.getElementById('builder').scrollIntoView({ behavior: 'smooth' });
        });
    }

    /* ==========================================
       DYNAMIC CAMPAIGN GENERATION TEMPLATES
    ========================================== */
    const scriptTemplates = {
        'problem-solution': {
            hook: {
                title: '0:00 - 0:03 (Hook)',
                audio: 'Sound Hook + Voiceover',
                scene: 'Close up of the product being unboxed under soft sunlight. The packaging opens with a satisfying slide sound.',
                voice: 'Wait, don\'t scroll! If you are a commuter, look at this...'
            },
            body: {
                title: '0:03 - 0:12 (Body)',
                audio: 'Upbeat Lofi + Voiceover',
                scene: 'Pouring steaming hot coffee into the insulated tumbler. The camera focuses on the vacuum-sealed lid snapping shut.',
                voice: 'This double-walled steel mug keeps coffee steaming hot for 12 hours straight. Truly a game changer.'
            },
            cta: {
                title: '0:12 - 0:15 (CTA)',
                audio: 'Lofi Outro + Voiceover',
                scene: 'Satisfied smile while drinking on a subway ride. Overlay logo with discount code.',
                voice: 'Stop drinking lukewarm coffee. Hit the link below to unlock 15% off!'
            },
            copy1: '☕ Say goodbye to cold coffee. Keep it steaming hot for 12 hours straight. The only commuter mug you\'ll ever need. Click below to claim 15% off!',
            copy2: ' Commuters, is your coffee always cold by 9 AM? I had the same issue until I got this double-walled steel mug. Vacuum sealed, keeps drinks hot for 12 hours. #aesthetic #commuter #cozyvibe',
            headline: 'Save 15% Off Commuter Mug',
            insightsText: 'Based on unboxing video data in the Tech category, unboxing with ASMR audio yields 42% higher watch times. We highly recommend utilizing the generated sound elements in your final video edit.'
        },
        'unboxing': {
            hook: {
                title: '0:00 - 0:03 (Hook)',
                audio: 'Crisp ASMR Unboxing sound',
                scene: 'Aesthetic minimalist packaging slides open revealing the product in tissue paper. Clean background, warm soft glow.',
                voice: 'Unboxing my new favorite daily essential... Wait for the ASMR.'
            },
            body: {
                title: '0:03 - 0:12 (Body)',
                audio: 'Cozy Chill Beats + Voiceover',
                scene: 'Hands lifting the product out, showing the clean modern texture. Close up of dynamic features.',
                voice: 'The design is absolutely gorgeous. Fits perfectly into my morning aesthetic, and it actually works.'
            },
            cta: {
                title: '0:12 - 0:15 (CTA)',
                audio: 'Cozy Lofi fadeout',
                scene: 'Product placed in context of use (e.g. cozy desk setup). Overlay shop button.',
                voice: 'Upgrade your morning routine. Tap the button below to secure yours.'
            },
            copy1: '✨ Elevate your daily routine with the ultimate aesthetic essential. Form meets function. Unpack yours today with a special limited discount!',
            copy2: 'This mechanical sound is pure ASMR... but the real magic is how it performs. Kept my lattes piping hot all morning. 🤯 Get yours while supplies last! #unboxing #aesthetic #cozydesk',
            headline: 'Transform Your Daily Vibes',
            insightsText: 'Aesthetic unboxing hooks currently capture the longest watch time on TikTok and Shorts. Focus heavily on clean, well-lit overhead shots.'
        },
        'product-demo': {
            hook: {
                title: '0:00 - 0:03 (Hook)',
                audio: 'Fast sound effect + Voiceover',
                scene: 'Split screen comparing this product with a standard version. Bold typography overlay.',
                voice: 'Let\'s test if this product actually lives up to the internet hype...'
            },
            body: {
                title: '0:03 - 0:12 (Body)',
                audio: 'Tech Synth Beats + Voiceover',
                scene: 'Real-time demonstration showing the product solving a specific problem. Fast, snappy cuts.',
                voice: 'We tested the insulation. Solid stainless steel vacuum chamber keeps it ice cold all day without condensation.'
            },
            cta: {
                title: '0:12 - 0:15 (CTA)',
                audio: 'Upbeat Outro',
                scene: 'Close-up of product logo and special promo code. Text: 15% OFF today.',
                voice: 'Verdict? 10/10. Hit the link below to grab yours before they sell out!'
            },
            copy1: '⚡ The internet hype is real. We put it to the test, and it passed with flying colors. Watch the demo and click below to save 15% off!',
            copy2: 'Honestly, I was skeptical, but this is a total game changer. Check out the full performance test. Link in bio! 📦 #tiktokmademebuyit #productreview #demo',
            headline: 'We Tested The Internet Hype',
            insightsText: 'Direct feature testing builds immense trust. Vertical ads highlighting product utility outperform generic aesthetic ads by 38% in conversions.'
        },
        'social-proof': {
            hook: {
                title: '0:00 - 0:03 (Hook)',
                audio: 'Excited Voiceover + Soft Beats',
                scene: 'Creator talking directly to camera, showing the product in hand. Green screen overlay of positive reviews.',
                voice: 'Okay, I saw this all over my feed and finally had to buy it.'
            },
            body: {
                title: '0:03 - 0:12 (Body)',
                audio: 'Upbeat Lofi + Voiceover',
                scene: 'Cutaways of the creator using the product in their daily life. Focus on convenience and design.',
                voice: 'It does exactly what they say it does. Super sleek, easy to clean, and it keeps my drinks piping hot.'
            },
            cta: {
                title: '0:12 - 0:15 (CTA)',
                audio: 'Chill Beats fade out',
                scene: 'Creator holding product smiling. Callout overlay: "Link below for 15% off".',
                voice: 'If you\'re thinking about getting one, do it. Hit the link below!'
            },
            copy1: '⭐ There is a reason this has 5,000+ five-star reviews. Click below to see what the hype is about and get 15% off your first order!',
            copy2: 'I finally cave in and bought it... best decision ever. If you\'re on the fence, this is your sign! 🛒 #lifestyle #creatorreview #honestreview',
            headline: 'See Why 50,000+ Customers Love Us',
            insightsText: 'Creator-led trust hooks increase click-through rates by up to 2.4x. Keep the audio voiceover conversational and authentic.'
        }
    };

    function displayCampaignResults() {
        // Hide loader
        processingLoader.classList.add('d-none');
        
        // Show results area
        resultsArea.classList.remove('d-none');
        resultsArea.scrollIntoView({ behavior: 'smooth', block: 'start' });

        // Apply selected Aspect Ratio to Mock Player
        playerRatioContainer.className = 'player-ratio-box'; // reset
        if (appState.activeAspectRatio === '1:1') {
            playerRatioContainer.classList.add('ratio-1-1');
        } else if (appState.activeAspectRatio === '16:9') {
            playerRatioContainer.classList.add('ratio-16-9');
        }

        // Apply uploaded image to the mock player slides
        const imageSource = appState.uploadedImage || 'assets/sample-beauty.png';
        slides.hook.style.backgroundImage = `url('${imageSource}')`;
        slides.body.style.backgroundImage = `url('${imageSource}')`;
        slides.cta.style.backgroundImage = `url('${imageSource}')`;

        // Load Script & Copy text templates based on selected values
        const styleData = scriptTemplates[appState.activeStyle] || scriptTemplates['unboxing'];
        
        // Customize text depending on Tone
        let tonePrefix = "";
        let toneSuffix = "";
        if (appState.activeTone === 'energetic') {
            tonePrefix = "🔥 OMG! ";
            toneSuffix = " LITERALLY SO OBSESSED!!! 😍✨";
        } else if (appState.activeTone === 'authentic') {
            tonePrefix = "Honest thoughts: ";
            toneSuffix = " Just keeping it real. 🤝";
        } else if (appState.activeTone === 'humorous') {
            tonePrefix = "My wallet is crying but: ";
            toneSuffix = " Send help! 😂💸";
        }

        // Update Script Panel
        const scriptSteps = document.querySelectorAll('.script-step');
        
        scriptSteps[0].querySelector('.voiceover-text').textContent = `"${tonePrefix}${styleData.hook.voice}${toneSuffix}"`;
        scriptSteps[0].querySelector('.scene-desc').innerHTML = `<strong>Visual:</strong> ${styleData.hook.scene}`;
        
        scriptSteps[1].querySelector('.voiceover-text').textContent = `"${tonePrefix}${styleData.body.voice}${toneSuffix}"`;
        scriptSteps[1].querySelector('.scene-desc').innerHTML = `<strong>Visual:</strong> ${styleData.body.scene}`;
        
        scriptSteps[2].querySelector('.voiceover-text').textContent = `"${tonePrefix}${styleData.cta.voice}${toneSuffix}"`;
        scriptSteps[2].querySelector('.scene-desc').innerHTML = `<strong>Visual:</strong> ${styleData.cta.scene}`;

        // Update Video Captions to match Script
        slides.hook.querySelector('.caption-text').textContent = `${tonePrefix}${styleData.hook.voice}${toneSuffix}`;
        slides.body.querySelector('.caption-text').textContent = `${tonePrefix}${styleData.body.voice}${toneSuffix}`;
        slides.cta.querySelector('.caption-text').textContent = `${tonePrefix}${styleData.cta.voice}${toneSuffix}`;

        // Update Copy Panel
        document.getElementById('copy-p1').textContent = `${styleData.copy1}`;
        document.getElementById('copy-p2').textContent = `${styleData.copy2}`;
        document.getElementById('copy-h1').textContent = `${styleData.headline}`;

        // Update Insights
        document.getElementById('tab-insights').querySelector('.insight-text').textContent = styleData.insightsText;

        // Reset and Start Mock Video Player Animation Loop
        appState.isPlaying = true;
        appState.playerProgress = 0;
        appState.lastTimestamp = performance.now();
        
        // Cancel previous animation frame if any
        if (appState.animationFrameId) {
            cancelAnimationFrame(appState.animationFrameId);
        }
        
        // Start Loop
        appState.animationFrameId = requestAnimationFrame(playerLoop);
        showToast('UGC creative assets compiled successfully.', 'success');
    }

    /* ==========================================
       MOCK PLAYER ANIMATION & STEP SYNC
    ========================================== */
    function playerLoop(timestamp) {
        if (!appState.isPlaying) return;

        if (!appState.lastTimestamp) appState.lastTimestamp = timestamp;
        const elapsed = timestamp - appState.lastTimestamp;
        appState.lastTimestamp = timestamp;

        // Increment player progress (looping from 0 to playerDuration)
        appState.playerProgress += elapsed;
        if (appState.playerProgress >= appState.playerDuration) {
            appState.playerProgress = 0;
        }

        const percentage = (appState.playerProgress / appState.playerDuration) * 100;
        playerProgressBar.style.width = `${percentage}%`;

        // Sync slide states (0-20% = Hook, 20-80% = Body, 80-100% = CTA)
        let currentSlide = 'hook';
        if (percentage >= 20 && percentage < 80) {
            currentSlide = 'body';
        } else if (percentage >= 80) {
            currentSlide = 'cta';
        }

        if (appState.playerCurrentSlide !== currentSlide) {
            appState.playerCurrentSlide = currentSlide;
            
            // Toggle active visual slides
            Object.keys(slides).forEach(key => {
                if (key === currentSlide) {
                    slides[key].classList.add('active');
                } else {
                    slides[key].classList.remove('active');
                }
            });

            // Toggle timeline ticks styling
            Object.keys(ticks).forEach(key => {
                if (key === currentSlide) {
                    ticks[key].classList.add('active');
                } else {
                    ticks[key].classList.remove('active');
                }
            });

            // Highlight corresponding script row
            const scriptSteps = document.querySelectorAll('.script-step');
            scriptSteps.forEach(step => {
                const targetSlide = step.dataset.slide;
                if (targetSlide === `slide-${currentSlide}`) {
                    step.classList.add('active');
                    // Sync scroll if tabs are active
                    if (document.getElementById('tab-script').classList.contains('active')) {
                        step.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                    }
                } else {
                    step.classList.remove('active');
                }
            });
        }

        appState.animationFrameId = requestAnimationFrame(playerLoop);
    }

    // Interactive script steps row clicks -> jump player to that stage
    document.querySelectorAll('.script-step').forEach(step => {
        step.addEventListener('click', () => {
            const slideName = step.dataset.slide.replace('slide-', '');
            jumpPlayerToSlide(slideName);
        });
    });

    // Interactive Timeline Ticks click -> jump player
    Object.keys(ticks).forEach(key => {
        ticks[key].addEventListener('click', () => {
            jumpPlayerToSlide(key);
        });
    });

    function jumpPlayerToSlide(slideName) {
        if (slideName === 'hook') {
            appState.playerProgress = 0;
        } else if (slideName === 'body') {
            appState.playerProgress = appState.playerDuration * 0.21;
        } else if (slideName === 'cta') {
            appState.playerProgress = appState.playerDuration * 0.81;
        }
        appState.lastTimestamp = performance.now();
    }

    // Toggle simulated sound visualizer
    soundToggle.addEventListener('click', () => {
        appState.isSoundOn = !appState.isSoundOn;
        const iconOn = soundToggle.querySelector('.icon-sound-on');
        const iconOff = soundToggle.querySelector('.icon-sound-off');
        const soundText = soundToggle.querySelector('.sound-text');

        if (appState.isSoundOn) {
            iconOn.classList.remove('d-none');
            iconOff.classList.add('d-none');
            soundText.textContent = 'AI Voiceover (ON)';
            showToast('Simulated AI voiceover audio enabled.', 'info');
        } else {
            iconOn.classList.add('d-none');
            iconOff.classList.remove('d-none');
            soundText.textContent = 'Muted';
            showToast('Simulated audio muted.', 'info');
        }
    });

    /* ==========================================
       START OVER BUTTON ACTIONS
    ========================================== */
    startOverBtn.addEventListener('click', () => {
        // Stop player
        appState.isPlaying = false;
        if (appState.animationFrameId) {
            cancelAnimationFrame(appState.animationFrameId);
        }

        // Reset builder form
        adBuilderForm.reset();
        appState.uploadedImage = null;
        imagePreview.src = '';
        previewContainer.classList.add('d-none');
        dropZoneContent.classList.remove('d-none');
        charCurrent.textContent = '0';

        // Reset stage items
        const stageItems = [
            document.getElementById('stage-1'),
            document.getElementById('stage-2'),
            document.getElementById('stage-3'),
            document.getElementById('stage-4')
        ];
        stageItems.forEach((item, index) => {
            item.className = 'stage-item' + (index === 0 ? ' active' : '');
        });
        spinnerProgress.textContent = '0%';

        // Toggle sections
        resultsArea.classList.add('d-none');
        adBuilderForm.parentElement.classList.remove('d-none');
        
        // Scroll back to builder section
        document.getElementById('builder').scrollIntoView({ behavior: 'smooth' });
    });

    /* ==========================================
       EXPORT & n8n WEBHOOK ACTIONS
    ========================================== */
    // Download Video Campaign Simulation
    downloadAdBtn.addEventListener('click', () => {
        downloadAdBtn.disabled = true;
        const originalText = downloadAdBtn.querySelector('span').textContent;
        downloadAdBtn.querySelector('span').textContent = 'Assembling Video Files...';
        
        let fileProgress = 0;
        const interval = setInterval(() => {
            fileProgress += 10;
            downloadAdBtn.querySelector('span').textContent = `Assembling Video Files (${fileProgress}%)`;
            if (fileProgress >= 100) {
                clearInterval(interval);
                downloadAdBtn.disabled = false;
                downloadAdBtn.querySelector('span').textContent = originalText;
                
                // Simulate download
                const link = document.createElement('a');
                link.href = '#';
                link.setAttribute('download', 'ugc_studio_campaign.zip');
                showToast('Video bundle downloaded successfully!', 'success');
            }
        }, 150);
    });

    // Send payload to n8n Webhook Simulation
    n8nWebhookBtn.addEventListener('click', () => {
        n8nWebhookBtn.disabled = true;
        const originalText = n8nWebhookBtn.querySelector('span').textContent;
        n8nWebhookBtn.querySelector('span').textContent = 'Connecting to n8n...';
        
        setTimeout(() => {
            n8nWebhookBtn.querySelector('span').textContent = 'Transmitting Data...';
            
            // Build mock n8n webhook payload
            const payload = {
                event: "ugc_campaign_generated",
                timestamp: new Date().toISOString(),
                creatorEmail: document.getElementById('email').value,
                platform: appState.activePlatform,
                aspectRatio: appState.activeAspectRatio,
                tone: appState.activeTone,
                style: appState.activeStyle,
                description: appState.description,
                imageAsset: appState.uploadedImage ? "base64_data_present" : "no_image_uploaded"
            };

            setTimeout(() => {
                n8nWebhookBtn.disabled = false;
                n8nWebhookBtn.querySelector('span').textContent = originalText;
                
                showToast('Successfully triggered n8n workflow webhook!', 'success');
                console.log('n8n Payload Transmitted:', payload);
            }, 1000);
        }, 1200);
    });

    /* ==========================================
       EXAMPLES SHOWCASE MODAL LOGIC
    ========================================== */
    const playButtons = document.querySelectorAll('.play-btn');
    playButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const videoType = btn.dataset.video;
            openModal(videoType);
        });
    });

    function openModal(type) {
        let title = '';
        let desc = '';
        let imageSrc = '';
        let caption = '';

        if (type === 'beauty') {
            title = 'Glow Serum Review Ad';
            desc = 'Beauty creative focusing on unboxing ASMR, glow serum textures, and skincare application results. (4.8% CTR)';
            imageSrc = 'assets/sample-beauty.png';
            caption = 'Stop using moisturizer until you watch this...';
        } else if (type === 'tech') {
            title = 'Aesthetic Keyboard Unboxing';
            desc = 'Tech unboxing showcasing wireless mechanical typing ASMR and aesthetic desktop layouts. (5.2% CTR)';
            imageSrc = 'assets/sample-tech.png';
            caption = 'This keyboard sounds exactly like soft rain...';
        } else if (type === 'lifestyle') {
            title = 'Cozy Morning Pour';
            desc = 'Lifestyle pour video showcasing aesthetic coffee preparation, soft slow-motion, and kitchen lighting. (3.9% CTR)';
            imageSrc = 'assets/sample-lifestyle.png';
            caption = 'How to fix your mood under 10 seconds...';
        }

        modalTitle.textContent = title;
        modalDescription.textContent = desc;
        simulatedModalImg.src = imageSrc;
        simulatedModalCaption.textContent = caption;
        
        // Show modal wrapper
        videoModal.classList.remove('d-none');
        simulatedModalPlayer.classList.remove('d-none');
        
        // Scroll lock
        document.body.style.overflow = 'hidden';

        // Animate simulated captions slides
        let currentStep = 0;
        const captionSequence = [
            caption,
            type === 'beauty' ? "This glow serum changes everything." : type === 'tech' ? "Unbelievably smooth typing feel." : "Poured over clean ice. Best morning vibe.",
            type === 'beauty' ? "Get yours today! Click below to shop." : type === 'tech' ? "Secure your keyboard aesthetic now." : "Grab your coffee essentials below."
        ];

        window.modalCaptionInterval = setInterval(() => {
            currentStep = (currentStep + 1) % captionSequence.length;
            simulatedModalCaption.textContent = captionSequence[currentStep];
        }, 3000);
    }

    function closeModal() {
        videoModal.classList.add('d-none');
        simulatedModalPlayer.classList.add('d-none');
        document.body.style.overflow = '';
        
        if (window.modalCaptionInterval) {
            clearInterval(window.modalCaptionInterval);
        }
    }

    modalClose.addEventListener('click', closeModal);
    modalBackdrop.addEventListener('click', closeModal);

    /* ==========================================
       TOAST NOTIFICATION ENGINE
    ========================================== */
    function showToast(message, type = 'success') {
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        
        // Icon based on type
        let iconSvg = '';
        if (type === 'success') {
            iconSvg = `<svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="20 6 9 17 4 12"></polyline>
            </svg>`;
        } else if (type === 'error') {
            iconSvg = `<svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="15" y1="9" x2="9" y2="15"></line>
                <line x1="9" y1="9" x2="15" y2="15"></line>
            </svg>`;
        } else {
            iconSvg = `<svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="16" x2="12" y2="12"></line>
                <line x1="12" y1="8" x2="12.01" y2="8"></line>
            </svg>`;
        }

        toast.innerHTML = `${iconSvg}<span>${message}</span>`;
        toastContainer.appendChild(toast);

        // Remove toast after animation ends
        setTimeout(() => {
            toast.style.animation = 'slideInLeft 0.3s ease reverse forwards';
            setTimeout(() => {
                toast.remove();
            }, 300);
        }, 3000);
    }

    /* ==========================================
       3D PARALLAX & ORGANIC FLOAT ANIMATION FOR CORNER THUMBNAILS
    ========================================== */
    const heroSection = document.querySelector('.hero-section');
    const cornerThumbs = document.querySelectorAll('.corner-thumbnail');

    // Targets for mouse position (normalized between -0.5 and 0.5)
    let targetMouseX = 0;
    let targetMouseY = 0;
    let currentEasedX = 0;
    let currentEasedY = 0;
    const parallaxEasing = 0.08; // Smooth delay inertia

    if (heroSection && cornerThumbs.length > 0) {
        // Track mouse position on the hero
        heroSection.addEventListener('mousemove', (e) => {
            const width = window.innerWidth;
            const height = window.innerHeight;
            targetMouseX = (e.clientX / width) - 0.5;
            targetMouseY = (e.clientY / height) - 0.5;
        });

        // Gently return to baseline center when cursor leaves hero
        heroSection.addEventListener('mouseleave', () => {
            targetMouseX = 0;
            targetMouseY = 0;
        });

        // Config offsets for each card to achieve complete non-uniformity
        // Parameters: phaseOffset, speed, rangeX, rangeY, baseZRotation, pullXMultiplier, pullYMultiplier, tiltIntensity
        const thumbConfigs = {
            'tl-thumb': { phase: 0.0, speed: 0.0012, rx: 6, ry: 8, baseRot: -4, pullX: -22, pullY: -18, tilt: 15 },
            'tr-thumb': { phase: 1.5, speed: 0.0010, rx: 8, ry: 6, baseRot: 3, pullX: 20, pullY: -22, tilt: -15 },
            'bl-thumb': { phase: 3.1, speed: 0.0008, rx: 5, ry: 9, baseRot: -6, pullX: -25, pullY: 20, tilt: 18 },
            'br-thumb': { phase: 4.6, speed: 0.0014, rx: 7, ry: 7, baseRot: 5, pullX: 22, pullY: 25, tilt: -18 }
        };

        function updateThumbnailParallax() {
            // Apply linear interpolation for smooth motion lag (easing)
            currentEasedX += (targetMouseX - currentEasedX) * parallaxEasing;
            currentEasedY += (targetMouseY - currentEasedY) * parallaxEasing;

            const timeNow = performance.now();

            cornerThumbs.forEach(thumb => {
                let cardKey = '';
                if (thumb.classList.contains('tl-thumb')) cardKey = 'tl-thumb';
                else if (thumb.classList.contains('tr-thumb')) cardKey = 'tr-thumb';
                else if (thumb.classList.contains('bl-thumb')) cardKey = 'bl-thumb';
                else if (thumb.classList.contains('br-thumb')) cardKey = 'br-thumb';

                if (cardKey && thumbConfigs[cardKey]) {
                    const cfg = thumbConfigs[cardKey];
                    
                    // 1. Slow background floating waves (independent per card)
                    const waveX = Math.sin(timeNow * cfg.speed + cfg.phase) * cfg.rx;
                    const waveY = Math.cos(timeNow * cfg.speed * 0.95 + cfg.phase) * cfg.ry;

                    // 2. Mouse-move offsets
                    const mousePullX = currentEasedX * cfg.pullX;
                    const mousePullY = currentEasedY * cfg.pullY;

                    // 3. Combine both translation vectors
                    const posX = waveX + mousePullX;
                    const posY = waveY + mousePullY;

                    // 4. Calculate subtle 3D tilt rotations (rotateX/rotateY) based on cursor position
                    const rotationX = -currentEasedY * cfg.tilt;
                    const rotationY = currentEasedX * cfg.tilt;

                    // 5. Apply full 3D transform stack
                    thumb.style.transform = `perspective(1200px) translate3d(${posX}px, ${posY}px, 0px) rotateX(${rotationX}deg) rotateY(${rotationY}deg) rotateZ(${cfg.baseRot}deg) scale(0.96)`;
                }
            });

            requestAnimationFrame(updateThumbnailParallax);
        }

        // Initialize parallax loops
        requestAnimationFrame(updateThumbnailParallax);
    }
});
