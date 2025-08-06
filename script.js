let usedHint = false;

const correctCode = "isibalo";
let questions = [];

let current = 0;
let playerLives = 5;
let enemyLives = 5;
let attempts = 0;
let wrongAnswersOnCurrentQuestion = 0; 
let gameOver = false;

const enemyLivesContainer = document.getElementById('enemyLives');
const playerSpeech = document.getElementById('playerSpeech');
const enemySpeech = document.getElementById('enemySpeech');
const questionText = document.getElementById('question');
const answerInput = document.getElementById('answer');
const answerContainer = document.getElementById('answerContainer');
const mainCharacter = document.getElementById('mainCharacter'); 
const hintIcon = document.getElementById('hintIcon');
const hintModal = document.getElementById('hintModal');
const hintText = document.getElementById('hintText');
const closeModalButton = document.querySelector('.close-button');
const enemyMessage = document.getElementById('enemyMessage');
let messageTimeout;

let availablePlayerHitMessages = [];
let availableEnemyHitMessages = [];

function loadGameData() {
  return Promise.all([
    fetch('questions.json').then(r => r.json()),
    fetch('playerHitMessages.json').then(r => r.json()),
    fetch('enemyHitMessages.json').then(r => r.json())
  ]).then(([q, playerMsgs, enemyMsgs]) => {
    questions = q;
    availablePlayerHitMessages = playerMsgs;
    availableEnemyHitMessages = enemyMsgs;
    initializeMessages();
    showQuestion();
    bindAnswerInputEvents();
  }).catch(err => {
    alert('Nepodařilo se načíst data hry: ' + err);
  });
}

function initializeMessages() {
    shuffleArray(availablePlayerHitMessages);
    shuffleArray(availableEnemyHitMessages);
}
function fireConfetti() {
  if (typeof confetti === 'function') {
    confetti({
      particleCount: 120,
      spread: 160,
      origin: { y: 0.6 },
      scalar: 2,        
      startVelocity: 80,      
      gravity: 0.6,    
    });
  
    setTimeout(() => {
      confetti({
        particleCount: 150,
        spread: 180,
        origin: { y: 0.6 },
        scalar: 2
      });
    }, 500);
  
    setTimeout(() => {
      confetti({
        particleCount: 200,
        spread: 180,
        origin: { y: 0.7 },
        scalar: 2.5
      });
    }, 1000);
  }
}

function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
}

function getRandomMessage(messageArray) {
    if (messageArray.length === 0) {
        initializeMessages();
        messageArray = messageArray === availablePlayerHitMessages 
            ? availablePlayerHitMessages 
            : availableEnemyHitMessages;
    }
    return messageArray.pop();
}

function showEnemyMessage(message, duration = 5000) {  
  if (messageTimeout) {
    clearTimeout(messageTimeout);
    enemyMessage.classList.remove('visible');
    setTimeout(() => {
      showMessageNow(message, duration);
    }, 100);
  } else {
    showMessageNow(message, duration);
  }
}

function showMessageNow(message, duration) {
  enemyMessage.textContent = message;
  enemyMessage.classList.add('visible');
  
  messageTimeout = setTimeout(() => {
    enemyMessage.classList.remove('visible');
    messageTimeout = null;
  }, duration);
}

document.getElementById('codeInput').addEventListener('focus', () => {
  const inputGroup = document.querySelector('.input-group');
  document.getElementById('codeInput').classList.remove('input-error');
  inputGroup.classList.remove('shake');
  inputGroup.classList.remove('has-error');
});

function checkCode() {
  const codeInput = document.getElementById('codeInput');
  const inputGroup = document.querySelector('.input-group');
  const loginButton = document.querySelector('.login-box button');
  const input = codeInput.value.trim();

  if (input === '') {
    return false;
  }

  if (input === correctCode) {
    document.getElementById('login').classList.remove('visible');
    document.getElementById('login').classList.add('hidden');
    document.getElementById('game').classList.remove('hidden');
    document.getElementById('game').classList.add('visible');
    document.getElementById('bgMusic').play();
    showQuestion();
    updateHearts(playerLives, 'playerLives');
    updateHearts(enemyLives, 'enemyLives');
  } else {
    document.getElementById('error').innerText = 'Špatný kód, zkus to znovu.';
    
    codeInput.classList.add('input-error');
    inputGroup.classList.add('shake');
    inputGroup.classList.add('has-error'); 
    setTimeout(() => {
      inputGroup.classList.remove('shake');
    }, 500); 
  }
}

let shownQuestions = [];

function showQuestion() {
  if (enemyLives <= 0) {
    endGame(true); 
    return;
  }
  if (playerLives <= 0) {
    endGame(false); 
    return;
  }
  if (current >= questions.length) {
    endGame('draw'); 
    return;
  }

  const question = questions[current];
  let content = '';

  if (question && !shownQuestions.some(q => q.questionIndex === current + 1)) {
    let questionIndex = current + 1;
    shownQuestions.push({ odpoved: question.a, questionIndex });
  }
  if (question.q) {
      content += `<div class="question-text">${question.q}</div>`;
  }
  
  if (question.image) {
      content += `<img src="${question.image}" alt="Příklad" class="question-image">`;
  } else if (!question.q) {
      content = 'Zadání otázky není k dispozici';
  }
  
  enemySpeech.innerHTML = content;
  answerInput.value = '';
  answerInput.focus();
  usedHint = false;
  hintIcon.classList.add('hidden');
  wrongAnswersOnCurrentQuestion = 0; 
}

function submitAnswer() {
  if (gameOver) return;
  const answer = answerInput.value.trim();
  const overlay = document.getElementById('playerOverlay');

  if (answer === '') {
      return false;
  }

  const enemyImage = document.querySelector('#enemyImg');
  const correctSound = document.getElementById('correctSound');
  const fireSound = document.getElementById('fireSound');
  const originalEnemySrc = 'assets/enemy.png';
  const hitEnemySrc = 'assets/enemy_with_fire.png';

  const isCorrect = answer.toLowerCase() === questions[current].a.toLowerCase();

  if (isCorrect) {
    if (overlay) {
      overlay.classList.remove('overlay-wrong');
      overlay.classList.add('overlay-correct');
      setTimeout(() => overlay.classList.remove('overlay-correct'), 600);
    }

    correctSound.play();
    enemyLives -= (usedHint ? 0.5 : 1);
    updateHearts(enemyLives, 'enemyLives');
    enemyImage.classList.add('hit');
    
    showEnemyMessage(getRandomMessage(availablePlayerHitMessages), 5000);
    
    setTimeout(() => {
        enemyImage.classList.remove('hit');
    }, 5000);

    current++;
    setTimeout(() => {
      showQuestion();
    }, 2500);
  } else {
      
      if (overlay) {
        overlay.classList.remove('overlay-correct');
        overlay.classList.add('overlay-wrong');
        setTimeout(() => overlay.classList.remove('overlay-wrong'), 600);
      }
      if (fireSound) fireSound.play();
      enemyImage.src = hitEnemySrc;
      enemyImage.classList.add('hit');
      setTimeout(() => {
        enemyImage.src = originalEnemySrc;
        enemyImage.classList.remove('hit');
      }, 5000);
      playerLives -= 1;
      updateHearts(playerLives, 'playerLives');
      wrongAnswersOnCurrentQuestion++;

      mainCharacter.classList.add('hit');
      setTimeout(() => {
          mainCharacter.classList.remove('hit');
      }, 500);
      
      showEnemyMessage(getRandomMessage(availableEnemyHitMessages), 5000);
      
      if (wrongAnswersOnCurrentQuestion >= 2) {
          hintIcon.classList.remove('hidden');
      }

      if (playerLives <= 0) {
          endGame(false);
      }
  }

  answerInput.value = '';
  answerInput.focus();
  return false;
}

function showHint() {
  hintModal.classList.remove('hidden');
  hintText.textContent = questions[current].h || 'Nápověda není k dispozici.';
  const showAnswerLink = document.getElementById('showAnswerLink');
  const answerImageContainer = document.getElementById('answerImageContainer');
  if (showAnswerLink) showAnswerLink.style.display = '';
  if (answerImageContainer) answerImageContainer.innerHTML = '';
  if (showAnswerLink) {
    showAnswerLink.onclick = function(e) {
      e.preventDefault();
      const img = document.createElement('img');
      const imgSrc = `assets/answers/${current+1}.png`;
      img.src = imgSrc;
      img.alt = 'Odpověď a postup';
      img.onload = function() {
        answerImageContainer.innerHTML = '';
        answerImageContainer.appendChild(img);
      };
      img.onerror = function() {
        answerImageContainer.innerHTML = '<div style="color:red;">Odpověď není k dispozici.</div>';
      };
      showAnswerLink.style.display = 'none';
    };
  }
  usedHint = true;
}

hintIcon.addEventListener('click', showHint);

closeModalButton.addEventListener('click', () => {
  hintModal.classList.add('hidden');
});

window.addEventListener('click', (event) => {
  if (event.target == hintModal) {
    hintModal.classList.add('hidden');
  }
});

function bindAnswerInputEvents() {
  window.answerInput = document.getElementById('answer');
  window.answerContainer = document.getElementById('answerContainer');
  window.hintIcon = document.getElementById('hintIcon');

  if (window.answerInput && window.answerContainer) {
    window.answerInput.addEventListener('focus', () => {
      window.answerInput.classList.remove('input-error');
      window.answerContainer.classList.remove('has-error');
    });
    window.answerInput.addEventListener('keyup', function(event) {
      if (event.key === 'Enter') {
        event.preventDefault();
        submitAnswer();
      }
    });
  }
  if (window.hintIcon) {
    window.hintIcon.addEventListener('click', showHint);
  }
}

const codeInput = document.getElementById('codeInput');
if (codeInput) {
  codeInput.addEventListener('keyup', function(event) {
    if (event.key === 'Enter') {
      event.preventDefault();
      checkCode();
    }
  });
}

bindAnswerInputEvents();

function endGame(result) {
  window._lastResult = result;
  const floatingBox = document.getElementById('floatingResultBox');
  if (floatingBox) floatingBox.style.display = 'none';
  gameOver = true;
  const gameOverSound = document.getElementById('gameOverSound');
  const victorySound = document.getElementById('victorySound');
  const bgMusic = document.getElementById('bgMusic');
  const resultModal = document.getElementById('resultModal');
  const resultText = document.getElementById('resultText');

  const lastIndex = current;
  if (!shownQuestions.some(q => q.questionIndex === lastIndex + 1) && questions[lastIndex]) {
    shownQuestions.push({ odpoved: questions[lastIndex].a, questionIndex: lastIndex + 1 });
  }

  let text = '';
  if (result === true) {
    text = "Vyhráli jste!</br>Porazili jste draka.";
    if (bgMusic) bgMusic.pause();
    victorySound.play();
    resultText.style.color = 'green';
    fireConfetti();
    if (bgMusic) {
      victorySound.onended = () => {
        bgMusic.currentTime = 0;
        bgMusic.play();
      };
    }
  } else if (result === false) {
    text = "Prohráli jste!</br>Drak zvítězil.";
    gameOverSound.play();
    resultText.style.color = 'red';
  } else if (result === 'draw') {
    text = "Otázky došly,</br>je to remíza!";
    gameOverSound.play();
    resultText.style.color = '';
  }
  resultText.innerHTML = text;
  document.getElementById('scoreBoard').innerHTML = `<b>Vaše skóre:</b> ${playerLives} &nbsp; <b>Skóre nepřítele:</b> ${enemyLives}`;
  const certBtn = document.getElementById('downloadCertificateBtn');
  if (certBtn) {
    if (result === true) {
      certBtn.style.display = '';
    } else {
      certBtn.style.display = 'none';
    }
  }
  resultModal.classList.remove('hidden');
  playerSpeech.style.display = 'none';
}

const closeResultBtn = document.getElementById('closeResultBtn');
if (closeResultBtn) {
  closeResultBtn.addEventListener('click', () => {
    document.getElementById('resultModal').classList.add('hidden');
    const floatingBox = document.getElementById('floatingResultBox');
    const floatingText = document.getElementById('floatingResultText');
    if (floatingBox && floatingText) {
      floatingBox.style.display = 'block';
      if (window._lastResult === true) {
        floatingText.textContent = 'Vyhrál jsi!';
        floatingText.style.color = 'green';
      } else if (window._lastResult === false) {
        floatingText.textContent = 'Prohrál jsi!';
        floatingText.style.color = 'red';
      } else {
        floatingText.textContent = 'Remíza!';
        floatingText.style.color = '';
      }
      const floatingCertBtn = document.getElementById('floatingCertificateBtn');
      if (floatingCertBtn) {
        if (window._lastResult === true) floatingCertBtn.style.display = '';
        else floatingCertBtn.style.display = 'none';
      }
    }
  });
}
const floatingCertBtn = document.getElementById('floatingCertificateBtn');
if (floatingCertBtn) {
  floatingCertBtn.addEventListener('click', () => {
    if (typeof downloadCertificate === 'function') {
      downloadCertificate();
    } else if (document.getElementById('downloadCertificateBtn')) {
      document.getElementById('downloadCertificateBtn').click();
    }
  });
}

const floatingQuestionsBtn = document.getElementById('floatingQuestionsBtn');
if (floatingQuestionsBtn) {
  floatingQuestionsBtn.addEventListener('click', () => {
    if (typeof downloadQuestions === 'function') {
      downloadQuestions();
    } else if (document.getElementById('downloadQuestionsBtn')) {
      document.getElementById('downloadQuestionsBtn').click();
    }
  });
}

const floatingRestartBtn = document.getElementById('floatingRestartBtn');
function resetGameState() {
  gameOver = false;
  playerLives = 5;
  enemyLives = 5;
  current = 0;
  attempts = 0;
  wrongAnswersOnCurrentQuestion = 0;
  usedHint = false;
  shownQuestions = [];
  updateHearts(playerLives, 'playerLives');
  updateHearts(enemyLives, 'enemyLives');
  const bgMusic = document.getElementById('bgMusic');
  if (bgMusic && bgMusic.paused) {
    bgMusic.currentTime = 0;
    bgMusic.play();
  }
}

if (floatingRestartBtn) {
  floatingRestartBtn.addEventListener('click', () => {
    resetGameState();
    document.getElementById('floatingResultBox').style.display = 'none';
    playerSpeech.style.display = '';
    showQuestion();
  });
}

const downloadCertificateBtn = document.getElementById('downloadCertificateBtn');
if (downloadCertificateBtn) {
  downloadCertificateBtn.addEventListener('click', () => {
    const link = document.createElement('a');
    link.href = 'assets/certifikat.png';
    link.download = 'certifikat.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  });
}

const restartGameBtn = document.getElementById('restartGameBtn');
if (restartGameBtn) {
  restartGameBtn.addEventListener('click', () => {
    resetGameState();
    document.getElementById('resultModal').classList.add('hidden');
    document.getElementById('game').classList.remove('hidden');
    document.getElementById('game').classList.add('visible');
    playerSpeech.style.display = '';
    loadGameData();
  });
}

const downloadQuestionsBtn = document.getElementById('downloadQuestionsBtn');
if (downloadQuestionsBtn) {
  downloadQuestionsBtn.addEventListener('click', async () => {
    const JSZipInstance = new JSZip();
    for (let i = 0; i < shownQuestions.length; i++) {
      const q = shownQuestions[i];
      const folder = JSZipInstance.folder((i + 1).toString());
      folder.file('answer.txt', q.odpoved);
      if (typeof q.questionIndex !== 'undefined') {
        try {
          const imgFile = q.questionIndex + '.png';
          const imgUrl = window.location.origin + window.location.pathname.replace(/\/[^\/]*$/, '/') + 'assets/questions/' + imgFile;
          const response = await fetch(imgUrl);
          if (response.ok) {
            const blob = await response.blob();
            folder.file(imgFile, blob);
          }
        } catch (err) {
        }
      }
    }
    JSZipInstance.generateAsync({ type: 'blob' }).then(function(content) {
      const url = URL.createObjectURL(content);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'otazky_a_odpovedi.zip';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    });
  });
}


function updateHearts(lives, containerId) {
    const container = document.getElementById(containerId);
    container.innerHTML = '';

    if (containerId === 'enemyLives') {
        usedHint = false;
    }

    const fullHearts = Math.floor(lives);
    const halfHeart = (lives % 1) >= 0.5 ? 1 : 0;
    const emptyHearts = 5 - fullHearts - halfHeart;

    for (let i = 0; i < fullHearts; i++) {
        const img = document.createElement('img');
        img.src = 'assets/heart_full.png';
        img.alt = 'Život';
        img.className = 'heart';
        container.appendChild(img);
    }
    if (halfHeart) {
        const img = document.createElement('img');
        img.src = 'assets/heart_half.png';
        img.alt = 'Půl života';
        img.className = 'heart';
        container.appendChild(img);
    }
    for (let i = 0; i < emptyHearts; i++) {
        const img = document.createElement('img');
        img.src = 'assets/heart_empty.png';
        img.alt = 'Prázdný život';
        img.className = 'heart';
        container.appendChild(img);
    }

    container.classList.add('shake');
    setTimeout(() => container.classList.remove('shake'), 500);
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('login').classList.add('visible');
  document.getElementById('game').classList.add('hidden');
  loadGameData();

  const soundIds = ['correctSound', 'fireSound', 'gameOverSound', 'victorySound', 'bgMusic'];
  soundIds.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.volume = 0.2;
  });
});
