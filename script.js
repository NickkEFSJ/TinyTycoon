let currentDisplay = '0.00';
let receiptItems = [];
let html5QrCode = null;

// Fun sound effects (using Web Audio API for beeps)
function playBeep(frequency = 800, duration = 100) {
    try {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.value = frequency;
        oscillator.type = 'sine';
        
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration / 1000);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + duration / 1000);
    } catch (e) {
        console.log('Audio not supported');
    }
}

function playCashRegister() {
    playBeep(600, 50);
    setTimeout(() => playBeep(800, 50), 100);
    setTimeout(() => playBeep(1000, 100), 200);
}

function playSuccess() {
    playBeep(800, 100);
    setTimeout(() => playBeep(1000, 150), 150);
}

// Calculator Functions
function appendToDisplay(value) {
    if (currentDisplay === '0.00' || currentDisplay === '0') {
        if (value === '.') {
            currentDisplay = '0.';
        } else if (value !== '+' && value !== '-') {
            currentDisplay = value;
        } else {
            currentDisplay = '0' + value;
        }
    } else {
        currentDisplay += value;
    }
    updateDisplay();
    playBeep(600, 30);
}

function clearDisplay() {
    currentDisplay = '0.00';
    updateDisplay();
    playBeep(400, 100);
}

function updateDisplay() {
    document.getElementById('display').textContent = '$' + currentDisplay;
}

function calculate() {
    try {
        // Remove $ signs for calculation
        let expression = currentDisplay.replace(/\$/g, '');
        let result = eval(expression);
        currentDisplay = result.toFixed(2);
        updateDisplay();
        playCashRegister();
        
        // Add wiggle effect
        const display = document.getElementById('display');
        display.classList.add('success-animation');
        setTimeout(() => display.classList.remove('success-animation'), 300);
    } catch (e) {
        currentDisplay = 'Error';
        updateDisplay();
        playBeep(200, 200);
        setTimeout(() => {
            currentDisplay = '0.00';
            updateDisplay();
        }, 1000);
    }
}

function quickAdd(amount) {
    try {
        let current = parseFloat(currentDisplay.replace(/\$/g, '')) || 0;
        currentDisplay = (current + amount).toFixed(2);
        updateDisplay();
        playSuccess();
    } catch (e) {
        currentDisplay = amount.toFixed(2);
        updateDisplay();
    }
}

// Toy Database
const toyDatabase = {
    // Common toy barcodes (you can add more!)
    '123456789012': { name: '🧸 Teddy Bear', price: 9.99 },
    '234567890123': { name: '🚗 Race Car', price: 12.99 },
    '345678901234': { name: '🎨 Art Set', price: 15.99 },
    '456789012345': { name: '🦖 Dinosaur', price: 8.99 },
    '567890123456': { name: '🎮 Video Game', price: 29.99 },
    '678901234567': { name: '🪀 Yo-Yo', price: 4.99 },
    '789012345678': { name: '🎪 Circus Set', price: 19.99 },
    '890123456789': { name: '🚂 Train Set', price: 24.99 },
};

// Generate random toy if barcode not in database
function getRandomToy() {
    const toys = [
        { name: '🎲 Mystery Toy', price: 7.99 },
        { name: '🎭 Play Mask', price: 5.99 },
        { name: '🎪 Magic Kit', price: 14.99 },
        { name: '🎨 Crayons', price: 3.99 },
        { name: '🧩 Puzzle', price: 11.99 },
        { name: '🎺 Toy Horn', price: 6.99 },
        { name: '🪁 Kite', price: 8.99 },
        { name: '🎯 Dart Game', price: 13.99 },
    ];
    return toys[Math.floor(Math.random() * toys.length)];
}

// Scanner Functions
function startScanner() {
    const cameraContainer = document.getElementById('camera-container');
    const placeholder = document.getElementById('scanner-placeholder');
    
    cameraContainer.classList.remove('hidden');
    placeholder.classList.add('hidden');
    
    html5QrCode = new Html5Qrcode("reader");
    
    const config = { 
        fps: 10, 
        qrbox: { width: 250, height: 250 },
        aspectRatio: 1.0
    };
    
    html5QrCode.start(
        { facingMode: "environment" },
        config,
        onScanSuccess,
        onScanError
    ).catch(err => {
        console.error('Scanner error:', err);
        alert('Camera not available! Use the Quick Add Toys buttons instead 📱');
        stopScanner();
    });
    
    playBeep(600, 50);
}

function stopScanner() {
    if (html5QrCode) {
        html5QrCode.stop().then(() => {
            html5QrCode.clear();
            html5QrCode = null;
        }).catch(err => {
            console.error('Error stopping scanner:', err);
        });
    }
    
    const cameraContainer = document.getElementById('camera-container');
    const placeholder = document.getElementById('scanner-placeholder');
    
    cameraContainer.classList.add('hidden');
    placeholder.classList.remove('hidden');
    
    playBeep(400, 50);
}

function onScanSuccess(decodedText, decodedResult) {
    console.log('Scanned:', decodedText);
    
    // Look up toy in database or generate random
    let toy = toyDatabase[decodedText] || getRandomToy();
    
    addToy(toy.name, toy.price);
    
    // Show what was scanned
    const lastScanned = document.getElementById('last-scanned');
    const scannedItem = document.getElementById('scanned-item');
    scannedItem.textContent = `${toy.name} - $${toy.price.toFixed(2)}`;
    lastScanned.classList.remove('hidden');
    
    // Stop scanner after successful scan
    setTimeout(() => {
        stopScanner();
    }, 500);
}

function onScanError(errorMessage) {
    // Ignore scan errors (they happen constantly while searching)
    // console.log('Scan error:', errorMessage);
}

// Add toy to cart
function addToy(name, price) {
    receiptItems.push({ name: name, price: price });
    
    // Update current display
    let current = parseFloat(currentDisplay.replace(/\$/g, '')) || 0;
    currentDisplay = (current + price).toFixed(2);
    updateDisplay();
    
    // Update receipt
    updateReceipt();
    
    // Play success sound and animation
    playSuccess();
    
    const display = document.getElementById('display');
    display.classList.add('success-animation');
    setTimeout(() => display.classList.remove('success-animation'), 300);
}

// Receipt Functions
function updateReceipt() {
    const itemsDiv = document.getElementById('receiptItems');
    
    if (receiptItems.length === 0) {
        itemsDiv.innerHTML = '<p class="text-center text-gray-400 italic">No items yet... Start scanning! 🎯</p>';
        document.getElementById('receiptTotal').textContent = '0.00';
        return;
    }
    
    itemsDiv.innerHTML = '';
    let total = 0;
    
    receiptItems.forEach((item, index) => {
        const itemLine = document.createElement('div');
        itemLine.className = 'flex justify-between py-1';
        itemLine.innerHTML = `
            <span>${index + 1}. ${item.name}</span>
            <span class="font-bold">$${item.price.toFixed(2)}</span>
        `;
        itemsDiv.appendChild(itemLine);
        total += item.price;
    });
    
    document.getElementById('receiptTotal').textContent = total.toFixed(2);
}

function printReceipt() {
    if (receiptItems.length === 0) {
        alert('Add some items first! 🛒');
        playBeep(300, 200);
        return;
    }
    
    playCashRegister();
    setTimeout(() => {
        window.print();
    }, 300);
}

function clearReceipt() {
    if (receiptItems.length === 0) {
        return;
    }
    
    if (confirm('Clear all items? 🗑️')) {
        receiptItems = [];
        currentDisplay = '0.00';
        updateDisplay();
        updateReceipt();
        
        // Hide last scanned
        document.getElementById('last-scanned').classList.add('hidden');
        
        playBeep(400, 100);
    }
}

// Initialize
updateDisplay();
updateReceipt();

// Fun Easter Egg: Konami Code
let konamiCode = [];
const konamiSequence = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];

document.addEventListener('keydown', (e) => {
    konamiCode.push(e.key);
    konamiCode = konamiCode.slice(-10);
    
    if (konamiCode.join(',') === konamiSequence.join(',')) {
        addToy('🎁 SECRET TOY!', 99.99);
        alert('🎉 SECRET TOY UNLOCKED! 🎉');
    }
});
