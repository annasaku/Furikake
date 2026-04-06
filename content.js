/*
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

console.log("content script injected and running!");

fetchJsonData((furiganaDict) => {
  processTextNodes(furiganaDict);
});

async function processTextNodes(furiganaDict) {

  const furiganaState = await new Promise((resolve) => {
    chrome.storage.local.get('furiganaState', (result) => {
      const state = result.furiganaState ?? true;
      console.log('currently checking the furigana state which is ', state);
      resolve(state);
    });
  });

  // If furigana is on
  if (furiganaState) {
    console.log('Loaded JSON data:', furiganaDict);
    
    // Save original state (to use when removing furigana)
    chrome.storage.local.set({ originalFullPageHTML: document.documentElement.outerHTML }, () => {
      console.log("Full page HTML saved.");
    });
    
    const textNodes = textNodesUnder(document.getRootNode());
    
    for (let i = 0; i < textNodes.length; i++) {
      const textNode = textNodes[i];
      const textValue = textNode.nodeValue;
      
      if (!containsKanji(textValue)) continue;
      const promises = [];  // To accumulate promises and await them later
  
      const splitTextArray = splitText(textValue, furiganaDict);
      const fragment = document.createDocumentFragment();

      for (let j = 0; j < splitTextArray.length; j++) {
        const currentText = splitTextArray[j];

        if (currentText === '\n') {
          fragment.appendChild(document.createElement("br"));
          continue;
        }

        if (containsKanji(currentText)) {
          const isCorrect = await isCorrectKanjiLevel(currentText);

          if (isCorrect) {
            const precontext = j - 1 >= 0 ? splitTextArray[j - 1] : "";
            const postcontext = j + 1 < splitTextArray.length ? splitTextArray[j + 1] : "";
            const furigana = getFurigana(currentText, precontext, postcontext, furiganaDict);

            const ruby = document.createElement("ruby");
            const rb = document.createElement("rb");
            const rt = document.createElement("rt");

            rb.textContent = currentText;
            rt.textContent = furigana;

            ruby.appendChild(rb);
            ruby.appendChild(rt);

            fragment.appendChild(ruby);
          } else {
            fragment.appendChild(document.createTextNode(currentText));
          }

        } else {
          fragment.appendChild(document.createTextNode(currentText));
        }
      }

      // Wait until all promises resolve before replacing the text node
      await Promise.all(promises);
  
      const parent = textNode.parentNode;
      parent.replaceChild(fragment, textNode);
    }

  } else {
    // If furigana is off, remove furigana
    chrome.storage.local.get("originalFullPageHTML", (result) => {
      if (result.originalFullPageHTML) {
        document.open();
        document.write(result.originalFullPageHTML);
        document.close();
        console.log("Full page restored from saved HTML.");
      } else {
        console.log("No original full page HTML found.");
      }
    });
    
  }

}

// Check if kanji level is correct (returns a boolean value)
// When a string of kanji characters, if at least one of the kanji in the string is the correct level, the whole
// string returns true
async function isCorrectKanjiLevel(kanji) {
  return new Promise((resolve, reject) => {
    chrome.storage.local.get('currLevel', (result) => {
      const currLevel = result.currLevel ?? 6;

      console.log('currently checking the kanji level', currLevel);

      const kanjiArray = kanji.split("");
      console.log('kanji array is:', kanjiArray);
      for (let i = 0; i < kanjiArray.length; i++) {
        console.log('the kanji is:', kanjiArray[i]);
        const kanjiLevel = jlptKanjiMap[kanjiArray[i]];
        console.log('the kanji level is: ', kanjiLevel);
        if (kanjiLevel != undefined && kanjiLevel <= currLevel) {
          console.log('yes cos the kanji is level ', kanjiLevel);
          resolve(true);  // Resolve the promise with true if kanji level is correct
          return;
        }
      }
      console.log('no the kanji level is too low level or undefined in map for ', currLevel);
      resolve(false);  // Resolve with false if no kanji meet the required level
    });
  });
}

function fetchJsonData(callback) {
  chrome.runtime.sendMessage({ action: 'getJsonData' }, (response) => {
    if (response && response.jsonData) {
      callback(response.jsonData);
    } else {
      console.error('Failed to retrieve JSON data');
    }
  });
}

// Input string containing only kanji
// Return array of pairs in the form [[furigana, kanji],[furigana, kanji]]
function getFurigana(kanji, precontext, postcontext, furiganaDict) {
  // return if kanji not found in dictionary
  if (!furiganaDict.hasOwnProperty(kanji)) {
    return "K";
  }

  console.log("postcontext");
  console.log(postcontext);

  // look for match in postcontext
  for (let i = postcontext.length; i > 0; i--) {
      let temp = postcontext.substring(0,i);
      if (!containsHiragana(temp) && temp.length > 0) {
          console.log("break1");
          break;
      }
      if (furiganaDict[kanji]["post"].hasOwnProperty(temp)) {
          console.log("return");
          return furiganaDict[kanji]["post"][temp];
      }
  }

  // if none found, look for match in precontext
  for (let i = 0; i < precontext.length; i++) {
      let temp = precontext.substring(i,precontext.length);
      if (!containsHiragana(temp) && temp.length > 0) {
          break;
      }
      if (furiganaDict[kanji]["pre"].hasOwnProperty(temp)) {
          console.log("pre")
          console.log(temp);
          return furiganaDict[kanji]["pre"][temp];
      }
  }

  // if none found, look for match for empty string
  if (furiganaDict[kanji]["post"].hasOwnProperty("")) {
      return furiganaDict[kanji]["post"][""];

  // if none found, return
  } else {
      return "C";
  }
}

function containsJapanese(text) {
    const re = /[\u3000-\u303f\u3040-\u309f\u30a0-\u30ff\uff00-\uff9f\u4e00-\u9faf\u3400-\u4dbf]/;
    return re.test(text);
}

function containsKanji(text) {
    const re = /[\u4e00-\u9faf\u3400-\u4dbf]/;
    return re.test(text);
}

function containsHiragana(text) {
    const re = /[\u3040-\u309f]/;
    return re.test(text);
}

function textNodesUnder(el) {
  const children = [] // Type: Node[]
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  while(walker.nextNode()) {
    children.push(walker.currentNode)
  }
  return children
}

function splitText(text, furiganaDict) {
  const splitTextArray = [];
  let i = 0;

  while (i < text.length) {
    const charType = classifyText(text[i]);

    if (charType === "kanji") {
      // Collect full sequence of consecutive kanji characters
      let start = i;
      while (i < text.length && classifyText(text[i]) === "kanji") i++;
      const kanjiGroup = text.slice(start, i);

      // Break the kanji group into the largest possible valid dictionary chunks
      const kanjiChunks = splitKanjiByDict(kanjiGroup, furiganaDict);
      splitTextArray.push(...kanjiChunks);

    } else {
      // Handle non-kanji (hiragana, katakana, punctuation, etc.)
      let start = i;
      while (i < text.length && classifyText(text[i]) === charType) i++;
      splitTextArray.push(text.slice(start, i));
    }
  }

  return splitTextArray;
}

// returns string: one of 'kanji', 'hiragana', 'newline', or 'other'
function classifyText(text) {
  if (containsKanji(text)) {
      return "kanji";
  } else if (containsHiragana(text)) {
      return "hiragana";
  } else if (text == '\n') {
      return "newline";
  } else if (text =='々') {
    // includes 々 (U+3005) as kanji
    return "kanji";
  } else {
      return "other";
  }
}

function splitKanjiByDict(kanjiStr, furiganaDict) {
  const result = [];
  let i = 0;

  while (i < kanjiStr.length) {
    let found = false;

    // Try the longest substring first
    for (let span = kanjiStr.length - i; span > 0; span--) {
      const chunk = kanjiStr.slice(i, i + span);
      if (furiganaDict.hasOwnProperty(chunk)) {
        result.push(chunk);
        i += span;
        found = true;

        break;
      }
    }

    // If no chunk was found, fall back to single-character
    if (!found) {
      const singleChar = kanjiStr[i];
      result.push(singleChar);
      i++;
      console.warn(`No dictionary entry for "${singleChar}"`);
    }
  }
  return result;
}