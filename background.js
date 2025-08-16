chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "fixText",
    title: "✨ תקן טקסט מהמקלדת (Ctrl+Shift+X)",
    contexts: ["selection"]
  });
});

// תפריט הקשר
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "fixText" && tab.url && !tab.url.startsWith("chrome://")) {
    chrome.scripting.executeScript({
      target: { tabId: tab.id },
      function: fixSelectedText
    }).catch(err => {
      console.error("התרחשה שגיאה בהרצת הסקריפט:", err);
    });
  } else {
    console.warn("לא ניתן להפעיל את הסקריפט על דף זה:", tab.url);
  }
});

// קיצור מקלדת
chrome.commands.onCommand.addListener((command) => {
  if (command === "fix_text_shortcut") {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs.length > 0) {
        chrome.scripting.executeScript({
          target: { tabId: tabs[0].id },
          function: fixSelectedText
        });
      }
    });
  }
});

// אייקון בסרגל כלים
chrome.action.onClicked.addListener((tab) => {
  chrome.scripting.executeScript({
    target: { tabId: tab.id },
    function: fixSelectedText
  }).catch(err => {
    console.error("שגיאה בהרצת הסקריפט מהאייקון:", err);
  });
});

// פונקציית ההמרה
function fixSelectedText() {
  const enToHe = {
    'q': '/', 'w': "'", 'e': 'ק', 'r': 'ר', 't': 'א', 'y': 'ט', 'u': 'ו', 'i': 'ן',
    'o': 'ם', 'p': 'פ', 'a': 'ש', 's': 'ד', 'd': 'ג', 'f': 'כ', 'g': 'ע',
    'h': 'י', 'j': 'ח', 'k': 'ל', 'l': 'ך', 'z': 'ז', 'x': 'ס', 'c': 'ב',
    'v': 'ה', 'b': 'נ', 'n': 'מ', 'm': 'צ', ',': 'ת', '.': 'ץ', ';': 'ף'
  };

  const heToEn = Object.fromEntries(Object.entries(enToHe).map(([k, v]) => [v, k]));

  function detectLanguage(text) {
    const hebrewRegex = /[א-ת]/;
    const englishRegex = /[a-zA-Z]/;
    let heb = 0, eng = 0;
    for (let char of text) {
      if (hebrewRegex.test(char)) heb++;
      if (englishRegex.test(char)) eng++;
    }
    return heb > eng ? "he" : "en";
  }

  function convertText(text, direction) {
    const map = direction === "en" ? enToHe : heToEn;
    return text.split("").map(char => {
      const lower = char.toLowerCase();
      const converted = map[lower];
      return converted ? converted : char;
    }).join("");
  }

  const selection = window.getSelection();
  if (!selection.rangeCount) return;

  const range = selection.getRangeAt(0);
  const text = selection.toString();
  const lang = detectLanguage(text);
  const converted = convertText(text, lang);

  range.deleteContents();
  range.insertNode(document.createTextNode(converted));
}
