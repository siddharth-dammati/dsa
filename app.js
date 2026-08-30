document.addEventListener('DOMContentLoaded', () => {

    // ==========================================
    // FIREBASE CONFIGURATION (Paste yours here)
    // ==========================================
    const firebaseConfig = {
        apiKey: "AIzaSyB4FWkNIBoU6ReKRKyjoUABL7E9xSSi1kQ",
        authDomain: "dsasheet-7ae5f.firebaseapp.com",
        projectId: "dsasheet-7ae5f",
        storageBucket: "dsasheet-7ae5f.firebasestorage.app",
        messagingSenderId: "1080707822064",
        appId: "1:1080707822064:web:0cf423026c3e11f885ad35",
        measurementId: "G-ES2Q2GQPJN"
    };

    let db;
    let auth;
    let currentUser = null;

    // Initialize Firebase only if the user has replaced the config
    if (firebaseConfig.apiKey !== "YOUR_API_KEY") {
        firebase.initializeApp(firebaseConfig);
        db = firebase.firestore();
        auth = firebase.auth();

        // Setup Auth Listeners
        auth.onAuthStateChanged(user => {
            if (user) {
                currentUser = user;
                document.getElementById('google-login-btn').style.display = 'none';
                document.getElementById('user-profile').style.display = 'flex';
                document.getElementById('user-name').textContent = user.displayName;
                document.getElementById('user-avatar').src = user.photoURL || `https://ui-avatars.com/api/?name=${user.displayName}`;
                
                // Fetch progress from Firestore
                fetchProgressFromFirebase();
            } else {
                currentUser = null;
                document.getElementById('google-login-btn').style.display = 'flex';
                document.getElementById('user-profile').style.display = 'none';
                
                // Revert to local storage
                userProgress = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
                updateOverallProgress();
                renderTopics();
                renderQuestions(searchInput.value.toLowerCase().trim());
            }
        });

        // Google Login
        document.getElementById('google-login-btn').addEventListener('click', () => {
            const provider = new firebase.auth.GoogleAuthProvider();
            auth.signInWithPopup(provider).catch(error => {
                console.error("Login failed:", error);
                alert("Login failed. Check console for details.");
            });
        });

        // Logout
        document.getElementById('logout-btn').addEventListener('click', () => {
            auth.signOut();
        });
    } else {
        document.getElementById('google-login-btn').addEventListener('click', () => {
            alert("Firebase is not configured yet! Please paste your Firebase Config in app.js first.");
        });
    }

    async function fetchProgressFromFirebase() {
        if (!currentUser || !db) return;
        try {
            const doc = await db.collection('users').doc(currentUser.uid).get();
            if (doc.exists) {
                const data = doc.data();
                if (data.progress) {
                    userProgress = data.progress;
                    // Keep local storage in sync
                    localStorage.setItem(STORAGE_KEY, JSON.stringify(userProgress));
                    updateOverallProgress();
                    renderTopics();
                    renderQuestions(searchInput.value.toLowerCase().trim());
                }
            }
        } catch (error) {
            console.error("Error fetching progress:", error);
        }
    }

    async function syncProgressToFirebase() {
        if (!currentUser || !db) return;
        try {
            await db.collection('users').doc(currentUser.uid).set({
                progress: userProgress,
                lastUpdated: firebase.firestore.FieldValue.serverTimestamp()
            }, { merge: true });
        } catch (error) {
            console.error("Error syncing progress:", error);
        }
    }
    const topicsCarousel = document.getElementById('topics-carousel');
    const questionsList = document.getElementById('questions-list');
    const searchInput = document.getElementById('search-input');
    const resetTopicBtn = document.getElementById('reset-topic-btn');
    const currentTopicTitle = document.getElementById('current-topic-title');
    
    const overallSolvedCount = document.getElementById('overall-solved-count');
    const overallProgressBar = document.getElementById('overall-progress-bar');
    const resetBtn = document.getElementById('reset-btn');
    const searchBtn = document.querySelector('.search-btn');
    const navIcons = document.querySelectorAll('.sidebar-icons .nav-icon');

    // Sidebar navigation active state
    navIcons.forEach(icon => {
        icon.addEventListener('click', () => {
            navIcons.forEach(nav => nav.classList.remove('active'));
            icon.classList.add('active');
        });
    });

    // Search button focus
    searchBtn.addEventListener('click', () => {
        searchInput.focus();
    });

    const STORAGE_KEY = 'dsa_tracker_v3';
    // Migrate old if exists
    if (localStorage.getItem('dsa_premium_progress') && !localStorage.getItem(STORAGE_KEY)) {
        localStorage.setItem(STORAGE_KEY, localStorage.getItem('dsa_premium_progress'));
    }
    
    let userProgress = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
    let currentTopicIndex = -1; // -1 means all topics
    
    const colors = ['var(--card-yellow)', 'var(--card-purple)', 'var(--card-blue)', 'var(--card-green)', 'var(--card-pink)'];

    let totalQuestions = 0;

    function init() {
        totalQuestions = dsaData.reduce((acc, topic) => acc + topic.questions.length, 0);
        renderTopics();
        renderQuestions();
        updateOverallProgress();
    }

    function saveProgress() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(userProgress));
        updateOverallProgress();
        // Update specific topic card progress
        renderTopics();
        
        // Sync to firebase if logged in
        if (typeof syncProgressToFirebase === 'function') {
            syncProgressToFirebase();
        }
    }

    function updateOverallProgress() {
        const totalSolved = Object.keys(userProgress).length;
        const percentage = totalQuestions === 0 ? 0 : Math.round((totalSolved / totalQuestions) * 100);
        
        overallSolvedCount.textContent = `${totalSolved}/${totalQuestions}`;
        overallProgressBar.style.width = `${percentage}%`;
    }

    function renderTopics() {
        topicsCarousel.innerHTML = '';
        
        dsaData.forEach((topic, tIndex) => {
            const topicTotal = topic.questions.length;
            const topicSolved = topic.questions.filter((q, qIndex) => userProgress[`${tIndex}-${qIndex}`]).length;
            const percentage = topicTotal === 0 ? 0 : (topicSolved / topicTotal) * 100;
            
            const bgColor = colors[tIndex % colors.length];
            const borderColor = '#2b2b2b';

            const card = document.createElement('div');
            card.className = 'topic-card';
            card.style.backgroundColor = bgColor;
            
            // Dummy avatars logic for aesthetics
            const avatarsHtml = `
                <img style="border-color: ${bgColor}" src="https://ui-avatars.com/api/?name=C&background=random&color=fff" alt="">
                <img style="border-color: ${bgColor}" src="https://ui-avatars.com/api/?name=P&background=random&color=fff" alt="">
                <img style="border-color: ${bgColor}" src="https://ui-avatars.com/api/?name=A&background=random&color=fff" alt="">
                <div class="avatar-count" style="border-color: ${bgColor}">+${topicTotal}</div>
            `;

            card.innerHTML = `
                <div>
                    <div class="card-top">
                        <span class="category-badge">Topic ${tIndex + 1}</span>
                        <i class="fa-regular fa-bookmark bookmark-icon"></i>
                    </div>
                    <div class="topic-title">${topic.topic}</div>
                    
                    <div class="card-progress-info">
                        <span>Progress</span>
                        <span>${topicSolved}/${topicTotal} questions</span>
                    </div>
                    <div class="progress-bar-bg" style="background-color: rgba(0,0,0,0.1)">
                        <div class="progress-bar-fill" style="width: ${percentage}%"></div>
                    </div>
                </div>
                
                <div class="card-bottom">
                    <div class="avatars">
                        ${avatarsHtml}
                    </div>
                    <button class="btn-primary">Continue</button>
                </div>
            `;
            
            const continueBtn = card.querySelector('.btn-primary');
            continueBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                openTopicDetailView(tIndex);
            });

            // Card click also does the same
            card.addEventListener('click', () => {
                openTopicDetailView(tIndex);
            });

            topicsCarousel.appendChild(card);
        });
    }

    const dashboardView = document.getElementById('dashboard-view');
    const topicDetailView = document.getElementById('topic-detail-view');
    const detailTopicTitle = document.getElementById('detail-topic-title');
    const detailTopicCount = document.getElementById('detail-topic-count');
    const detailTopicProgress = document.getElementById('detail-topic-progress');
    const detailQuestionsList = document.getElementById('detail-questions-list');
    const backToDashboardBtn = document.getElementById('back-to-dashboard');

    backToDashboardBtn.addEventListener('click', () => {
        topicDetailView.style.display = 'none';
        dashboardView.style.display = 'block';
        currentTopicIndex = -1;
        renderQuestions();
        updateOverallProgress(); // Re-render to ensure numbers are updated
    });

    function openTopicDetailView(tIndex) {
        currentTopicIndex = tIndex;
        dashboardView.style.display = 'none';
        topicDetailView.style.display = 'flex';
        
        detailTopicTitle.textContent = dsaData[tIndex].topic;
        renderDetailQuestions(tIndex);
    }

    function renderDetailQuestions(tIndex) {
        detailQuestionsList.innerHTML = '';
        
        const topic = dsaData[tIndex];
        const topicTotal = topic.questions.length;
        let topicSolved = 0;

        let qNumberCounter = 1;

        topic.questions.forEach((q, qidx) => {
            const isSolved = userProgress[`${tIndex}-${qidx}`];
            if (isSolved) topicSolved++;
            
            const rowClass = isSolved ? 'question-row completed' : 'question-row';
            const checkboxClass = isSolved ? 'custom-checkbox checked' : 'custom-checkbox';
            
            let companiesHtml = 'No company specified';
            if (q.companies) {
                // Keep it as a simple text string, maybe truncated to fit nicely in the sub-title
                companiesHtml = q.companies.split(/[+,]+/).map(c => c.trim()).filter(c => c && c !== 'IQ' && c !== 'Interview Qs').join(', ');
            }
            
            const difficultyHtml = `<span class="difficulty-badge diff-${q.difficulty || 'Medium'}">${q.difficulty || 'Medium'}</span>`;
            const questionLink = q.link ? q.link : '#';
            const numStr = qNumberCounter < 10 ? `0${qNumberCounter}` : `${qNumberCounter}`;
            qNumberCounter++;

            const row = document.createElement('div');
            row.className = rowClass;
            row.innerHTML = `
                <div class="q-col-lesson">
                    <div class="${checkboxClass}" data-tid="${tIndex}" data-qid="${qidx}">
                        <i class="fa-solid fa-check"></i>
                    </div>
                    <div>
                        <div class="q-name">
                            <span class="q-number">${numStr}.</span> 
                            <a href="${questionLink}" target="_blank" rel="noopener noreferrer">${q.name}</a>
                        </div>
                        <div class="q-sub" style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 400px;">
                            ${companiesHtml}
                        </div>
                    </div>
                </div>
                <div class="q-col-teacher">
                    ${difficultyHtml}
                </div>
                <div class="q-col-duration">
                    ${q.remarks ? q.remarks : '-'}
                </div>
            `;
            
            const cb = row.querySelector('.custom-checkbox');
            cb.addEventListener('click', (e) => {
                if (userProgress[`${tIndex}-${qidx}`]) {
                    delete userProgress[`${tIndex}-${qidx}`];
                    cb.classList.remove('checked');
                    row.classList.remove('completed');
                    topicSolved--;
                } else {
                    userProgress[`${tIndex}-${qidx}`] = true;
                    cb.classList.add('checked');
                    row.classList.add('completed');
                    topicSolved++;
                }
                saveProgress(); // This saves and updates overall progress behind the scenes
                updateDetailStats(topicSolved, topicTotal);
            });

            detailQuestionsList.appendChild(row);
        });

        updateDetailStats(topicSolved, topicTotal);
    }

    function updateDetailStats(solved, total) {
        detailTopicCount.textContent = `${solved}/${total} Completed`;
        const percentage = total === 0 ? 0 : (solved / total) * 100;
        detailTopicProgress.style.width = `${percentage}%`;
    }

    function renderQuestions(searchQuery = '') {
        questionsList.innerHTML = '';
        
        let displayData = [];
        if (currentTopicIndex === -1) {
            dsaData.forEach((t, tidx) => {
                t.questions.forEach((q, qidx) => {
                    displayData.push({ ...q, tidx, qidx, topicName: t.topic });
                });
            });
        } else {
            dsaData[currentTopicIndex].questions.forEach((q, qidx) => {
                displayData.push({ ...q, tidx: currentTopicIndex, qidx, topicName: dsaData[currentTopicIndex].topic });
            });
        }

        if (searchQuery) {
            displayData = displayData.filter(q => 
                q.name.toLowerCase().includes(searchQuery) || 
                (q.companies && q.companies.toLowerCase().includes(searchQuery))
            );
        }

        if (displayData.length === 0) {
            questionsList.innerHTML = '<div style="padding: 2rem; color: var(--text-muted);">No questions found.</div>';
            return;
        }

        let qNumberCounter = 1;

        displayData.forEach(q => {
            const isSolved = userProgress[`${q.tidx}-${q.qidx}`];
            const rowClass = isSolved ? 'question-row completed' : 'question-row';
            const checkboxClass = isSolved ? 'custom-checkbox checked' : 'custom-checkbox';
            
            let companiesHtml = 'No company specified';
            if (q.companies) {
                companiesHtml = q.companies.split(/[+,]+/).map(c => c.trim()).filter(c => c && c !== 'IQ' && c !== 'Interview Qs').join(', ');
            }
            
            const difficultyHtml = `<span class="difficulty-badge diff-${q.difficulty || 'Medium'}">${q.difficulty || 'Medium'}</span>`;
            const questionLink = q.link ? q.link : '#';
            
            // Format number (e.g. 01, 02)
            const numStr = qNumberCounter < 10 ? `0${qNumberCounter}` : `${qNumberCounter}`;
            qNumberCounter++;

            const row = document.createElement('div');
            row.className = rowClass;
            row.innerHTML = `
                <div class="q-col-lesson">
                    <div class="${checkboxClass}" data-tid="${q.tidx}" data-qid="${q.qidx}">
                        <i class="fa-solid fa-check"></i>
                    </div>
                    <div>
                        <div class="q-name">
                            <span class="q-number">${numStr}.</span> 
                            <a href="${questionLink}" target="_blank" rel="noopener noreferrer">${q.name}</a>
                        </div>
                        <div class="q-sub" style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 400px;">
                            ${q.topicName} &bull; ${companiesHtml}
                        </div>
                    </div>
                </div>
                <div class="q-col-teacher">
                    ${difficultyHtml}
                </div>
                <div class="q-col-duration">
                    ${q.remarks ? q.remarks : '-'}
                </div>
            `;
            
            const cb = row.querySelector('.custom-checkbox');
            cb.addEventListener('click', (e) => {
                const tid = cb.dataset.tid;
                const qid = cb.dataset.qid;
                
                if (userProgress[`${tid}-${qid}`]) {
                    delete userProgress[`${tid}-${qid}`];
                    cb.classList.remove('checked');
                    row.classList.remove('completed');
                } else {
                    userProgress[`${tid}-${qid}`] = true;
                    cb.classList.add('checked');
                    row.classList.add('completed');
                }
                saveProgress();
            });

            questionsList.appendChild(row);
        });
    }

    resetTopicBtn.addEventListener('click', (e) => {
        e.preventDefault();
        currentTopicIndex = -1;
        currentTopicTitle.textContent = 'All Questions';
        searchInput.value = '';
        renderQuestions();
    });

    searchInput.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase().trim();
        // If searching, we might want to search across all topics if we are restricted
        // Let's keep it restricted to current view, or maybe force all topics?
        // Let's force all topics on search for better UX
        if (query.length > 0 && currentTopicIndex !== -1) {
            currentTopicIndex = -1;
            currentTopicTitle.textContent = 'Search Results';
        } else if (query.length === 0 && currentTopicTitle.textContent === 'Search Results') {
             currentTopicTitle.textContent = 'All Questions';
        }
        renderQuestions(query);
    });

    resetBtn.addEventListener('click', () => {
        if (confirm('Are you sure you want to reset all your progress?')) {
            userProgress = {};
            saveProgress();
            renderQuestions(searchInput.value.toLowerCase().trim());
        }
    });

    init();

});
