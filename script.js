// Přidáme na začátek souboru
let usedHint = false;

const correctCode = "isibalo123";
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

// Seznamy hlášek pro draka
let availablePlayerHitMessages = [];
let availableEnemyHitMessages = [];

// Načtení otázek a hlášek ze souborů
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

// Funkce pouze zamíchá pole, případně další inicializace (pole jsou už načtena z JSON)
function initializeMessages() {
    shuffleArray(availablePlayerHitMessages);
    shuffleArray(availableEnemyHitMessages);
}

// Globální funkce pro konfety
function fireConfetti() {
  if (typeof confetti === 'function') {
    confetti({
      particleCount: 120,
      spread: 160,
      origin: { y: 0.6 },
      scalar: 2,        // zvětšení částic
      startVelocity: 80,      // větší rychlost nahoru
      gravity: 0.6,    // zvětšení gravitace
    });
  
    // další výbuch o půl sekundy později
    setTimeout(() => {
      confetti({
        particleCount: 150,
        spread: 180,
        origin: { y: 0.6 },
        scalar: 2
      });
    }, 500);
  
    // třetí pro extra efekt
    setTimeout(() => {
      confetti({
        particleCount: 200,
        spread: 180,
        origin: { y: 0.7 },
        scalar: 2.5     // ještě větší
      });
    }, 1000);
  }
}

// Pomocná funkce pro zamíchání pole
function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
}

// Upravená funkce pro získání náhodné zprávy
function getRandomMessage(messageArray) {
    if (messageArray.length === 0) {
        // Pokud jsme vyčerpali všechna hlášky, znovu inicializujeme
        initializeMessages();
        // A znovu získáme pole (v opačném pořadí, abychom měli jistotu, že použijeme všechna)
        messageArray = messageArray === availablePlayerHitMessages 
            ? availablePlayerHitMessages 
            : availableEnemyHitMessages;
    }
    // Vrátíme a odstraníme poslední prvek z pole
    return messageArray.pop();
}

// Funkce pro zobrazení zprávy nad nepřítelem
function showEnemyMessage(message, duration = 5000) {  
  // Zrušíme případný předchozí timeout
  if (messageTimeout) {
    clearTimeout(messageTimeout);
    enemyMessage.classList.remove('visible');
    // Počkáme chvíli, než začneme s novou animací
    setTimeout(() => {
      showMessageNow(message, duration);
    }, 100);
  } else {
    showMessageNow(message, duration);
  }
}

// Pomocná funkce pro skutečné zobrazení zprávy
function showMessageNow(message, duration) {
  enemyMessage.textContent = message;
  enemyMessage.classList.add('visible');
  
  // Skryjeme zprávu po dané době
  messageTimeout = setTimeout(() => {
    enemyMessage.classList.remove('visible');
    messageTimeout = null;
  }, duration);
}

// Odstranění chybového stavu při kliknutí do inputu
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
    
    // Přidání tříd pro efekt chyby
    codeInput.classList.add('input-error');
    inputGroup.classList.add('shake');
    inputGroup.classList.add('has-error'); 

    // Odebrání třídy pro animaci po jejím dokončení
    setTimeout(() => {
      inputGroup.classList.remove('shake');
    }, 500); 
  }
}

let shownQuestions = [];

function showQuestion() {
  if (enemyLives <= 0) {
    endGame(true); // výhra
    return;
  }
  if (playerLives <= 0) {
    endGame(false); // prohra
    return;
  }
  if (current >= questions.length) {
    endGame('draw'); // remíza
    return;
  }

  const question = questions[current];
  let content = '';

  // Uložení zobrazené otázky a správné odpovědi (pokud ještě nebyla)
  if (question && !shownQuestions.some(q => q.questionIndex === current + 1)) {
    let questionIndex = current + 1;
    shownQuestions.push({ odpoved: question.a, questionIndex });
  }

  // Přidáme text otázky, pokud existuje
  if (question.q) {
      content += `<div class="question-text">${question.q}</div>`;
  }
  
  // Přidáme obrázek, pokud existuje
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
  wrongAnswersOnCurrentQuestion = 0; // Reset počtu špatných odpovědí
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
    // Zelený overlay (pouze vizuální efekt)
    if (overlay) {
      overlay.classList.remove('overlay-wrong');
      overlay.classList.add('overlay-correct');
      setTimeout(() => overlay.classList.remove('overlay-correct'), 600);
    }

    // Správná odpověď
    correctSound.play();
    enemyLives -= (usedHint ? 0.5 : 1);
    updateHearts(enemyLives, 'enemyLives');

    // Animace zásahu (žádný oheň, žádný fireSound)
    enemyImage.classList.add('hit');
    
    // Zobrazíme zprávu o zásahu
    showEnemyMessage(getRandomMessage(availablePlayerHitMessages), 5000);
    
    // Reset animace po 2 sekundách
    setTimeout(() => {
        enemyImage.classList.remove('hit');
    }, 5000);

    // Další otázka nebo remíza
    current++;
    setTimeout(() => {
      showQuestion();
    }, 2500);
  } else {
      // Červený overlay (pouze vizuální efekt)
      if (overlay) {
        overlay.classList.remove('overlay-correct');
        overlay.classList.add('overlay-wrong');
        setTimeout(() => overlay.classList.remove('overlay-wrong'), 600);
      }
      // Špatná odpověď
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

      // Animace zásahu hráče
      mainCharacter.classList.add('hit');
      setTimeout(() => {
          mainCharacter.classList.remove('hit');
      }, 500);
      
      // Zpráva o špatné odpovědi
      showEnemyMessage(getRandomMessage(availableEnemyHitMessages), 5000);
      
      // Zobrazíme nápovědu po 2 špatných odpovědích
      if (wrongAnswersOnCurrentQuestion >= 2) {
          hintIcon.classList.remove('hidden');
      }

      if (playerLives <= 0) {
          endGame(false);
      }
  }

  // Vyčistíme input
  answerInput.value = '';
  answerInput.focus();
  return false;
}

function showHint() {
  hintModal.classList.remove('hidden');
  hintText.textContent = questions[current].h || 'Nápověda není k dispozici.';
  // Reset spoiler link a obrázku
  const showAnswerLink = document.getElementById('showAnswerLink');
  const answerImageContainer = document.getElementById('answerImageContainer');
  if (showAnswerLink) showAnswerLink.style.display = '';
  if (answerImageContainer) answerImageContainer.innerHTML = '';
  if (showAnswerLink) {
    showAnswerLink.onclick = function(e) {
      e.preventDefault();
      // Zobraz obrázek odpovědi podle čísla otázky (index + 1)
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

// Event Listeners pro modální okno
hintIcon.addEventListener('click', showHint);

closeModalButton.addEventListener('click', () => {
  hintModal.classList.add('hidden');
});

window.addEventListener('click', (event) => {
  if (event.target == hintModal) {
    hintModal.classList.add('hidden');
  }
});

// Funkce pro správné navázání eventů na aktuální input a hintIcon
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

// Přidání odeslání pomocí Enteru pro login input
const codeInput = document.getElementById('codeInput');
if (codeInput) {
  codeInput.addEventListener('keyup', function(event) {
    if (event.key === 'Enter') {
      event.preventDefault();
      checkCode();
    }
  });
}

// První navázání eventů při načtení stránky
bindAnswerInputEvents();

function endGame(result) {
  window._lastResult = result;
  // Skryj floating box při zobrazení modálního okna
  const floatingBox = document.getElementById('floatingResultBox');
  if (floatingBox) floatingBox.style.display = 'none';
  gameOver = true;
  const gameOverSound = document.getElementById('gameOverSound');
  const victorySound = document.getElementById('victorySound');
  const bgMusic = document.getElementById('bgMusic');
  const resultModal = document.getElementById('resultModal');
  const resultText = document.getElementById('resultText');

  // Přidej poslední otázku do exportu, pokud tam ještě není
  const lastIndex = current;
  if (!shownQuestions.some(q => q.questionIndex === lastIndex + 1) && questions[lastIndex]) {
    shownQuestions.push({ odpoved: questions[lastIndex].a, questionIndex: lastIndex + 1 });
  }

  let text = '';
  if (result === true) {
    text = "Vyhráli jste!</br>Porazili jste draka.";
    // Zastav pozadí hudbu, spusť vítěznou
    if (bgMusic) bgMusic.pause();
    victorySound.play();
    resultText.style.color = 'green';
    // Spusť konfety
    fireConfetti();
    // Po dohrání vítězné hudby spusť znovu pozadí hudbu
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
  // Přidej skóre do modálního okna
  document.getElementById('scoreBoard').innerHTML = `<b>Vaše skóre:</b> ${playerLives} &nbsp; <b>Skóre nepřítele:</b> ${enemyLives}`;
  // Zobraz/skrýt tlačítko certifikátu podle výsledku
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

// Zavření modálního okna výsledku
const closeResultBtn = document.getElementById('closeResultBtn');
if (closeResultBtn) {
  closeResultBtn.addEventListener('click', () => {
    document.getElementById('resultModal').classList.add('hidden');
    // DEBUG
    console.log('Křížek kliknut! window._lastResult:', window._lastResult);
    const floatingBox = document.getElementById('floatingResultBox');
    const floatingText = document.getElementById('floatingResultText');
    console.log('floatingBox:', floatingBox, 'floatingText:', floatingText);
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
      // Certifikát pouze při výhře
      const floatingCertBtn = document.getElementById('floatingCertificateBtn');
      if (floatingCertBtn) {
        if (window._lastResult === true) floatingCertBtn.style.display = '';
        else floatingCertBtn.style.display = 'none';
      }
      // DEBUG
      console.log('Floating box by měl být vidět s textem:', floatingText.textContent);
    }
  });
}

// Floating certifikát tlačítko
const floatingCertBtn = document.getElementById('floatingCertificateBtn');
if (floatingCertBtn) {
  floatingCertBtn.addEventListener('click', () => {
    // Spustí stejnou funkci jako hlavní certifikát tlačítko
    if (typeof downloadCertificate === 'function') {
      downloadCertificate();
    } else if (document.getElementById('downloadCertificateBtn')) {
      document.getElementById('downloadCertificateBtn').click();
    }
  });
}

// Floating otázky tlačítko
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

// Floating restart tlačítko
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
  // Pokud je pozadí hudba pauznutá, spusť ji znovu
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


// Stažení certifikátu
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

// Restart hry přes modální okno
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

// Stáhnout otázky a odpovědi jako ZIP
const downloadQuestionsBtn = document.getElementById('downloadQuestionsBtn');
if (downloadQuestionsBtn) {
  downloadQuestionsBtn.addEventListener('click', async () => {
    const JSZipInstance = new JSZip();
    for (let i = 0; i < shownQuestions.length; i++) {
      const q = shownQuestions[i];
      const folder = JSZipInstance.folder((i + 1).toString());
      // Přidat answer.txt
      folder.file('answer.txt', q.odpoved);
      // Přidat obrázek, pokud existuje
      if (typeof q.questionIndex !== 'undefined') {
        try {
          // Vždy použij správnou cestu k obrázku podle čísla otázky
          const imgFile = q.questionIndex + '.png';
          const imgUrl = window.location.origin + window.location.pathname.replace(/\/[^\/]*$/, '/') + 'assets/questions/' + imgFile;
          const response = await fetch(imgUrl);
          if (response.ok) {
            const blob = await response.blob();
            folder.file(imgFile, blob);
          }
        } catch (err) {
          // Pokud obrázek nelze načíst, složka bude obsahovat jen answer.txt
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

    // Resetujeme stav použití nápovědy pro novou otázku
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

    // Přidání třesení na kontejner se srdíčky
    container.classList.add('shake');
    setTimeout(() => container.classList.remove('shake'), 500);
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('login').classList.add('visible');
  document.getElementById('game').classList.add('hidden');
  loadGameData();

  // Nastavíme hlasitost všech zvuků na 20 %
  const soundIds = ['correctSound', 'fireSound', 'gameOverSound', 'victorySound', 'bgMusic'];
  soundIds.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.volume = 0.2;
  });
});
