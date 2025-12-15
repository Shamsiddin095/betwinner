const teamSelectElement = document.querySelector(".team-emoji");

const texts = [
  "Assalom alikum !",  // Birinchi matn
  "Jamoalarni tanlang va generator tugmaga bosing"  // Ikkinchi matn
];

let typingSpeed = 50; // Initial fast typing speed
let deleteSpeed = 100; // Speed of deleting text
let repeatCount = 3; // Yozish marta soni
let currentCount = 0; // Yozishning hozirgi sanog'i

// Function to simulate typing
function typeText(text, callback) {
  let currentIndex = 0;
  teamSelectElement.textContent = ""; // Clear text before starting
  let typingInterval = setInterval(() => {
    teamSelectElement.textContent += text[currentIndex];
    currentIndex++;
    if (currentIndex === text.length) {
      clearInterval(typingInterval);
      setTimeout(callback, 1000); // Wait 1 second before deleting
    }
  }, typingSpeed);
}

// Function to simulate deleting text
function deleteText(callback) {
  let textContent = teamSelectElement.textContent;
  let deleteInterval = setInterval(() => {
    textContent = textContent.slice(0, -1);
    teamSelectElement.textContent = textContent;
    if (textContent === "") {
      clearInterval(deleteInterval);
      callback();
    }
  }, deleteSpeed);
}

// Function to switch texts
function switchText() {
  if (currentCount < repeatCount) {
    // Start with the first text
    typeText(texts[currentCount % 2], () => {
      currentCount++; // Increase the count
      setTimeout(() => {
        deleteText(() => {
          switchText(); // Call the function again after deleting
        });
      }, 1000); // Wait 1 second before deleting the text
    });
  } else {
    // After 3 times, hide the text
    teamSelectElement.style.display = "none";  // Matnni yashirish
  }
}

// Start the cycle
switchText();
