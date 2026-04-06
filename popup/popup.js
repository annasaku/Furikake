
chrome.runtime.sendMessage({ action: "checkActiveTab" }, (response) => {
  console.log("Response from background:", response);
});

chrome.runtime.sendMessage({ action: "checkCurrentTabForPopup" }, (response) => {
  if (!response.success) {
    console.warn("Popup fallback failed:", response.error);
  } else {
    console.log("Popup re-validated:", response.popupSetTo);
  }
});
  
document.addEventListener('DOMContentLoaded', function() {
  // Function to handle button click and message sending
  function handleButtonClick(command) {
    return function() {
      console.log(`${command} button pressed`);
      chrome.runtime.sendMessage({ command: command }, function(response) {
        if (chrome.runtime.lastError) {
          console.error("Runtime error:", chrome.runtime.lastError.message);
        } else if (response && response.state) {
          console.log(`${command} button pressed, response state:`, response.state);
        } else {
          console.warn("No response or unexpected response:", response);
        }
      });
    };
  }

  // Attach event listeners
  document.getElementById('btnAll').addEventListener('click', handleButtonClick("furiganaAll"));
  document.getElementById('btnN5').addEventListener('click', handleButtonClick("furiganaN5"));
  document.getElementById('btnN4').addEventListener('click', handleButtonClick("furiganaN4"));
  document.getElementById('btnN3').addEventListener('click', handleButtonClick("furiganaN3"));
  document.getElementById('btnN2').addEventListener('click', handleButtonClick("furiganaN2"));
  document.getElementById('btnN1').addEventListener('click', handleButtonClick("furiganaN1"));

  // Off button pressed
  document.getElementById('btnOff').addEventListener('click', function() {
      console.log("turn it offff");
      chrome.runtime.sendMessage({command: "furiganaOff"}, function(response) {
          if (chrome.runtime.lastError) {
              console.error("Runtime error:", chrome.runtime.lastError.message);
          } else if (response && response.state) {
              console.log('off button pressed, response state:', response.state);
          } else {
              console.warn("No response or unexpected response:", response);
          }
      });
  });
});