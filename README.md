# Furikake

Furikake is a browser extension designed to assist Japanese language learners by providing furigana (phonetic readings) for kanji based on a chosen JLPT level. You can use it for studying for the JLPT or simply use it to improve your reading skills!

## Features

- **Furigana Support**: Adds furigana to kanji on web pages.
- **Customizable JLPT Level**: Users can select a JLPT level to control which kanji have furigana added, allowing for more effective learning. As simpler JLPT-level kanji will be displayed without furigana, users are encouraged to practice reading them independently.

## Installation

### From the Chrome Web Store
1. Open [Furikake on the Chrome Web Store](https://chromewebstore.google.com/detail/furikake/megnkfpahhjagnpkmcdfennbmcanpfmg).
2. Click “Add to Chrome”.

### Manual Installation
1. Clone or download this repository.
2. Open your Chrome browser and navigate to the extensions page: `chrome://extensions/`.
3. Enable "Developer mode".
4. Click "Load unpacked" and select the Furikake folder.
5. The extension should now appear in your browser's toolbar.

## Usage

1. Navigate to a webpage with Japanese text. *(Note: Not all websites allow the use of this extension.)*
2. Choose a JLPT level on the popup interface. This will show all readings for kanji above the chosen level. For example, choosing N3 will show readings for all N3, N4, and N5 kanji.
3. Furikake will add furigana to kanji where possible.
4. Click “Turn Off” on the popup interface to remove furigana.

## Tech Used

**HTML, CSS, JavaScript**

This browser extension was built using JavaScript, HTML, and CSS. It uses the browser's extension APIs to interact with web pages dynamically. The `content.js` script is injected into web pages to analyze and modify the DOM, adding furigana to kanji characters. The `background.js` script handles background tasks, such as managing user preferences and communicating with the popup interface.

The extension uses a JSON-based dictionary (`furiganaDict.json`) to map kanji to their respective readings and a JavaScript file (`jlptKanjiMap.js`) to categorize kanji by JLPT levels. The popup interface, built with HTML and JavaScript, provides users with an easy way to configure settings to adjust their preferred JLPT level.

## Optimizations

Frequently accessed data, such as the furigana dictionary and JLPT kanji mappings, are cached in memory to reduce redundant file reads and improve performance.

## License

This project is licensed under the Apache License Version 2.0. See the [LICENSE](LICENSE) file for details.