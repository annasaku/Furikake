chrome.runtime.onInstalled.addListener(async () => {
  // Initialise the furigana dictionary
  // By storing it in chrome.storage.local, it loads once and available for instant access later
  try {
    const response = await fetch(chrome.runtime.getURL("furiganaDict.json"));
    const jsonData = await response.json();

    chrome.storage.local.set({ jsonData }, () => {
      console.log('JSON data has been loaded into chrome.storage.local');
    });
  } catch (error) {
    console.error('Failed to fetch and store JSON data:', error);
  }

  // Set current kanji level
  const currLevel = 6;
  chrome.storage.local.set({ currLevel }, () => {
    console.log(`currLevel set to ${currLevel}`);
    chrome.storage.local.get('currLevel', (result) => {
      const retrievedLevel = result.currLevel ?? 6; // Fallback to 6 if level not set
      console.log(`Retrieved currLevel from storage: ${retrievedLevel}`);
    });
  });


  // Set furigana state in storage
  const furiganaState = false;
  chrome.storage.local.set({ furiganaState }, () => {
    console.log(`furiganaState set to ${furiganaState}`);
  });
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('Message received:', message);

  // Check active tab
  if (message.action === "checkActiveTab") {
    waitForActiveTab(sendResponse);
    return true;
  }

  // Check current tab for popup
  if (message.action === "checkCurrentTabForPopup") {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs && tabs.length > 0) {
        const tab = tabs[0];
        const popupPath = isInjectableUrl(tab.url) ? "popup/popup.html" : "";
        chrome.action.setPopup({ tabId: tab.id, popup: popupPath }, () => {
          sendResponse({ success: true, popupSetTo: popupPath });
        });
      } else {
        sendResponse({ success: false, error: "No active tab found" });
      }
    });
    return true;
  }

  // Get JSON data for content script
  if (message.action === 'getJsonData') {
    chrome.storage.local.get('jsonData', (result) => {
      sendResponse({ jsonData: result.jsonData });
    });
    return true;
  }

  // Function to handle furigana actions
  function handleFuriganaAction(command, level) {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (!tabs || tabs.length === 0) {
        console.error("No active tab found before calling addFurigana");
        sendResponse({ state: "error", error: "No active tab found" });
        return;
      }

      console.log("THERE IS AN ACTIVE TAB");

      const tabId = tabs[0].id;

      chrome.storage.local.get('furiganaState', (result) => {
        const state = result.furiganaState ?? false;
        console.log("Stored furiganaState is:", state);
  
        if (!state) {
          addFurigana(level).then(() => {
            chrome.storage.local.set({ furiganaState: true }, () => {
              console.log("Furigana state set to true");
              sendResponse({ state: "done" });
            });
          }).catch(err => {
            console.error("Error injecting content.js:", err);
            sendResponse({ state: "error", error: err.toString() });
          });
        } else {

          console.log("Furigana already applied.");
          removeFurigana().then(() => {
        
            sendResponse({ status: 'done' });
          }).catch(err => {
            sendResponse({ status: 'error', error: err.message });
          });
      
          console.log('furigana is being removed');
          sendResponse({ state: "already-applied" });
        }
      });

    });

    return true;
  }

  if (message.command === "furiganaAll") {
    handleFuriganaAction("furiganaAll", 6);
  }
  if (message.command === "furiganaN5") {
    handleFuriganaAction("furiganaN5", 5);
  }
  if (message.command === "furiganaN4") {
    handleFuriganaAction("furiganaN4", 4);
  }
  if (message.command === "furiganaN3") {
    handleFuriganaAction("furiganaN3", 3);
  }
  if (message.command === "furiganaN2") {
    handleFuriganaAction("furiganaN2", 2);
  }
  if (message.command === "furiganaN1") {
    handleFuriganaAction("furiganaN1", 1);
  }

  if (message.command === "furiganaOff") {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (!tabs || tabs.length === 0) {
        sendResponse({ state: "error", error: "No active tab found" });
        return;
      }
      const tabId = tabs[0].id;
      removeFurigana().then(() => {
        
        sendResponse({ status: 'done' });
      }).catch(err => {
        sendResponse({ status: 'error', error: err.message });
      });
  
      console.log('furigana is being removed');
    });
    return true;
  }
  return false;
});

function waitForActiveTab(callback) {
  let attempts = 0;
  const maxAttempts = 10;

  const interval = setInterval(() => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      attempts++;

      if (tabs && tabs.length > 0) {
        clearInterval(interval);
        callback("FOUND ACTIVE TABBBBB");
      } else if (attempts >= maxAttempts) {
        clearInterval(interval);
        console.warn("Active tab not found after multiple attempts.");
        callback("No active tab found after retries.");
      }
    });
  }, 500);
}

function isInjectableUrl(url) {
  return url && url.startsWith("http");
}

// Called when a tab is refreshed or navigated to a new URL
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete') {
    const popupPath = isInjectableUrl(tab.url) ? "popup/popup.html" : "";

    chrome.action.setPopup({
      tabId: tab.id,
      popup: popupPath
    });
  }
});

// Called when the user switches tabs
chrome.tabs.onActivated.addListener((activeInfo) => {
  chrome.tabs.get(activeInfo.tabId, (tab) => {
    const popupPath = isInjectableUrl(tab.url) ? "popup/popup.html" : "";

    chrome.action.setPopup({
      tabId: tab.id,
      popup: popupPath
    });
  });
});

function addFurigana(level) {
  return new Promise((resolve, reject) => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs && tabs.length > 0) {
        const tabId = tabs[0].id; // Use the tab ID of the active tab

        chrome.storage.local.set({ currLevel: level }, () => {
          console.log(`currLevel set to ${level}`);
        });
        chrome.storage.local.set({ furiganaState: true }, () => {
          console.log(`furiganaState set to true`);
        });

        // Inject content.js into the active tab
        chrome.scripting.executeScript({
          target: { tabId: tabId },
          files: ['jlptKanjiMap.js', 'content.js']
        }, () => {
          if (chrome.runtime.lastError) {
            return reject("Script injection failed: " + chrome.runtime.lastError.message);
          }
          console.log("content.js injected into tab:", tabs[0].url);
          resolve();
        });

      } else {
        reject("No active tab found");
      }
    });
  });
}

// Function to remove the furigana (remove the content script)
function removeFurigana() {
  return new Promise((resolve, reject) => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs && tabs.length > 0) {
        const tabId = tabs[0].id;

        chrome.storage.local.set({ furiganaState: false }, () => {
          console.log(`furiganaState set to false`);
        });

        chrome.scripting.executeScript({
          target: { tabId: tabId },
          files: ['jlptKanjiMap.js', 'content.js']
        }, () => {
          if (chrome.runtime.lastError) {
            return reject("Script injection failed: " + chrome.runtime.lastError.message);
          }
          console.log("content.js injected into tab:", tabs[0].url);
          resolve();
        });

      } else {
        reject("No active tab found");
      }
    });
  });
}