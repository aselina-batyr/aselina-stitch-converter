# Aselina Stitch Converter

**[Open the converter](https://aselina-stitch-converter.imaselina.chatgpt.site/?lang=en) · [Русский](#русский) · [Қазақша](#қазақша) · [User guide](GUIDE.md) · [Release notes](CHANGELOG.md)**

Convert finished machine embroidery designs between **PES, PEC, DST, JEF and EXP** in your browser. Play through the stitches, inspect a tight turn and check the order of thread changes before you export. The converter processes files on your device. It needs no account or external runtime and runs offline from a single HTML file.

[![Aselina Stitch Converter with Alaqai and friends](https://aselina-stitch-converter.imaselina.chatgpt.site/preview-alaqai.jpg)](https://aselina-stitch-converter.imaselina.chatgpt.site/?lang=en)

## Try a conversion

1. [Open Alaqai in the web app](https://aselina-stitch-converter.imaselina.chatgpt.site/?lang=en#alaqai) and play the stitch sequence. Toggle **Show appliqué fabric** to see where the fabric goes. The fabric preview adds no stitches.
2. Select **PES** and download a copy. Reopen it with **Open embroidery file**. Look for **90 × 153.8 mm**, **7,725 stitches** and **16 thread blocks**.
3. [See the independent file checks](https://aselina-stitch-converter.imaselina.chatgpt.site/alaqai-checks.txt). Check the hoop, thread shades, trims and stops in your machine software. Test on a scrap of the same fabric.

The hosted sample is a single turquoise dinosaur by Aselina Batyr, free for practice. The cover features all four friends. The logo, illustration and Alaqai design remain © Aselina Batyr and are separate from the MIT release. For the unbranded offline version, open `index.html` in this repository. It includes a synthetic test pattern.

The converter works with finished stitches. It does not digitize photos, resize a design or recreate editable drawing objects.

## Русский

[Открыть бесплатный конвертер](https://aselina-stitch-converter.imaselina.chatgpt.site/) · [Пошаговая инструкция](GUIDE.md#русский)

Получили JEF, а машина читает PES? Откройте готовую вышивку, посмотрите порядок смены нитей и выберите нужный формат. В разделе **«Проверка проколов»** можно найти конкретный короткий стежок и увидеть номер блока. Программа работает на вашем устройстве и сохраняет результат отдельным файлом.

[Откройте пример «Алақай»](https://aselina-stitch-converter.imaselina.chatgpt.site/#alaqai) и скачайте PES. Бирюзовый динозаврик доступен бесплатно для тренировки. Все четверо вместе показаны на обложке. Откройте полученную копию и сравните размеры, число стежков и блоков. Перед вышивкой на изделии проверьте цвета, остановки и обрезки в программе машины. Сначала вышейте образец на лоскуте.

## Қазақша

[Тегін конвертерді ашу](https://aselina-stitch-converter.imaselina.chatgpt.site/?lang=kk) · [Қадамдық нұсқаулық](GUIDE.md#қазақша)

Қолыңызда JEF файлы бар, ал машинаңыз PES пішімін оқи ма? **ҚАЗ** түймесін басып, дайын кесте файлын ашыңыз. Кестенің қалай тігілетінін көріп, жіптердің ауысу ретін тексеріңіз. **«Ине іздерін тексеру»** бөлімінен қысқа тігістерді тауып, олардың қай топқа жататынын көре аласыз. Файл өз құрылғыңызда өңделеді. Нәтижесі бөлек сақталады.

[«Алақай» үлгісін ашып](https://aselina-stitch-converter.imaselina.chatgpt.site/?lang=kk#alaqai), PES пішімінде жүктеп алыңыз. Көгілдір динозавр үлгісін жаттығу үшін тегін қолдануға болады. Мұқабада төрт динозавр бейнеленген. Көшірмені қайта ашып, өлшемін, тігістер мен жіп топтарының санын салыстырыңыз. Машина бағдарламасында түстерді, тоқтайтын тұстарын және жіптің қиылуын тексеріңіз. Әуелі мата қиындысына кестелеп көріңіз.

<details>
<summary>Mobile views · На телефоне · Телефонда</summary>

<p>
<img src="https://aselina-stitch-converter.imaselina.chatgpt.site/preview-kk.jpg" width="270" alt="Алақай үлгісі және пішімді таңдау" />
</p>

The Kazakh interface in a 390 CSS pixel browser viewport.

</details>

## Stitch inspection

In version 1.1, expand **Check stitch lengths** below the design. Peach markers indicate consecutive punctures closer than 0.4 mm, blue markers show distances over 6 mm. Jumps, trims and thread changes interrupt the measurement. Violet markers show repeated punctures. Choose a category to inspect each stitch number, length and block. These cutoffs are inspection preferences, not machine limits. Intentional tie-offs can be very short. No stitches are removed. Markers can overlap at low magnification. Next and Previous visit each item.

The source archive contains the standalone converter, its synthetic test pattern, documentation and tests.

## Format support

| Format | Read | Write | What to check |
| --- | --- | --- | --- |
| DST | Tajima three-byte records | Standard 512-byte header | Thread order only. Sequin commands are rejected. |
| JEF | Standard Janome stitch stream | Janome indexed palette | Up to a centred 200 × 200 mm movement envelope. |
| PES | Embedded PEC data | Compact PES v1 with PEC payload | No editable PES objects or custom RGB chart. Some software needs a full PES header. |
| PEC | Standard PEC | PEC v1, indexed palette and icons | Nearest thread shades are approximate. |
| EXP | Standard Melco stream | Melco stitch stream | No colour chart or accompanying INF/BMP. Keep the .exp suffix. |

Preview and output encode positions at 0.1 mm resolution. The display measures the stitched area, including the start of each stitched line. The grid interval is 10 mm. Colours are assigned by thread block. Missing palettes use example colours. The converter keeps the original size, stitch sequence and thread boundaries. Long jumps may be split. Unrepresentable needle moves are rejected. Export is blocked on ambiguous stop markers in PEC and JEF. Trim conventions vary across machines. The app recognises common three-jump trim markers. It cannot reliably recover all machine-specific stops, trim codes or special features.

Before downloading, the program decodes the generated bytes again, then compares stitch positions, thread boundaries, stitch count and dimensions. This is a software check. No physical sewing or manufacturer certification is implied. Keep your original file. Check colours, trims, hoop placement and any positioning commands using your machine's software.

Limits per file are 4 MiB, 300,000 commands, 255 thread blocks and a maximum export area of 500 × 500 mm. A particular machine or file type may be more restrictive. A structurally valid raw EXP stream cannot be identified with certainty.

## Portable release

The [guide](GUIDE.md) covers Russian, Kazakh and English. To bundle the matching sources with the application, run `python3 package_release.py ../release`. Open the generated HTML in a browser. Its MIT button saves an embedded ZIP without a network request. A basic development build omits the archive button. The offline button saves only the initial program and demo. The Git repository does not include the brand image.

PES and PEC can interpret two consecutive identical indices as a stop. If adjacent blocks map to the same palette entry, the writer keeps both by picking a different nearby shade and displays a warning. A JEF file may use the same thread for separate stages. The application rejects ambiguous stop records, malformed offsets, truncated thumbnail data and unsupported commands. A machine may interpret trim codes differently. Converting a file to its original format also rewrites headers and can discard metadata.

## Development

The app is static. Run the following in the project directory with Python 3 and Node.js 18 or newer.

```sh
python3 build.py
node tests/check.js
```

The optional interoperability suite generates independent files with pyembroidery 1.5.1. It converts all 25 ordered pairs with the JavaScript codec, then uses Python to compare every needle location and colour change. The diagonal is included. The example generator uses the same optional package.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install pyembroidery==1.5.1
.venv/bin/python tests/interop.py
.venv/bin/python examples/ornament.py
python3 build.py
```

- `src/codec.js` contains the parser, writer, thread tables, limits and round-trip checks.
- `src/app.js` draws real stitches with Canvas, handles local files and manages downloads.
- `src/words.js` contains the three translations.
- `examples/Qanat.jef` is an original synthetic design for preview and testing. It has 8,064 stitch commands and five thread blocks. The stitched dimensions are 95.6 × 95.6 mm. It has not been sewn on a physical machine.
- `build.py` inlines the CSS, scripts and example. Host the resulting HTML on any static server. The published edition also provides a source archive.

See [Testing](docs/TESTING.md) for reproduction steps and the limits of these checks.

## Contributions

Read the [contribution guide](CONTRIBUTING.md). When [reporting a problem](https://github.com/aselina-batyr/aselina-stitch-converter/issues), include the input and output formats, browser, machine model, expected behaviour and the smallest reproducible example you can legally share. Never post customer files or personal details. Please add a regression test for changes to a reader or writer.

## Credits and licence

MIT, copyright 2027 Aselina Batyr. This repository concerns the standalone converter and its example only. The main Aselina Stitch editor, other artwork and brand rights are outside its scope. The licence does not confer trademark rights.

Thread tables and format references are credited in [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt). Further references include [pyembroidery](https://github.com/EmbroidePy/pyembroidery) and the University of Geneva's notes on [DST](https://edutechwiki.unige.ch/en/Embroidery_format_DST), [JEF](https://edutechwiki.unige.ch/en/Embroidery_format_JEF), [PES](https://edutechwiki.unige.ch/en/Embroidery_format_PES) and [PEC](https://edutechwiki.unige.ch/en/Embroidery_format_PEC).
